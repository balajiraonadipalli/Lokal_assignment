import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Song } from '../types';
import { getBestImage, getArtistName, formatDuration } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { useDownloadStore } from '../store/downloadStore';

interface SongCardProps {
  song: Song;
  index?: number;
  showIndex?: boolean;
  isActive?: boolean;
  onPress: (song: Song) => void;
  onMorePress?: (song: Song) => void;
  rightElement?: React.ReactNode;
}

export const SongCard: React.FC<SongCardProps> = ({
  song,
  index,
  showIndex = false,
  isActive = false,
  onPress,
  onMorePress,
  rightElement,
}) => {
  const imageUrl = getBestImage(song.image);
  const artist = getArtistName(song);
  const duration = formatDuration(song.duration);
  const isOffline = useDownloadStore((s) => s.isDownloaded(song.id));

  return (
    <TouchableOpacity
      style={[styles.container, isActive && styles.activeContainer]}
      onPress={() => onPress(song)}
      activeOpacity={0.7}
    >
      {showIndex && (
        <Text style={[styles.index, isActive && styles.activeText]}>
          {index !== undefined ? index + 1 : ''}
        </Text>
      )}
      <View style={styles.artwork}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="musical-note" size={20} color={Colors.primary} />
          </View>
        )}
        {isActive && (
          <View style={styles.activeOverlay}>
            <Ionicons name="musical-notes" size={14} color={Colors.white} />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={[styles.title, isActive && styles.activeText]} numberOfLines={1}>
          {song.name}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {artist}
        </Text>
      </View>

      <View style={styles.right}>
        {rightElement ? (
          rightElement
        ) : (
          <>
            {isOffline && (
              <Ionicons name="arrow-down-circle" size={14} color={Colors.primary} />
            )}
            <Text style={styles.duration}>{duration}</Text>
            {onMorePress && (
              <TouchableOpacity
                style={styles.moreBtn}
                onPress={() => onMorePress(song)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="ellipsis-vertical" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    backgroundColor: Colors.background,
  },
  activeContainer: {
    backgroundColor: Colors.primaryLight + '33',
  },
  index: {
    width: 24,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginRight: Spacing.sm,
  },
  activeText: {
    color: Colors.primary,
  },
  artwork: {
    width: 50,
    height: 50,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginRight: Spacing.md,
    ...Shadow.sm,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(249,115,22,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  artist: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  duration: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  moreBtn: {
    padding: 4,
  },
});
