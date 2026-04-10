import { create } from 'zustand';
import { Song, RepeatMode } from '../types';
import { audioService } from '../services/audioService';
import { showNowPlayingNotification, dismissNowPlayingNotification } from '../services/notificationService';

// Safe AsyncStorage wrapper
let AsyncStorage: any = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch {}
async function safeGet(k: string) { try { return await AsyncStorage?.getItem(k); } catch { return null; } }
async function safeSet(k: string, v: string) { try { await AsyncStorage?.setItem(k, v); } catch {} }

const QUEUE_KEY = '@mume_queue';
const FAV_KEY = '@mume_favorites';

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  queueIndex: number;
  isPlaying: boolean;
  isLoading: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  position: number;
  duration: number;
  favorites: string[];

  playSong: (song: Song, queue?: Song[]) => Promise<void>;
  pauseResume: () => void;
  playNext: () => void;
  playPrev: () => void;
  addToQueue: (song: Song) => void;
  addToQueueNext: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  seek: (seconds: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setPosition: (pos: number, dur: number) => void;
  toggleFavorite: (songId: string) => void;
  isFavorite: (songId: string) => boolean;
  loadPersistedQueue: () => Promise<void>;
}

let audioInitialized = false;

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentSong: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  isLoading: false,
  isShuffled: false,
  repeatMode: 'none',
  position: 0,
  duration: 0,
  favorites: [],

  loadPersistedQueue: async () => {
    try {
      const [rawQueue, rawFav] = await Promise.all([
        safeGet(QUEUE_KEY),
        safeGet(FAV_KEY),
      ]);
      if (rawQueue) {
        const { queue, queueIndex } = JSON.parse(rawQueue);
        set({ queue: queue || [], queueIndex: queueIndex ?? -1 });
      }
      if (rawFav) set({ favorites: JSON.parse(rawFav) });
    } catch {}
  },

  playSong: async (song, newQueue) => {
    // Register audio callbacks ONCE
    if (!audioInitialized) {
      audioInitialized = true;
      audioService.onPositionUpdate((pos, dur) => {
        set({ position: pos, duration: dur });
      });
      audioService.onTrackEnd(() => {
        get().playNext();
      });
    }

    set({ isLoading: true, currentSong: song, position: 0, duration: 0 });

    let queue = newQueue ?? get().queue;
    let idx = queue.findIndex((s) => s.id === song.id);
    if (idx === -1) {
      queue = [song, ...queue];
      idx = 0;
    }

    set({ queue, queueIndex: idx });

    // Persist in background
    safeSet(QUEUE_KEY, JSON.stringify({ queue, queueIndex: idx }));

    const success = await audioService.playSong(song);
    set({ isPlaying: success, isLoading: false });

    // Show / update now-playing notification
    if (success) {
      showNowPlayingNotification(song, true).catch(() => {});
    }
  },

  pauseResume: () => {
    const { isPlaying, currentSong } = get();
    if (isPlaying) {
      audioService.pause();
      set({ isPlaying: false });
      if (currentSong) showNowPlayingNotification(currentSong, false).catch(() => {});
    } else {
      audioService.resume();
      set({ isPlaying: true });
      if (currentSong) showNowPlayingNotification(currentSong, true).catch(() => {});
    }
  },

  playNext: () => {
    const { queue, queueIndex, repeatMode, isShuffled } = get();
    if (queue.length === 0) return;

    if (repeatMode === 'one') {
      get().playSong(queue[queueIndex], queue);
      return;
    }

    let nextIdx: number;
    if (isShuffled) {
      nextIdx = Math.floor(Math.random() * queue.length);
    } else {
      nextIdx = queueIndex + 1;
      if (nextIdx >= queue.length) {
        if (repeatMode === 'all') nextIdx = 0;
        else return;
      }
    }
    get().playSong(queue[nextIdx], queue);
  },

  playPrev: () => {
    const { queue, queueIndex, position } = get();
    if (queue.length === 0) return;
    if (position > 3) {
      audioService.seek(0);
      return;
    }
    const prevIdx = Math.max(0, queueIndex - 1);
    get().playSong(queue[prevIdx], queue);
  },

  addToQueue: (song) => {
    const { queue, queueIndex } = get();
    const newQueue = [...queue, song];
    set({ queue: newQueue });
    safeSet(QUEUE_KEY, JSON.stringify({ queue: newQueue, queueIndex }));
  },

  addToQueueNext: (song) => {
    const { queue, queueIndex } = get();
    const newQueue = [...queue];
    newQueue.splice(queueIndex + 1, 0, song);
    set({ queue: newQueue });
    safeSet(QUEUE_KEY, JSON.stringify({ queue: newQueue, queueIndex }));
  },

  removeFromQueue: (index) => {
    const { queue, queueIndex } = get();
    const newQueue = queue.filter((_, i) => i !== index);
    const newIdx = index < queueIndex ? queueIndex - 1 : queueIndex;
    set({ queue: newQueue, queueIndex: newIdx });
    safeSet(QUEUE_KEY, JSON.stringify({ queue: newQueue, queueIndex: newIdx }));
  },

  reorderQueue: (fromIndex, toIndex) => {
    const { queue, queueIndex } = get();
    const newQueue = [...queue];
    const [item] = newQueue.splice(fromIndex, 1);
    newQueue.splice(toIndex, 0, item);
    let newIdx = queueIndex;
    if (fromIndex === queueIndex) newIdx = toIndex;
    else if (fromIndex < queueIndex && toIndex >= queueIndex) newIdx--;
    else if (fromIndex > queueIndex && toIndex <= queueIndex) newIdx++;
    set({ queue: newQueue, queueIndex: newIdx });
    safeSet(QUEUE_KEY, JSON.stringify({ queue: newQueue, queueIndex: newIdx }));
  },

  clearQueue: () => {
    set({ queue: [], queueIndex: -1 });
    safeSet(QUEUE_KEY, JSON.stringify({ queue: [], queueIndex: -1 }));
    dismissNowPlayingNotification().catch(() => {});
  },

  seek: (seconds) => {
    audioService.seek(seconds);
    set({ position: seconds });
  },

  toggleShuffle: () => set((s) => ({ isShuffled: !s.isShuffled })),

  toggleRepeat: () => {
    const modes: RepeatMode[] = ['none', 'all', 'one'];
    const cur = get().repeatMode;
    const next = modes[(modes.indexOf(cur) + 1) % modes.length];
    set({ repeatMode: next });
  },

  setPosition: (pos, dur) => set({ position: pos, duration: dur }),

  toggleFavorite: (songId) => {
    const { favorites } = get();
    const updated = favorites.includes(songId)
      ? favorites.filter((id) => id !== songId)
      : [...favorites, songId];
    set({ favorites: updated });
    safeSet(FAV_KEY, JSON.stringify(updated));
  },

  isFavorite: (songId) => get().favorites.includes(songId),
}));
