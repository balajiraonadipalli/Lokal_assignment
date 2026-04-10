import { Audio, AVPlaybackStatus } from 'expo-av';
import { Song } from '../types';
import { getBestDownloadUrl } from '../api/saavn';
import { useDownloadStore } from '../store/downloadStore';

type PositionCallback = (position: number, duration: number) => void;
type TrackEndCallback = () => void;

class AudioService {
  private sound: Audio.Sound | null = null;
  private positionCallback: PositionCallback | null = null;
  private trackEndCallback: TrackEndCallback | null = null;
  private currentUri: string | null = null;
  private isLoading = false;

  async init() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (e) {
      console.warn('AudioService.init error:', e);
    }
  }

  onPositionUpdate(cb: PositionCallback) {
    this.positionCallback = cb;
  }

  onTrackEnd(cb: TrackEndCallback) {
    this.trackEndCallback = cb;
  }

  private handlePlaybackStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    if (this.positionCallback) {
      this.positionCallback(
        status.positionMillis / 1000,
        (status.durationMillis ?? 0) / 1000
      );
    }
    if (status.didJustFinish && this.trackEndCallback) {
      this.trackEndCallback();
    }
  };

  async playSong(song: Song): Promise<boolean> {
    // Prevent double-load
    if (this.isLoading) return false;
    this.isLoading = true;

    // Prefer local downloaded file over streaming
    const localUri = useDownloadStore.getState().getLocalUri(song.id);
    const streamUri = getBestDownloadUrl(song.downloadUrl);
    let uri = localUri || streamUri;

    if (!uri) {
      this.isLoading = false;
      return false;
    }

    // Skip reload if same URI already loaded
    if (this.currentUri === uri && this.sound) {
      try {
        await this.sound.setPositionAsync(0);
        await this.sound.playAsync();
        this.isLoading = false;
        return true;
      } catch {}
    }

    try {
      if (this.sound) {
        try { await this.sound.unloadAsync(); } catch {}
        this.sound = null;
      }
      this.currentUri = uri;

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, progressUpdateIntervalMillis: 1000, isLooping: false },
        this.handlePlaybackStatus
      ).catch(async (err) => {
        // If local file is missing, fall back to streaming
        if (localUri && streamUri && uri === localUri) {
          console.warn('Local file missing, falling back to stream:', streamUri);
          uri = streamUri;
          this.currentUri = streamUri;
          return Audio.Sound.createAsync(
            { uri: streamUri },
            { shouldPlay: true, progressUpdateIntervalMillis: 1000, isLooping: false },
            this.handlePlaybackStatus
          );
        }
        throw err;
      });

      this.sound = sound;
      this.isLoading = false;
      return true;
    } catch (err) {
      console.error('AudioService.playSong error:', err);
      this.isLoading = false;
      this.currentUri = null;
      return false;
    }

  }

  async pause() {
    try { await this.sound?.pauseAsync(); } catch {}
  }

  async resume() {
    try { await this.sound?.playAsync(); } catch {}
  }

  async seek(seconds: number) {
    try { await this.sound?.setPositionAsync(Math.floor(seconds * 1000)); } catch {}
  }

  async stop() {
    try {
      await this.sound?.stopAsync();
      await this.sound?.unloadAsync();
    } catch {}
    this.sound = null;
    this.currentUri = null;
    this.isLoading = false;
  }
}

export const audioService = new AudioService();
