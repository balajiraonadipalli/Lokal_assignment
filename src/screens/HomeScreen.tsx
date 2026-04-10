import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { usePlayerStore } from '../store/playerStore';
import { SongCard } from '../components/SongCard';
import { SongOptionsModal } from '../components/SongOptionsModal';
import { searchSongs, getBestImage, getArtistName } from '../api/saavn';
import { Song } from '../types';
import { Colors, Spacing, Radius, Shadow } from '../theme';

const { width } = Dimensions.get('window');

type Tab = 'Suggested' | 'Songs' | 'Artists' | 'Albums';
const TABS: Tab[] = ['Suggested', 'Songs', 'Artists', 'Albums'];

// Rotating queries so each run feels fresh
const QUERIES = ['arijit singh', 'shreya ghoshal', 'bollywood hits', 'romantic songs'];

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { playSong, addToQueue, addToQueueNext, toggleFavorite, isFavorite, currentSong } =
    usePlayerStore();

  const [activeTab, setActiveTab] = useState<Tab>('Suggested');
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const queryRef = useRef(QUERIES[Math.floor(Math.random() * QUERIES.length)]);

  const loadSongs = useCallback(async (pageNum = 1, replace = false) => {
    try {
      const result = await searchSongs(queryRef.current, pageNum, 20);
      if (replace || pageNum === 1) {
        setSongs(result.results);
      } else {
        setSongs((prev) => [...prev, ...result.results]);
      }
      setHasMore(result.results.length >= 20);
    } catch (e) {
      console.warn('load songs error', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSongs(1, true);
  }, [loadSongs]);

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    queryRef.current = QUERIES[Math.floor(Math.random() * QUERIES.length)];
    loadSongs(1, true);
  };

  const onEndReached = () => {
    if (!hasMore || loadingMore || loading) return;
    const next = page + 1;
    setPage(next);
    setLoadingMore(true);
    loadSongs(next, false);
  };

  const handlePlaySong = (song: Song) => playSong(song, songs);

  const handleMorePress = (song: Song) => {
    setSelectedSong(song);
    setModalVisible(true);
  };

  // ─── Skeleton loading card ──────────────────────────────────────────────────
  const renderSkeleton = () => (
    <View style={styles.skeletonContainer}>
      {[...Array(6)].map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <View style={styles.skeletonArt} />
          <View style={styles.skeletonInfo}>
            <View style={[styles.skeletonLine, { width: '70%' }]} />
            <View style={[styles.skeletonLine, { width: '45%', marginTop: 6 }]} />
          </View>
        </View>
      ))}
    </View>
  );

  // ─── SUGGESTED TAB ──────────────────────────────────────────────────────────
  const renderSuggested = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
      contentContainerStyle={{ paddingBottom: 160 }}
    >
      {/* Recently Played */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recently Played</Text>
          <TouchableOpacity><Text style={styles.seeAll}>See All</Text></TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hList}
        >
          {songs.slice(0, 6).map((song) => (
            <RecentCard key={song.id} song={song} onPress={handlePlaySong} />
          ))}
        </ScrollView>
      </View>

      {/* Most Played */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Most Played</Text>
          <TouchableOpacity><Text style={styles.seeAll}>See All</Text></TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hList}
        >
          {songs.slice(6, 12).map((song) => (
            <MostPlayedCard key={song.id} song={song} onPress={handlePlaySong} />
          ))}
        </ScrollView>
      </View>

      {/* Trending list */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trending Now</Text>
        </View>
        {songs.slice(0, 6).map((song) => (
          <SongCard
            key={song.id}
            song={song}
            isActive={currentSong?.id === song.id}
            onPress={handlePlaySong}
            onMorePress={handleMorePress}
          />
        ))}
      </View>
    </ScrollView>
  );

  // ─── SONGS TAB ────────────────────────────────────────────────────────────────
  const renderSongs = () => (
    <FlatList
      data={songs}
      keyExtractor={(item, i) => `${item.id}-${i}`}
      renderItem={({ item }) => (
        <SongCard
          song={item}
          isActive={currentSong?.id === item.id}
          onPress={handlePlaySong}
          onMorePress={handleMorePress}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.sep} />}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Text style={styles.countText}>{songs.length}+ songs</Text>
        </View>
      }
      ListFooterComponent={
        loadingMore ? <ActivityIndicator color={Colors.primary} style={{ padding: 20 }} /> : null
      }
      contentContainerStyle={{ paddingBottom: 160 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Ionicons name="musical-notes" size={26} color={Colors.primary} />
          <Text style={styles.logoText}>Mume</Text>
        </View>
        <TouchableOpacity
          onPress={() =>
            (navigation as any).navigate('Search')
          }
          style={styles.searchIcon}
        >
          <Ionicons name="search-outline" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Sub-tabs */}
      <View style={styles.subTabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab}
              </Text>
              {activeTab === tab && <View style={styles.tabUnderline} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {loading ? (
        renderSkeleton()
      ) : (
        <>
          {activeTab === 'Suggested' && renderSuggested()}
          {activeTab === 'Songs' && renderSongs()}
          {activeTab === 'Artists' && <ArtistsTab songs={songs} navigation={navigation} />}
          {activeTab === 'Albums' && <AlbumsTab songs={songs} />}
        </>
      )}

      <SongOptionsModal
        visible={modalVisible}
        song={selectedSong}
        onClose={() => setModalVisible(false)}
        onPlay={handlePlaySong}
        onPlayNext={(s) => addToQueueNext(s)}
        onAddToQueue={(s) => addToQueue(s)}
        onToggleFavorite={(s) => toggleFavorite(s.id)}
        isFavorite={selectedSong ? isFavorite(selectedSong.id) : false}
      />
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const RecentCard = ({ song, onPress }: { song: Song; onPress: (s: Song) => void }) => {
  const imageUrl = getBestImage(song.image);
  return (
    <TouchableOpacity style={cardS.card} onPress={() => onPress(song)} activeOpacity={0.8}>
      <View style={cardS.artwork}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={cardS.image} />
        ) : (
          <View style={[cardS.image, cardS.ph]}>
            <Ionicons name="musical-note" size={20} color={Colors.primary} />
          </View>
        )}
      </View>
      <Text style={cardS.title} numberOfLines={2}>{song.name}</Text>
      <Text style={cardS.artist} numberOfLines={1}>{getArtistName(song)}</Text>
    </TouchableOpacity>
  );
};

