import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import { getBestImage, getArtistName } from '../api/saavn';
import { Colors, Spacing, Shadow, Radius } from '../theme';
import { useNavigation } from '@react-navigation/native';

export const MiniPlayer: React.FC = () => {
  const { currentSong, isPlaying, pauseResume, playNext, position, duration } = usePlayerStore();
  const navigation = useNavigation();
  const slideAnim = useRef(new Animated.Value(80)).current;

  // Progress 0–1, clamped so it never overflows
  const progress = duration > 0 ? Math.min(position / duration, 1) : 0;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: currentSong ? 0 : 80,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  }, [!!currentSong]);

  if (!currentSong) return null;

  const imageUrl = getBestImage(currentSong.image);
  const artist = getArtistName(currentSong);

  const openPlayer = () => {
    // Bubble up to the root stack navigator
    (navigation as any).navigate('Player');
  };

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ translateY: slideAnim }] }]}>
      <TouchableOpacity style={styles.container} onPress={openPlayer} activeOpacity={0.97}>
        {/* Progress track */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.row}>
          {/* Artwork */}
          <View style={styles.artwork}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.artImage} />
            ) : (
              <View style={styles.artPlaceholder}>
                <Ionicons name="musical-note" size={18} color={Colors.primary} />
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>{currentSong.name}</Text>
            <Text style={styles.artist} numberOfLines={1}>{artist}</Text>
          </View>

          {/* Controls */}
          <TouchableOpacity
            onPress={(e) => { e.stopPropagation?.(); pauseResume(); }}
            style={styles.playBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={20}
              color={Colors.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={(e) => { e.stopPropagation?.(); playNext(); }}
            style={styles.nextBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="play-skip-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 62,          // tab bar height — sits right above it
    left: 0,
    right: 0,
    zIndex: 999,
    paddingHorizontal: Spacing.md,
    paddingBottom: 4,
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  progressTrack: {
    height: 3,
    width: '100%',
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: 3,
    backgroundColor: Colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.md,
  },
  artwork: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  artImage: { width: '100%', height: '100%' },
  artPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: { fontSize: 13, fontWeight: '600', color: Colors.text },
  artist: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: { padding: 4 },
});
