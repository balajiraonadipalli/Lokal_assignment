import { create } from 'zustand';
import { Alert, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { Song } from '../types';
import { getBestDownloadUrl } from '../api/saavn';

// Safe AsyncStorage wrapper — gracefully handles v3 native module null error
let AsyncStorage: any = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch {}

async function safeGetItem(key: string): Promise<string | null> {
  try { return await AsyncStorage?.getItem(key); } catch { return null; }
}
async function safeSetItem(key: string, value: string): Promise<void> {
  try { await AsyncStorage?.setItem(key, value); } catch {}
}
async function safeRemoveItem(key: string): Promise<void> {
  try { await AsyncStorage?.removeItem(key); } catch {}
}

const DOWNLOADS_KEY = '@mume_downloads';
const DOWNLOAD_DIR = (FileSystem.documentDirectory ?? '') + 'downloads/';

export interface DownloadedSong {
  song: Song;
  localUri: string;
  downloadedAt: number;
  fileSize: number;
}

interface DownloadState {
  downloads: Record<string, DownloadedSong>;
  inProgress: Record<string, number>; // songId -> 0-1
  loadDownloads: () => Promise<void>;
  downloadSong: (song: Song) => Promise<void>;
  deleteDownload: (songId: string) => Promise<void>;
  isDownloaded: (songId: string) => boolean;
  getLocalUri: (songId: string) => string | null;
  getProgress: (songId: string) => number | null;
}

/** Ask the user for storage permission before downloading (Android ≤9 only) */
async function requestStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  // Android 10+ uses scoped/internal storage — no permission needed
  if (Platform.Version >= 29) return true;

  try {
    const { PermissionsAndroid } = require('react-native');
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      {
        title: 'Storage Permission',
        message: 'Mume needs storage access to save songs for offline listening.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      }
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      Alert.alert(
        'Permission Denied',
        'Storage access was denied. Downloads are unavailable without this permission.',
        [{ text: 'OK' }]
      );
      return false;
    }
  } catch (e) {
    console.warn('Permission request error:', e);
  }
  return true;
}

export const useDownloadStore = create<DownloadState>((set, get) => ({
  downloads: {},
  inProgress: {},

  loadDownloads: async () => {
    try {
      const raw = await safeGetItem(DOWNLOADS_KEY);
      if (!raw) return;

      const data = JSON.parse(raw) as Record<string, DownloadedSong>;
      // Verify each file still exists on disk
      const verified: Record<string, DownloadedSong> = {};
      await Promise.all(
        Object.entries(data).map(async ([id, entry]) => {
          try {
            const info = await FileSystem.getInfoAsync(entry.localUri);
            if (info.exists) verified[id] = entry;
          } catch {}
        })
      );
      set({ downloads: verified });
      await safeSetItem(DOWNLOADS_KEY, JSON.stringify(verified));
    } catch {}
  },

  downloadSong: async (song) => {
    const { downloads, inProgress } = get();
    if (downloads[song.id] || inProgress[song.id] !== undefined) return;

    const remoteUri = getBestDownloadUrl(song.downloadUrl);
    if (!remoteUri) {
      Alert.alert('Download Failed', 'No download URL available for this song.');
      return;
    }

    // ── Permission check ───────────────────────────────────────────────────
    const hasPermission = await requestStoragePermission();
    if (!hasPermission) return;

    // ── Prepare directory ──────────────────────────────────────────────────
    try {
      const dirInfo = await FileSystem.getInfoAsync(DOWNLOAD_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true });
      }
    } catch (e) {
      Alert.alert('Download Error', 'Could not create download folder.');
      console.warn('mkdir error:', e);
      return;
    }

    const localUri = `${DOWNLOAD_DIR}${song.id}.mp4`;

    // Mark song as in-progress (progress = 0)
    set((s) => ({ inProgress: { ...s.inProgress, [song.id]: 0 } }));

    try {
      const progressCallback: FileSystem.DownloadProgressCallback = ({
        totalBytesWritten,
        totalBytesExpectedToWrite,
      }) => {
        const pct =
          totalBytesExpectedToWrite > 0
            ? totalBytesWritten / totalBytesExpectedToWrite
            : 0;
        set((s) => ({ inProgress: { ...s.inProgress, [song.id]: pct } }));
      };

      const task = FileSystem.createDownloadResumable(
        remoteUri,
        localUri,
        {},
        progressCallback
      );

      const result = await task.downloadAsync();
      if (!result?.uri) throw new Error('Download returned no URI');

      // Get file size
      let fileSize = 0;
      try {
        const info = await FileSystem.getInfoAsync(result.uri, { size: true });
        if (info.exists && 'size' in info) fileSize = (info as any).size ?? 0;
      } catch {}

      const downloaded: DownloadedSong = {
        song,
        localUri: result.uri,
        downloadedAt: Date.now(),
        fileSize,
      };

      const newDownloads = { ...get().downloads, [song.id]: downloaded };
      set((s) => {
        const { [song.id]: _, ...rest } = s.inProgress;
        return { downloads: newDownloads, inProgress: rest };
      });

      // Persist — safe even if AsyncStorage is broken (keeps in memory)
      await safeSetItem(DOWNLOADS_KEY, JSON.stringify(newDownloads));

      Alert.alert('Download Complete', `"${song.name}" is now available offline.`);
    } catch (err) {
      console.warn('Download error for song', song.id, ':', err);
      set((s) => {
        const { [song.id]: _, ...rest } = s.inProgress;
        return { inProgress: rest };
      });
      // Clean up partial file
      try { await FileSystem.deleteAsync(localUri, { idempotent: true }); } catch {}

      Alert.alert(
        'Download Failed',
        'Could not download the song. Please check your connection and try again.'
      );
    }
  },

  deleteDownload: async (songId) => {
    const { downloads } = get();
    const entry = downloads[songId];
    if (!entry) return;
    try { await FileSystem.deleteAsync(entry.localUri, { idempotent: true }); } catch {}
    const updated = { ...downloads };
    delete updated[songId];
    set({ downloads: updated });
    await safeSetItem(DOWNLOADS_KEY, JSON.stringify(updated));
  },

  isDownloaded: (songId) => !!get().downloads[songId],
  getLocalUri: (songId) => get().downloads[songId]?.localUri ?? null,
  getProgress: (songId) => {
    const p = get().inProgress[songId];
    return p !== undefined ? p : null;
  },
}));
