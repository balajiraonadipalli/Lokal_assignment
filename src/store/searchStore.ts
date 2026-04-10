import { create } from 'zustand';
import { searchSongs, searchArtists, searchAlbums } from '../api/saavn';
import { Song } from '../types';

type FilterTab = 'Songs' | 'Artists' | 'Albums';

interface SearchState {
  query: string;
  results: Song[];
  artistResults: any[];
  albumResults: any[];
  activeFilter: FilterTab;
  isLoading: boolean;
  page: number;
  hasMore: boolean;
  recentSearches: string[];

  setQuery: (q: string) => void;
  setActiveFilter: (f: FilterTab) => void;
  search: (q: string, page?: number) => Promise<void>;
  loadMore: () => void;
  clearResults: () => void;
  addRecentSearch: (q: string) => void;
  removeRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  query: '',
  results: [],
  artistResults: [],
  albumResults: [],
  activeFilter: 'Songs',
  isLoading: false,
  page: 1,
  hasMore: true,
  recentSearches: [],

  setQuery: (q) => set({ query: q }),

  setActiveFilter: (f) => {
    set({ activeFilter: f });
    const { query } = get();
    if (query) get().search(query);
  },

  search: async (q, page = 1) => {
    if (!q.trim()) {
      set({ results: [], artistResults: [], albumResults: [], isLoading: false, hasMore: false });
      return;
    }
    set({ isLoading: true, query: q });
    try {
      const [songs, artists, albums] = await Promise.all([
        searchSongs(q, page),
        searchArtists(q, page),
        searchAlbums(q, page),
      ]);

      if (page === 1) {
        set({
          results: songs.results,
          artistResults: artists,
          albumResults: albums,
          page: 1,
          hasMore: songs.results.length >= 20,
          isLoading: false,
        });
      } else {
        set((s) => ({
          results: [...s.results, ...songs.results],
          page,
          hasMore: songs.results.length >= 20,
          isLoading: false,
        }));
      }
    } catch {
      set({ isLoading: false });
    }
  },

  loadMore: () => {
    const { query, page, hasMore, isLoading } = get();
    if (!hasMore || isLoading || !query) return;
    get().search(query, page + 1);
  },

  clearResults: () =>
    set({ results: [], artistResults: [], albumResults: [], query: '', page: 1, hasMore: true }),

  addRecentSearch: (q) => {
    const { recentSearches } = get();
    const filtered = recentSearches.filter((s) => s !== q);
    set({ recentSearches: [q, ...filtered].slice(0, 10) });
  },

  removeRecentSearch: (q) =>
    set((s) => ({ recentSearches: s.recentSearches.filter((x) => x !== q) })),

  clearRecentSearches: () => set({ recentSearches: [] }),
}));
