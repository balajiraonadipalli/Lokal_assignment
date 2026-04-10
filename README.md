# 🎵 Mume — Music Streaming App

A feature-rich **React Native** music streaming app built with **Expo**, powered by the **JioSaavn API**. Mume lets users discover, search, and play music with a smooth and polished mobile experience.

---

## 📱 Screenshots & Features

| Feature | Description |
|---|---|
| 🏠 **Home Screen** | Trending songs, featured artists, and curated albums |
| 🔍 **Search** | Real-time search for songs, artists, and albums |
| 🎵 **Player** | Full-screen player with progress bar, queue management |
| ⬇️ **Downloads** | Offline downloads with local file playback |
| ❤️ **Favorites** | Save and manage your favourite songs |
| 🔔 **Notifications** | Media control notifications (play/pause/skip) |

---

## 🏗️ Project Structure

```
myapp/
├── src/
│   ├── App.tsx                  # Root component, sets up providers & notifications
│   ├── api/
│   │   └── saavn.ts             # JioSaavn API client (search, songs, artists, albums)
│   ├── components/
│   │   ├── MiniPlayer.tsx       # Persistent bottom mini-player
│   │   ├── SongCard.tsx         # Reusable song list item card
│   │   └── SongOptionsModal.tsx # Bottom-sheet options (play, download, favourite)
│   ├── navigation/
│   │   └── AppNavigator.tsx     # Bottom tab + stack navigation setup
│   ├── screens/
│   │   ├── HomeScreen.tsx       # Home feed with trending & featured content
│   │   ├── SearchScreen.tsx     # Search with tabs (songs, artists, albums)
│   │   ├── PlayerScreen.tsx     # Full-screen now-playing screen
│   │   ├── QueueScreen.tsx      # Drag-to-reorder playback queue
│   │   ├── DownloadsScreen.tsx  # Manage & play offline downloads
│   │   ├── FavoritesScreen.tsx  # Liked/favourited songs
│   │   ├── AlbumDetailScreen.tsx # Album page with track list
│   │   ├── ArtistDetailScreen.tsx# Artist page with top songs
│   │   ├── PlaylistsScreen.tsx  # User playlists
│   │   └── SettingsScreen.tsx   # App preferences
│   ├── services/
│   │   ├── audioService.ts      # expo-av audio playback engine
│   │   └── notificationService.ts # Media notification controls
│   ├── store/
│   │   ├── playerStore.ts       # Zustand: playback state, queue, persist
│   │   ├── downloadStore.ts     # Zustand: download queue & local file management
│   │   └── searchStore.ts       # Zustand: search state & history
│   ├── theme/
│   │   └── index.ts             # Design tokens (colors, typography, spacing)
│   └── types/
│       └── index.ts             # TypeScript type definitions (Song, Artist, Album…)
├── assets/                      # App icons, splash screen, images
├── app.json                     # Expo configuration
├── eas.json                     # EAS Build configuration
├── package.json
└── tsconfig.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+ 
- **npm** v9+ or **yarn**
- **Expo CLI**: `npm install -g expo-cli`
- **Expo Go** app on your Android/iOS device, OR an emulator

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/balajiraonadipalli/Lokal_assignment.git
cd Lokal_assignment/myapp

# 2. Install dependencies
npm install

# 3. Start the development server
npx expo start
```

### Running on a Device

After running `npx expo start`, you'll see a QR code. Choose:

- 📱 **Expo Go (Android/iOS)** — Scan the QR code with the Expo Go app
- 🤖 **Android Emulator** — Press `a` in the terminal
- 🍎 **iOS Simulator** — Press `i` in the terminal (macOS only)
- 🌐 **Web** — Press `w` in the terminal

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **React Native** | Cross-platform mobile framework |
| **Expo SDK 54** | Development toolchain, managed workflow |
| **TypeScript** | Type safety throughout the codebase |
| **Zustand** | Lightweight, performant global state management |
| **React Navigation v7** | Bottom tabs + native stack navigation |
| **expo-av** | Audio playback engine |
| **expo-notifications** | Lockscreen / notification media controls |
| **Axios** | HTTP client for JioSaavn API calls |
| **AsyncStorage** | Persisting queue & download state across sessions |
| **expo-blur** | Glassmorphism blur effects in the player UI |
| **react-native-reanimated** | Smooth 60fps animations |
| **react-native-gesture-handler** | Swipe & drag gestures |
| **react-native-draggable-flatlist** | Drag-to-reorder queue management |

---

## 🎧 Key Features

### Audio Playback
- Powered by `expo-av`, supports streaming and local file playback
- Automatic fallback to downloaded files when offline
- Background audio playback on both iOS and Android

### State Management
- **`playerStore`** — tracks current song, queue, playback position, shuffle/repeat
- **`downloadStore`** — manages download progress, local file paths, completed downloads
- **`searchStore`** — stores search queries and results with pagination

### Notification Controls
- Custom notification with **Previous**, **Play/Pause**, and **Next** buttons
- Works on the lockscreen and notification drawer
- Actions handled directly by `playerStore`

### JioSaavn API Integration (`src/api/saavn.ts`)
- Search songs, artists, albums
- Fetch song details & smart suggestions
- Artwork in 150×150 and 500×500 quality
- Stream URLs in 48kbps / 96kbps / 160kbps

### Offline Downloads
- Download songs for offline listening
- Tracks saved to device local storage
- Automatic playback from local file if available

---

## 📦 Build for Production (EAS)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to your Expo account
eas login

# Build for Android (APK)
eas build --platform android --profile preview

# Build for iOS
eas build --platform ios
```

---

## 📝 Available Scripts

| Script | Description |
|---|---|
| `npm start` | Start Expo development server |
| `npm run android` | Start on Android emulator/device |
| `npm run ios` | Start on iOS simulator |
| `npm run web` | Start in web browser |
| `npm run lint` | Run ESLint across the project |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project was created as part of the **Lokal Assignment**. All rights reserved.

---

> Built with ❤️ using React Native & Expo
