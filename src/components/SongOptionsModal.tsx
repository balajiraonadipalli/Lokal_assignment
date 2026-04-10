import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Song } from '../types';
import { getBestImage, getArtistName, formatDuration } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { useDownloadStore } from '../store/downloadStore';

interface SongOptionsModalProps {
  visible: boolean;
  song: Song | null;
  onClose: () => void;
  onPlay: (song: Song) => void;
  onPlayNext: (song: Song) => void;
  onAddToQueue: (song: Song) => void;
  onToggleFavorite?: (song: Song) => void;
  isFavorite?: boolean;
}

export const SongOptionsModal: React.FC<SongOptionsModalProps> = ({
  visible,
  song,
  onClose,
  onPlay,
  onPlayNext,
  onAddToQueue,
  onToggleFavorite,
  isFavorite,
}) => {
  const { downloadSong, deleteDownload, isDownloaded, getProgress } = useDownloadStore();

  if (!song) return null;

  const imageUrl = getBestImage(song.image);
  const artist = getArtistName(song);
  const downloaded = isDownloaded(song.id);
  const progress = getProgress(song.id);
  const isDownloading = progress !== null;

  const handleDownload = () => {
    if (downloaded) {
      deleteDownload(song.id);
    } else if (!isDownloading) {
      downloadSong(song);
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
      <View style={styles.sheet}>
        {/* Song Header */}
        <View style={styles.header}>
          <View style={styles.artwork}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.artImage} />
            ) : (
              <View style={[styles.artImage, styles.placeholder]}>
                <Ionicons name="musical-note" size={24} color={Colors.primary} />
              </View>
            )}
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.songName} numberOfLines={1}>{song.name}</Text>
            <Text style={styles.artistName} numberOfLines={1}>{artist}</Text>
            <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
          </View>
        </View>
        <View style={styles.divider} />

        <ScrollView bounces={false}>
          {/* Play Now */}
          <OptionRow
            icon="play-circle-outline"
            label="Play Now"
            onPress={() => { onPlay(song); onClose(); }}
          />
          {/* Play Next */}
          <OptionRow
            icon="play-skip-forward-outline"
            label="Play Next"
            onPress={() => { onPlayNext(song); onClose(); }}
          />
          {/* Add to Queue */}
          <OptionRow
            icon="list-outline"
            label="Add to Playing Queue"
            onPress={() => { onAddToQueue(song); onClose(); }}
          />
          {/* Favorites */}
          {onToggleFavorite && (
            <OptionRow
              icon={isFavorite ? 'heart' : 'heart-outline'}
              label={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              onPress={() => { onToggleFavorite(song); onClose(); }}
              color={isFavorite ? Colors.error : undefined}
            />
          )}

          {/* Download / Delete */}
          <TouchableOpacity
            style={styles.option}
            onPress={handleDownload}
            activeOpacity={0.7}
            disabled={isDownloading}
          >
            <View style={styles.downloadIconWrap}>
              {isDownloading ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Ionicons
                  name={downloaded ? 'trash-outline' : 'download-outline'}
                  size={22}
                  color={downloaded ? Colors.error : Colors.text}
                />
              )}
            </View>
            <View style={styles.downloadInfo}>
              <Text style={[styles.optionLabel, downloaded && { color: Colors.error }]}>
                {isDownloading
                  ? `Downloading… ${Math.round((progress ?? 0) * 100)}%`
                  : downloaded
                  ? 'Remove Download'
                  : 'Download for Offline'}
              </Text>
              {/* Progress bar */}
              {isDownloading && (
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${(progress ?? 0) * 100}%` }]} />
                </View>
              )}
              {downloaded && (
                <Text style={styles.offlineBadge}>
                  <Ionicons name="checkmark-circle" size={11} color={Colors.success} />
                  {'  '}Available offline
                </Text>
              )}
            </View>
          </TouchableOpacity>

          {/* Share */}
          <OptionRow icon="share-social-outline" label="Share" onPress={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
};

const OptionRow = ({
  icon,
  label,
  onPress,
  color,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  color?: string;
}) => (
  <TouchableOpacity style={styles.option} onPress={onPress} activeOpacity={0.7}>
    <Ionicons name={icon as any} size={22} color={color || Colors.text} />
    <Text style={[styles.optionLabel, color ? { color } : {}]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingBottom: 40,
    ...Shadow.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  artwork: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  artImage: { width: '100%', height: '100%' },
  placeholder: {
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: { flex: 1 },
  songName: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  artistName: { fontSize: 13, color: Colors.textSecondary, marginBottom: 2 },
  duration: { fontSize: 11, color: Colors.textMuted },
  divider: { height: 1, backgroundColor: Colors.divider },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md + 2,
    gap: Spacing.lg,
  },
  optionLabel: { fontSize: 15, fontWeight: '500', color: Colors.text },
  downloadIconWrap: { width: 22, alignItems: 'center', justifyContent: 'center' },
  downloadInfo: { flex: 1 },
  progressTrack: {
    marginTop: Spacing.xs,
    height: 3,
    width: '100%',
    backgroundColor: Colors.border,
    borderRadius: 2,
  },
  progressFill: {
    height: 3,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  offlineBadge: {
    fontSize: 11,
    color: Colors.success,
    marginTop: 3,
    fontWeight: '500',
  },
});
