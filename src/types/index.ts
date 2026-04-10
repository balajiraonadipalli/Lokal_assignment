export interface SongImage {
  quality: string;
  link?: string;
  url?: string;
}

export interface DownloadUrl {
  quality: string;
  link?: string;
  url?: string;
}

export interface Album {
  id: string;
  name: string;
  url?: string;
}

export interface Artist {
  id: string;
  name: string;
  image?: SongImage[];
  url?: string;
  albumCount?: number;
  songCount?: number;
}

export interface Song {
  id: string;
  name: string;
  type?: string;
  album?: Album;
  year?: string;
  releaseDate?: string | null;
  duration: string | number;
  label?: string;
  primaryArtists?: string;
  primaryArtistsId?: string;
  featuredArtists?: string;
  explicitContent?: number;
  playCount?: string;
  language?: string;
  hasLyrics?: string;
  url?: string;
  copyright?: string;
  image: SongImage[];
  downloadUrl: DownloadUrl[];
  artists?: {
    primary?: Artist[];
    featured?: Artist[];
    all?: Artist[];
  };
}

export interface SearchResult {
  results: Song[];
  total: number;
  start: number;
}

export interface ArtistDetails {
  id: string;
  name: string;
  image: SongImage[];
  bio?: string;
  dob?: string;
  fb?: string;
  twitter?: string;
  wiki?: string;
  availableLanguages?: string[];
  fanCount?: string;
  isVerified?: boolean;
  dominantLanguage?: string;
  dominantType?: string;
  topSongs?: Song[];
  topAlbums?: AlbumDetails[];
}

export interface AlbumDetails {
  id: string;
  name: string;
  description?: string;
  year?: string;
  type?: string;
  playCount?: string;
  language?: string;
  explicitContent?: string;
  url?: string;
  songCount?: string;
  artists?: Artist[];
  image?: SongImage[];
  songs?: Song[];
  primaryArtists?: Artist[];
  featuredArtists?: Artist[];
}

export type RepeatMode = 'none' | 'all' | 'one';
