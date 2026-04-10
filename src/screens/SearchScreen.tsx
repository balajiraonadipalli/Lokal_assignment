import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useSearchStore } from '../store/searchStore';
import { usePlayerStore } from '../store/playerStore';
import { SongCard } from '../components/SongCard';
import { SongOptionsModal } from '../components/SongOptionsModal';
import { getBestImage } from '../api/saavn';
import { Colors, Spacing, Radius, Shadow } from '../theme';
import { Song } from '../types';

type FilterTab = 'Songs' | 'Artists' | 'Albums';
const FILTERS: FilterTab[] = ['Songs', 'Artists', 'Albums'];

export default function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    query,
    results,
    artistResults,
    albumResults,
    activeFilter,
    isLoading,
    hasMore,
    recentSearches,
    setQuery,
    setActiveFilter,
    search,
    loadMore,
    clearResults,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
  } = useSearchStore();

  const { playSong, addToQueue, addToQueueNext, toggleFavorite, isFavorite, currentSong } =
    usePlayerStore();

  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleInputChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!text.trim()) { clearResults(); return; }
    debounceRef.current = setTimeout(() => {
      search(text);
    }, 400);
  };

  const handleSubmit = () => {
    if (!query.trim()) return;
    addRecentSearch(query.trim());
    search(query);
    Keyboard.dismiss();
  };

  const handleRecentPress = (q: string) => {
    setQuery(q);
    search(q);
  };

  const handlePlaySong = (song: Song) => {
    playSong(song, results);
    addRecentSearch(query);
  };

  const hasResults = results.length > 0 || artistResults.length > 0 || albumResults.length > 0;
  const showEmpty = !isLoading && query.length > 0 && !hasResults;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Bar */}
      <View style={styles.searchHeader}>
        <TouchableOpacity onPress={() => { clearResults(); setQuery(''); }} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <View style={[styles.searchBar, inputFocused && styles.searchBarFocused]}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={query}
            onChangeText={handleInputChange}
            onSubmitEditing={handleSubmit}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            placeholder="Search songs, artists, albums..."
            placeholderTextColor={Colors.textMuted}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); clearResults(); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Recent Searches (when no query) */}
      {!query && recentSearches.length > 0 && (
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={styles.recentTitle}>Recent Searches</Text>
            <TouchableOpacity onPress={clearRecentSearches}>
              <Text style={styles.clearAll}>Clear All</Text>
            </TouchableOpacity>
          </View>
          {recentSearches.map((q) => (
            <View key={q} style={styles.recentRow}>
              <TouchableOpacity style={styles.recentText} onPress={() => handleRecentPress(q)}>
                <Text style={styles.recentQuery}>{q}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => removeRecentSearch(q)}>
                <Ionicons name="close" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Filter Tabs */}
      {hasResults && (
        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, activeFilter === f && styles.activeChip]}
              onPress={() => setActiveFilter(f)}
            >
              <Text style={[styles.filterText, activeFilter === f && styles.activeFilterText]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Loading */}
      {isLoading && (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      )}

      {/* Not Found */}
      {showEmpty && (
        <View style={styles.notFound}>
          <Ionicons name="sad-outline" size={80} color={Colors.textMuted} />
          <Text style={styles.notFoundTitle}>Not Found</Text>
          <Text style={styles.notFoundSub}>
            Sorry, the keyword you entered cannot be found. Please check again or search with
            another keyword.
          </Text>
        </View>
      )}

      {/* Results */}
      {!isLoading && hasResults && (
        <>
          {activeFilter === 'Songs' && (
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <SongCard
                  song={item}
                  isActive={currentSong?.id === item.id}
                  onPress={handlePlaySong}
                  onMorePress={(s) => { setSelectedSong(s); setModalVisible(true); }}
                />
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              onEndReached={loadMore}
              onEndReachedThreshold={0.4}
              contentContainerStyle={{ paddingBottom: 120 }}
            />
          )}

          {activeFilter === 'Artists' && (
            <FlatList
              data={artistResults}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 120 }}
              renderItem={({ item }) => {
                const imageUrl = getBestImage(item.image || []);
                return (
                  <TouchableOpacity
                    style={styles.artistRow}
                    onPress={() =>
                      navigation.navigate('ArtistDetail', {
                        artistId: item.id,
                        artistName: item.name,
                      })
                    }
                    activeOpacity={0.7}
                  >
                    <View style={styles.artistAvatar}>
                      {imageUrl ? (
                        <Image source={{ uri: imageUrl }} style={styles.avatarImg} />
                      ) : (
                        <Ionicons name="person" size={22} color={Colors.primary} />
                      )}
                    </View>
                    <View style={styles.artistInfo}>
                      <Text style={styles.artistName}>{item.name}</Text>
                      <Text style={styles.artistSub}>Artist</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                  </TouchableOpacity>
                );
              }}
            />
          )}

          {activeFilter === 'Albums' && (
            <FlatList
              data={albumResults}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 120 }}
              renderItem={({ item }) => {
                const imageUrl = getBestImage(item.image || []);
                return (
                  <TouchableOpacity
                    style={styles.albumRow}
                    onPress={() =>
                      navigation.navigate('AlbumDetail', {
                        albumId: item.id,
                        albumName: item.name,
                      })
                    }
                    activeOpacity={0.7}
                  >
                    <View style={styles.albumArtwork}>
                      {imageUrl ? (
                        <Image source={{ uri: imageUrl }} style={styles.albumImg} />
                      ) : (
                        <Ionicons name="disc" size={22} color={Colors.primary} />
                      )}
                    </View>
                    <View style={styles.albumInfo}>
                      <Text style={styles.albumName} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.albumSub} numberOfLines={1}>
                        {item.primaryArtists || item.description || 'Album'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  backBtn: { padding: Spacing.sm },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  searchBarFocused: { borderColor: Colors.primary, backgroundColor: Colors.white },
  input: { flex: 1, fontSize: 15, color: Colors.text, padding: 0 },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  activeChip: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  activeFilterText: { color: Colors.white },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
    gap: Spacing.md,
  },
  notFoundTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },
  notFoundSub: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.lg },
  recentSection: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  recentTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  clearAll: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  recentText: { flex: 1 },
  recentQuery: { fontSize: 15, color: Colors.text },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  artistAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: { width: '100%', height: '100%' },
  artistInfo: { flex: 1 },
  artistName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  artistSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  albumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  albumArtwork: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  albumImg: { width: '100%', height: '100%' },
  albumInfo: { flex: 1 },
  albumName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  albumSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
