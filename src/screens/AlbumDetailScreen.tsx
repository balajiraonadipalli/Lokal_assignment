import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { usePlayerStore } from '../store/playerStore';
import { SongCard } from '../components/SongCard';
import { SongOptionsModal } from '../components/SongOptionsModal';
import { getAlbum, getBestImage, getArtistName } from '../api/saavn';
import { AlbumDetails, Song } from '../types';
import { Colors, Spacing, Radius, Shadow } from '../theme';

const { width } = Dimensions.get('window');
type AlbumDetailRouteProp = RouteProp<RootStackParamList, 'AlbumDetail'>;

export default function AlbumDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<AlbumDetailRouteProp>();
  const { albumId, albumName } = route.params;

  const { playSong, addToQueue, addToQueueNext, toggleFavorite, isFavorite, currentSong } =
    usePlayerStore();

  const [album, setAlbum] = useState<AlbumDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await getAlbum(albumId);
      setAlbum(data);
      setLoading(false);
    };
    load();
  }, [albumId]);

  const songs = album?.songs || [];
  const imageUrl = album ? getBestImage(album.image || []) : '';
  const artistName =
    album?.primaryArtists?.map((a) => a.name).join(', ') ||
    album?.artists?.map((a) => a.name).join(', ') ||
    '';

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.navHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.searchBtn}>
          <Ionicons name="search-outline" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={songs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListHeaderComponent={
          <>
            {/* Album Hero */}
            <View style={styles.hero}>
              <View style={styles.albumArtWrap}>
                {imageUrl ? (
                  <Image source={{ uri: imageUrl }} style={styles.albumArt} />
                ) : (
                  <View style={[styles.albumArt, styles.placeholder]}>
                    <Ionicons name="disc" size={60} color={Colors.primary} />
                  </View>
                )}
              </View>
              <Text style={styles.albumTitle}>{album?.name || albumName}</Text>
              <Text style={styles.albumMeta}>
                {artistName}
                {album?.year ? ` · ${album.year}` : ''}
              </Text>
              <Text style={styles.albumSub}>
                {songs.length > 0 ? `${songs.length} Songs` : ''}
              </Text>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.shuffleBtn}
                  onPress={() => {
                    if (songs.length > 0) {
                      const shuffled = [...songs].sort(() => Math.random() - 0.5);
                      playSong(shuffled[0], shuffled);
                    }
                  }}
                >
                  <Ionicons name="shuffle" size={18} color={Colors.primary} />
                  <Text style={styles.shuffleText}>Shuffle</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.playBtn}
                  onPress={() => songs.length > 0 && playSong(songs[0], songs)}
                >
                  <Ionicons name="play" size={18} color={Colors.primary} />
                  <Text style={styles.playText}>Play</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.songsHeader}>
              <Text style={styles.songsTitle}>Songs</Text>
              <TouchableOpacity>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
          </>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No songs available for this album</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <SongCard
            song={item}
            isActive={currentSong?.id === item.id}
            onPress={(s) => playSong(s, songs)}
            onMorePress={(s) => { setSelectedSong(s); setModalVisible(true); }}
            rightElement={
              <TouchableOpacity
                style={styles.playCircle}
                onPress={() => playSong(item, songs)}
              >
                <Ionicons name="play" size={14} color={Colors.white} />
              </TouchableOpacity>
            }
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.lg }} />
        )}
      />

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
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backBtn: { padding: Spacing.sm },
  searchBtn: { padding: Spacing.sm },
  hero: { alignItems: 'center', paddingVertical: Spacing.xl, paddingHorizontal: Spacing.lg },
  albumArtWrap: {
    width: 180,
    height: 180,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    ...Shadow.lg,
  },
  albumArt: { width: '100%', height: '100%' },
  placeholder: { backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  albumTitle: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: Spacing.xs, textAlign: 'center' },
  albumMeta: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  albumSub: { fontSize: 12, color: Colors.textMuted, marginTop: 4, marginBottom: Spacing.lg },
  actionRow: { flexDirection: 'row', gap: Spacing.md, width: '100%' },
  shuffleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight + '40',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  shuffleText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  playBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight + '40',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  playText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  songsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  songsTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  seeAll: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { fontSize: 14, color: Colors.textSecondary },
});
