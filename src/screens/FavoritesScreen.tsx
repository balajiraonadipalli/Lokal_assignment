import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { usePlayerStore } from '../store/playerStore';
import { SongCard } from '../components/SongCard';
import { SongOptionsModal } from '../components/SongOptionsModal';
import { Colors, Spacing } from '../theme';
import { Song } from '../types';
import { getBestImage, getArtistName } from '../api/saavn';

export default function FavoritesScreen() {
  const { queue, favorites, playSong, addToQueue, addToQueueNext, toggleFavorite, isFavorite, currentSong } =
    usePlayerStore();

  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Get favorited songs from queue history
  const favoriteSongs = queue.filter((s) => favorites.includes(s.id));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="heart" size={24} color={Colors.primary} />
        <Text style={styles.headerTitle}>Favorites</Text>
      </View>

      {favoriteSongs.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={80} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No Favorites Yet</Text>
          <Text style={styles.emptySub}>
            Tap the heart icon on any song to add it here
          </Text>
        </View>
      ) : (
        <FlatList
          data={favoriteSongs}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={styles.count}>{favoriteSongs.length} songs</Text>
          }
          renderItem={({ item }) => (
            <SongCard
              song={item}
              isActive={currentSong?.id === item.id}
              onPress={(s) => playSong(s, favoriteSongs)}
              onMorePress={(s) => { setSelectedSong(s); setModalVisible(true); }}
            />
          )}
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
        onPlay={(s) => playSong(s, favoriteSongs)}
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  count: {
    fontSize: 13,
    color: Colors.textSecondary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xxxl,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
});