const MostPlayedCard = ({ song, onPress }: { song: Song; onPress: (s: Song) => void }) => {
  const imageUrl = getBestImage(song.image);
  return (
    <TouchableOpacity style={cardS.mpCard} onPress={() => onPress(song)} activeOpacity={0.8}>
      {imageUrl
        ? <Image source={{ uri: imageUrl }} style={cardS.mpImage} />
        : <View style={[cardS.mpImage, cardS.ph]} />}
      <View style={cardS.mpOverlay}>
        <Text style={cardS.mpTitle} numberOfLines={2}>{song.name}</Text>
      </View>
    </TouchableOpacity>
  );
};

const ArtistsTab = ({ songs, navigation }: { songs: Song[]; navigation: any }) => {
  const seen = new Set<string>();
  const artists: { id: string; name: string; song: Song }[] = [];
  songs.forEach((song) => {
    const name = getArtistName(song);
    if (!seen.has(name)) {
      seen.add(name);
      const id = song.primaryArtistsId?.split(',')[0]?.trim() || song.id;
      artists.push({ id, name, song });
    }
  });

  return (
    <FlatList
      data={artists}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: 160, paddingTop: 8 }}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Text style={styles.countText}>{artists.length} artists</Text>
        </View>
      }
      renderItem={({ item }) => {
        const imageUrl = getBestImage(item.song.image);
        return (
          <TouchableOpacity
            style={artistS.row}
            onPress={() => navigation.navigate('ArtistDetail', { artistId: item.id, artistName: item.name })}
            activeOpacity={0.7}
          >
            <View style={artistS.avatar}>
              {imageUrl
                ? <Image source={{ uri: imageUrl }} style={artistS.img} />
                : <View style={[artistS.img, artistS.ph]}><Ionicons name="person" size={20} color={Colors.primary} /></View>}
            </View>
            <View style={artistS.info}>
              <Text style={artistS.name}>{item.name}</Text>
              <Text style={artistS.sub}>Artist</Text>
            </View>
            <Ionicons name="ellipsis-vertical" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        );
      }}
    />
  );
};

