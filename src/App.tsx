import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './navigation/AppNavigator';
import { audioService } from './services/audioService';
import {
  setupNotifications,
  ACTION_PREV,
  ACTION_PLAY,
  ACTION_NEXT,
} from './services/notificationService';
import { usePlayerStore } from './store/playerStore';
import { useDownloadStore } from './store/downloadStore';

// Always show notification even when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const loadPersistedQueue = usePlayerStore((s) => s.loadPersistedQueue);
  const loadDownloads = useDownloadStore((s) => s.loadDownloads);
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    audioService.init();
    loadPersistedQueue();
    loadDownloads();
    setupNotifications();

    // ── Handle notification action button taps ──────────────────────────────
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const actionId = response.actionIdentifier;
        const store = usePlayerStore.getState();

        if (actionId === ACTION_PREV) {
          store.playPrev();
        } else if (actionId === ACTION_PLAY) {
          store.pauseResume();
        } else if (actionId === ACTION_NEXT) {
          store.playNext();
        }
        // Default tap (no action) → opens app (handled by OS)
      }
    );

    return () => {
      responseListener.current?.remove();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
