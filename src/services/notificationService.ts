import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Song } from '../types';
import { getBestImage, getArtistName } from '../api/saavn';

const CHANNEL_ID = 'now-playing';
const CATEGORY_ID = 'PLAYER_CONTROLS';

// Action identifiers
export const ACTION_PREV  = 'ACTION_PREV';
export const ACTION_PLAY  = 'ACTION_PLAY_PAUSE';
export const ACTION_NEXT  = 'ACTION_NEXT';

let currentNotifId: string | null = null;

// ── One-time setup (call on app start) ───────────────────────────────────────

export async function setupNotifications(): Promise<void> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }

  // Android notification channel — high importance so it appears in status bar
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Now Playing',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
      vibrationPattern: [],
      enableVibrate: false,
      showBadge: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  // Register notification category with media control actions
  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    {
      identifier: ACTION_PREV,
      buttonTitle: '⏮  Prev',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_PLAY,
      buttonTitle: '⏸  Play/Pause',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_NEXT,
      buttonTitle: '⏭  Next',
      options: { opensAppToForeground: false },
    },
  ]);
}

// ── Show / update now-playing notification ────────────────────────────────────

export async function showNowPlayingNotification(
  song: Song,
  isPlaying: boolean
): Promise<void> {
  try {
    const artist = getArtistName(song);
    const playSymbol = isPlaying ? '⏸' : '▶';

    // Update category so play/pause icon reflects current state
    await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
      {
        identifier: ACTION_PREV,
        buttonTitle: '⏮',          // symbol-only = looks like an icon button
        options: { opensAppToForeground: false },
      },
      {
        identifier: ACTION_PLAY,
        buttonTitle: playSymbol,    // ▶ or ⏸
        options: { opensAppToForeground: false },
      },
      {
        identifier: ACTION_NEXT,
        buttonTitle: '⏭',
        options: { opensAppToForeground: false },
      },
    ]);

    // Dismiss previous notification
    if (currentNotifId) {
      await Notifications.dismissNotificationAsync(currentNotifId).catch(() => {});
    }

    currentNotifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: song.name,
        body: `${artist}`,
        data: { songId: song.id },
        categoryIdentifier: CATEGORY_ID,
        sticky: true,
        ...(Platform.OS === 'android' && {
          // Dark background forces white text/icons on action buttons
          color: '#1a1a1a',
          priority: 'default' as any,
        }),
      },
      trigger: null,
    });
  } catch (e) {
    console.warn('Notification error:', e);
  }
}


// ── Dismiss ───────────────────────────────────────────────────────────────────

export async function dismissNowPlayingNotification(): Promise<void> {
  if (currentNotifId) {
    await Notifications.dismissNotificationAsync(currentNotifId).catch(() => {});
    currentNotifId = null;
  }
}
