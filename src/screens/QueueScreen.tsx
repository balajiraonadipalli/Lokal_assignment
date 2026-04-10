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

import { usePlayerStore } from '../store/playerStore';
import { getBestImage, getArtistName, formatDuration } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { Song } from '../types';

export default function QueueScreen() {
  const navigation = useNavigation();
  const { queue, queueIndex, playSong, removeFromQueue, clearQueue, reorderQueue } =
    usePlayerStore();

  const handleClear = () => {
    Alert.alert('Clear Queue', 'Remove all songs from queue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearQueue },
    ]);
  };

  const renderItem = ({ item, index }: { item: Song; index: number }) => {
    const imageUrl = getBestImage(item.image);
    const artist = getArtistName(item);
    const isActive = index === queueIndex;

    return (
      <View style={[styles.row, isActive && styles.activeRow]}>
        {/* Drag Handle */}
        <View style={styles.dragHandle}>
          <Ionicons name="reorder-three" size={22} color={Colors.textMuted} />
        </View>

        {/* Artwork */}
        <TouchableOpacity
          style={styles.artworkWrap}
          onPress={() => playSong(item, queue)}
          activeOpacity={0.8}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.artwork} />
          ) : (
            <View style={[styles.artwork, styles.placeholder]}>
              <Ionicons name="musical-note" size={16} color={Colors.primary} />
            </View>
          )}
          {isActive && (
            <View style={styles.activeOverlay}>
              <Ionicons name="musical-notes" size={12} color={Colors.white} />
            </View>
          )}
        </TouchableOpacity>

        {/* Info */}
        <TouchableOpacity
          style={styles.info}
          onPress={() => playSong(item, queue)}
          activeOpacity={0.7}
        >
          <Text style={[styles.title, isActive && styles.activeTitle]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {artist} · {formatDuration(item.duration)}
          </Text>
        </TouchableOpacity>

        {/* Remove */}
        {!isActive && (
          <TouchableOpacity
            onPress={() => removeFromQueue(index)}
            style={styles.removeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
        {isActive && (
          <Ionicons name="volume-high" size={18} color={Colors.primary} style={{ marginRight: Spacing.sm }} />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Playing Queue</Text>
        {queue.length > 0 ? (
          <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 50 }} />
        )}
      </View>

      {/* Count */}
      <View style={styles.subHeader}>
        <Text style={styles.queueCount}>{queue.length} songs in queue</Text>
        {queueIndex >= 0 && (
          <Text style={styles.currentLabel}>
            Now playing #{queueIndex + 1}
          </Text>
        )}
      </View>

      {queue.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="list-outline" size={72} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Queue is empty</Text>
          <Text style={styles.emptySubtitle}>Add songs to start listening</Text>
        </View>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          ItemSeparatorComponent={() => (
            <View style={{ height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.lg }} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { padding: Spacing.sm },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  clearBtn: { padding: Spacing.sm },
  clearText: { fontSize: 14, color: Colors.error, fontWeight: '600' },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
  },
  queueCount: { fontSize: 12, color: Colors.textSecondary },
  currentLabel: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    backgroundColor: Colors.background,
  },
  activeRow: {
    backgroundColor: Colors.primaryLight + '22',
  },
  dragHandle: { padding: Spacing.sm, marginRight: Spacing.xs },
  artworkWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginRight: Spacing.md,
  },
  artwork: { width: '100%', height: '100%' },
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
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  activeTitle: { color: Colors.primary },
  artist: { fontSize: 12, color: Colors.textSecondary },
  removeBtn: { padding: Spacing.sm },
  empty: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: Spacing.xl,
    paddingHorizontal: 40,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700' as const, color: Colors.text },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' as const },
});

