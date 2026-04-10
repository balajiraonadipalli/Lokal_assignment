import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Slider from '@react-native-community/slider';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { usePlayerStore } from '../store/playerStore';
import { getBestImage, getArtistName, formatDuration } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';

const { width, height } = Dimensions.get('window');

export default function PlayerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    currentSong,
    isPlaying,
    isShuffled,
    repeatMode,
    position,
    duration,
    isLoading,
    pauseResume,
    playNext,
    playPrev,
    seek,
    toggleShuffle,
    toggleRepeat,
    toggleFavorite,
    isFavorite,
  } = usePlayerStore();

  const [isSeeking, setIsSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);

  const displayPosition = isSeeking ? seekValue : position;
  const imageUrl = currentSong ? getBestImage(currentSong.image) : '';
  const artist = currentSong ? getArtistName(currentSong) : '';
  const favored = currentSong ? isFavorite(currentSong.id) : false;

  useEffect(() => {
    if (!isSeeking) setSeekValue(position);
  }, [position, isSeeking]);

  if (!currentSong) {
    return (
      <SafeAreaView style={[styles.container, styles.empty]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-down" size={28} color={Colors.white} />
        </TouchableOpacity>
        <Ionicons name="musical-notes" size={80} color="rgba(255,255,255,0.3)" />
        <Text style={styles.emptyText}>No song playing</Text>
      </SafeAreaView>
    );
  }

  const repeatIcon =
    repeatMode === 'one' ? 'repeat-outline' : repeatMode === 'all' ? 'repeat' : 'repeat-outline';
  const repeatColor =
    repeatMode !== 'none' ? Colors.primary : 'rgba(255,255,255,0.5)';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* Blurred Background */}
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.bgImage} blurRadius={25} />
      ) : (
        <View style={styles.bgFallback} />
      )}
      <View style={styles.bgOverlay} />

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="chevron-down" size={28} color={Colors.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.nowPlayingLabel}>Now Playing</Text>
            <Text style={styles.albumName} numberOfLines={1}>
              {currentSong.album?.name || ''}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Queue')}
            style={styles.headerBtn}
          >
            <Ionicons name="list" size={24} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {/* Album Art */}
        <View style={styles.artworkContainer}>
          <View style={styles.artworkShadow}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.artwork} />
            ) : (
              <View style={[styles.artwork, styles.artworkPlaceholder]}>
                <Ionicons name="musical-note" size={80} color="rgba(255,255,255,0.5)" />
              </View>
            )}
          </View>
        </View>

        {/* Song Info */}
        <View style={styles.infoRow}>
          <View style={styles.info}>
            <Text style={styles.songName} numberOfLines={1}>
              {currentSong.name}
            </Text>
            <Text style={styles.artistName} numberOfLines={1}>
              {artist}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => toggleFavorite(currentSong.id)}
            style={styles.heartBtn}
          >
            <Ionicons
              name={favored ? 'heart' : 'heart-outline'}
              size={26}
              color={favored ? Colors.primary : 'rgba(255,255,255,0.7)'}
            />
          </TouchableOpacity>
        </View>

        {/* Seek Bar */}
        <View style={styles.seekContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration || 1}
            value={displayPosition}
            minimumTrackTintColor={Colors.primary}
            maximumTrackTintColor="rgba(255,255,255,0.25)"
            thumbTintColor={Colors.primary}
            onSlidingStart={() => setIsSeeking(true)}
            onValueChange={(v) => setSeekValue(v)}
            onSlidingComplete={(v) => {
              setIsSeeking(false);
              seek(v);
            }}
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatDuration(displayPosition)}</Text>
            <Text style={styles.timeText}>{formatDuration(duration)}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          {/* Shuffle */}
          <TouchableOpacity onPress={toggleShuffle} style={styles.controlBtn}>
            <Ionicons
              name="shuffle"
              size={24}
              color={isShuffled ? Colors.primary : 'rgba(255,255,255,0.5)'}
            />
          </TouchableOpacity>

          {/* Previous */}
          <TouchableOpacity onPress={playPrev} style={styles.controlBtn}>
            <Ionicons name="play-skip-back" size={32} color={Colors.white} />
          </TouchableOpacity>

          {/* Play/Pause */}
          <TouchableOpacity
            onPress={pauseResume}
            style={styles.playPauseBtn}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.primary} size="small" />
            ) : (
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={32}
                color={Colors.primary}
              />
            )}
          </TouchableOpacity>

          {/* Next */}
          <TouchableOpacity onPress={playNext} style={styles.controlBtn}>
            <Ionicons name="play-skip-forward" size={32} color={Colors.white} />
          </TouchableOpacity>

          {/* Repeat */}
          <TouchableOpacity onPress={toggleRepeat} style={styles.controlBtn}>
            {repeatMode === 'one' ? (
              <Ionicons name="repeat-outline" size={24} color={Colors.primary} />
            ) : (
              <Ionicons name="repeat" size={24} color={repeatColor} />
            )}
            {repeatMode === 'one' && (
              <View style={styles.repeatOneBadge}>
                <Text style={styles.repeatOneText}>1</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Language / Label */}
        {currentSong.language && (
          <View style={styles.metaRow}>
            <Ionicons name="globe-outline" size={14} color="rgba(255,255,255,0.5)" />
            <Text style={styles.metaText}>
              {currentSong.language.charAt(0).toUpperCase() + currentSong.language.slice(1)}
              {currentSong.year ? ` · ${currentSong.year}` : ''}
            </Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.playerBg },
  empty: { alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  emptyText: { color: 'rgba(255,255,255,0.5)', fontSize: 16 },
  backBtn: { position: 'absolute', top: 50, left: Spacing.lg, zIndex: 10 },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  bgFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1a0a2e',
  },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,8,20,0.72)',
  },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  headerBtn: { padding: Spacing.sm },
  headerCenter: { flex: 1, alignItems: 'center' },
  nowPlayingLabel: { fontSize: 11, color: 'rgba(255,255,255,0.6)', letterSpacing: 1.5, fontWeight: '600' },
  albumName: { fontSize: 13, color: Colors.white, fontWeight: '600', marginTop: 2 },
  artworkContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  artworkShadow: {
    borderRadius: Radius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 20,
  },
  artwork: {
    width: width - 80,
    height: width - 80,
    borderRadius: Radius.xl,
  },
  artworkPlaceholder: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl + 4,
    marginBottom: Spacing.xl,
  },
  info: { flex: 1 },
  songName: { fontSize: 22, fontWeight: '800', color: Colors.white, marginBottom: 4 },
  artistName: { fontSize: 15, color: 'rgba(255,255,255,0.65)' },
  heartBtn: { padding: Spacing.sm },
  seekContainer: { paddingHorizontal: Spacing.lg },
  slider: { width: '100%', height: 40 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -8 },
  timeText: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl + 4,
    marginTop: Spacing.xl,
  },
  controlBtn: { padding: Spacing.sm, position: 'relative' },
  playPauseBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.lg,
  },
  repeatOneBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatOneText: { fontSize: 8, color: Colors.white, fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xl,
  },
  metaText: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
});
