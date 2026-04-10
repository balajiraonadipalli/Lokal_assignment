import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useDownloadStore, DownloadedSong } from '../store/downloadStore';
import { usePlayerStore } from '../store/playerStore';
import { SongOptionsModal } from '../components/SongOptionsModal';
import { getBestImage, getArtistName, formatDuration } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { Song } from '../types';

export default function DownloadsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { downloads, deleteDownload } = useDownloadStore();
  const { playSong, addToQueue, addToQueueNext, toggleFavorite, isFavorite, currentSong } =
    usePlayerStore();

  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const downloadedList = Object.values(downloads).sort(
    (a, b) => b.downloadedAt - a.downloadedAt
  );

  const songs = downloadedList.map((d) => d.song);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleDelete = (item: DownloadedSong) => {
    Alert.alert(
      'Remove Download',
      `Remove "${item.song.name}" from offline storage?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => deleteDownload(item.song.id),
        },
      ]
    );
  };

  const totalSize = downloadedList.reduce((sum, d) => sum + d.fileSize, 0);

  const renderItem = ({ item }: { item: DownloadedSong }) => {
    const imageUrl = getBestImage(item.song.image);
    const artist = getArtistName(item.song);
    const isActive = currentSong?.id === item.song.id;

    return (
      <TouchableOpacity
        style={[styles.row, isActive && styles.activeRow]}
        onPress={() => playSong(item.song, songs)}
        activeOpacity={0.7}
      >
        {/* Artwork */}
        <View style={styles.artwork}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.artImage} />
          ) : (
            <View style={[styles.artImage, styles.placeholder]}>
              <Ionicons name="musical-note" size={18} color={Colors.primary} />
            </View>
          )}
          {isActive && (
            <View style={styles.activeOverlay}>
              <Ionicons name="musical-notes" size={12} color={Colors.white} />
            </View>
          )}
          {/* Offline badge */}
          <View style={styles.offlineDot}>
            <Ionicons name="arrow-down-circle" size={14} color={Colors.primary} />
          </View>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={[styles.title, isActive && styles.activeTitle]} numberOfLines={1}>
            {item.song.name}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {artist}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{formatDuration(item.song.duration)}</Text>
            {item.fileSize > 0 && (
              <>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.meta}>{formatBytes(item.fileSize)}</Text>
              </>
            )}
          </View>
        </View>

        {/* More / Delete */}
        <TouchableOpacity
          onPress={() => { setSelectedSong(item.song); setModalVisible(true); }}
          style={styles.moreBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="ellipsis-vertical" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="arrow-down-circle" size={24} color={Colors.primary} />
        <Text style={styles.headerTitle}>Downloads</Text>
      </View>

      {/* Stats bar */}
      {downloadedList.length > 0 && (
        <View style={styles.stats}>
          <Text style={styles.statsText}>
            {downloadedList.length} songs · {formatBytes(totalSize)} used
          </Text>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Clear All Downloads', 'Remove all offline songs?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Clear All',
                  style: 'destructive',
                  onPress: () =>
                    downloadedList.forEach((d) => deleteDownload(d.song.id)),
                },
              ])
            }
          >
            <Text style={styles.clearAll}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      {downloadedList.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="arrow-down-circle-outline" size={64} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>No Downloads Yet</Text>
          <Text style={styles.emptySub}>
            Tap the ⋮ menu on any song and choose{'\n'}"Download for Offline" to save it here
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => (navigation as any).navigate('Home')}
          >
            <Text style={styles.browseBtnText}>Browse Songs</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={downloadedList}
          keyExtractor={(item) => item.song.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 120 }}
          ItemSeparatorComponent={() => (
            <View style={{ height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.lg }} />
          )}
        />
      )}

      <SongOptionsModal
        visible={modalVisible}
        song={selectedSong}
        onClose={() => setModalVisible(false)}
        onPlay={(s) => playSong(s, songs)}
        onPlayNext={(s) => addToQueueNext(s)}
        onAddToQueue={(s) => addToQueue(s)}
        onToggleFavorite={(s) => toggleFavorite(s.id)}
        isFavorite={selectedSong ? isFavorite(selectedSong.id) : false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
  },
  statsText: { fontSize: 12, color: Colors.textSecondary },
  clearAll: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  activeRow: { backgroundColor: Colors.primaryLight + '22' },
  artwork: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  artImage: { width: '100%', height: '100%' },
  placeholder: {
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(249,115,22,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: Colors.white,
    borderRadius: 7,
  },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  activeTitle: { color: Colors.primary },
  artist: { fontSize: 12, color: Colors.textSecondary },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 },
  meta: { fontSize: 11, color: Colors.textMuted },
  metaDot: { fontSize: 11, color: Colors.textMuted },
  moreBtn: { padding: 4 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  emptySub: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  browseBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xl + 8,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  browseBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});