const AlbumsTab = ({ songs }: { songs: Song[] }) => {
  const seen = new Set<string>();
  const albums: { id: string; name: string; song: Song }[] = [];
  songs.forEach((s) => {
    if (s.album && !seen.has(s.album.id)) {
      seen.add(s.album.id);
      albums.push({ id: s.album.id, name: s.album.name, song: s });
    }
  });
  const cardW = (width - Spacing.lg * 2 - Spacing.md) / 2;

  return (
    <FlatList
      data={albums}
      keyExtractor={(item) => item.id}
      numColumns={2}
      contentContainerStyle={{ paddingBottom: 160, paddingHorizontal: Spacing.lg, paddingTop: 8 }}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Text style={styles.countText}>{albums.length} albums</Text>
        </View>
      }
      columnWrapperStyle={{ gap: Spacing.md, marginBottom: Spacing.lg }}
      renderItem={({ item }) => {
        const imageUrl = getBestImage(item.song.image);
        return (
          <View style={{ width: cardW }}>
            {imageUrl
              ? <Image source={{ uri: imageUrl }} style={[albumS.cover, { width: cardW }]} />
              : <View style={[albumS.cover, { width: cardW }, albumS.ph]}><Ionicons name="disc" size={32} color={Colors.primary} /></View>}
            <Text style={albumS.title} numberOfLines={2}>{item.name}</Text>
            <Text style={albumS.artist} numberOfLines={1}>{getArtistName(item.song)}</Text>
          </View>
        );
      }}
    />
  );
};

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  logoText: { fontSize: 22, fontWeight: '800', color: Colors.text },
  searchIcon: { padding: 4 },
  subTabBar: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabItem: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '500', color: Colors.textSecondary },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  tabUnderline: { height: 2, backgroundColor: Colors.primary, width: '100%', marginTop: 4, borderRadius: 2 },
  section: { marginTop: Spacing.xl },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  seeAll: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  hList: { paddingHorizontal: Spacing.lg, gap: Spacing.md },
  sep: { height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.lg },
  listHeader: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  countText: { fontSize: 13, color: Colors.textSecondary },
  // Skeleton
  skeletonContainer: { padding: Spacing.lg, paddingTop: Spacing.xl },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.lg, gap: Spacing.md },
  skeletonArt: { width: 52, height: 52, borderRadius: Radius.sm, backgroundColor: Colors.surfaceAlt },
  skeletonInfo: { flex: 1 },
  skeletonLine: { height: 12, borderRadius: 6, backgroundColor: Colors.surfaceAlt },
});

const cardS = StyleSheet.create({
  card: { width: 110, alignItems: 'center' },
  artwork: { width: 100, height: 100, borderRadius: Radius.md, overflow: 'hidden', marginBottom: Spacing.sm, ...Shadow.sm },
  image: { width: '100%', height: '100%' },
  ph: { backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 12, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  artist: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', marginTop: 2 },
  mpCard: { width: 140, height: 90, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  mpImage: { width: '100%', height: '100%' },
  mpOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'flex-end', padding: Spacing.sm,
  },
  mpTitle: { fontSize: 11, fontWeight: '600', color: Colors.white },
});

const artistS = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, gap: Spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  ph: { backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.text },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});

const albumS = StyleSheet.create({
  cover: { aspectRatio: 1, borderRadius: Radius.md, marginBottom: Spacing.sm, ...Shadow.sm },
  ph: { backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 13, fontWeight: '600', color: Colors.text },
  artist: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
});
