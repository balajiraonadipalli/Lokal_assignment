import axios from 'axios';
import { Song, SearchResult, ArtistDetails, AlbumDetails } from '../types';

const BASE_URL = 'https://saavn.sumit.co';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10s timeout
});

// ── Helpers ──────────────────────────────────────────────────────────────────

export function getBestImage(images: { quality: string; link?: string; url?: string }[]): string {
  if (!images || images.length === 0) return '';
  const p150 = images.find((i) => i.quality === '150x150');
  const p500 = images.find((i) => i.quality === '500x500');
  const best = p150 || p500 || images[0];
  return best?.link || best?.url || '';
}

export function getHighResImage(images: { quality: string; link?: string; url?: string }[]): string {
  if (!images || images.length === 0) return '';
  const p500 = images.find((i) => i.quality === '500x500');
  const p150 = images.find((i) => i.quality === '150x150');
  const best = p500 || p150 || images[images.length - 1];
  return best?.link || best?.url || '';
}

// Prefer 96kbps for fast start, fall back to 48kbps
export function getBestDownloadUrl(urls: { quality: string; link?: string; url?: string }[]): string {
  if (!urls || urls.length === 0) return '';
  const q96  = urls.find((u) => u.quality === '96kbps');
  const q48  = urls.find((u) => u.quality === '48kbps');
  const q160 = urls.find((u) => u.quality === '160kbps');
  const best = q96 || q48 || q160 || urls[0];
  return best?.link || best?.url || '';
}

export function getArtistName(song: Song): string {
  if (song.primaryArtists) return song.primaryArtists;
  if (song.artists?.primary && song.artists.primary.length > 0)
    return song.artists.primary.map((a) => a.name).join(', ');
  return 'Unknown Artist';
}

export function formatDuration(seconds: string | number): string {
  const total = Math.floor(
    typeof seconds === 'string' ? parseFloat(seconds) : seconds
  );
  if (!total || isNaN(total)) return '0:00';
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ── Search ────────────────────────────────────────────────────────────────────

export async function searchSongs(query: string, page = 1, limit = 20): Promise<SearchResult> {
  try {
    const res = await api.get('/api/search/songs', { params: { query, page, limit } });
    const data = res.data?.data || res.data;
    return { results: data?.results || [], total: data?.total || 0, start: data?.start || 1 };
  } catch (err) {
    console.warn('searchSongs error:', err);
    return { results: [], total: 0, start: 1 };
  }
}

export async function searchArtists(query: string, page = 1): Promise<any[]> {
  try {
    const res = await api.get('/api/search/artists', { params: { query, page, limit: 20 } });
    return res.data?.data?.results || [];
  } catch { return []; }
}

export async function searchAlbums(query: string, page = 1): Promise<any[]> {
  try {
    const res = await api.get('/api/search/albums', { params: { query, page, limit: 20 } });
    return res.data?.data?.results || [];
  } catch { return []; }
}

// ── Songs ─────────────────────────────────────────────────────────────────────

export async function getSong(id: string): Promise<Song | null> {
  try {
    const res = await api.get(`/api/songs/${id}`);
    const data = res.data?.data;
    return Array.isArray(data) ? data[0] : data || null;
  } catch { return null; }
}

export async function getSongSuggestions(id: string): Promise<Song[]> {
  try {
    const res = await api.get(`/api/songs/${id}/suggestions`);
    return res.data?.data || [];
  } catch { return []; }
}

// ── Artists ───────────────────────────────────────────────────────────────────

export async function getArtist(id: string): Promise<ArtistDetails | null> {
  try {
    const res = await api.get(`/api/artists/${id}`);
    return res.data?.data || null;
  } catch { return null; }
}

export async function getArtistSongs(id: string, page = 0): Promise<Song[]> {
  try {
    const res = await api.get(`/api/artists/${id}/songs`, {
      params: { page, sortBy: 'popularity', sortOrder: 'desc' },
    });
    return res.data?.data?.songs || res.data?.data || [];
  } catch { return []; }
}

// ── Albums ────────────────────────────────────────────────────────────────────

export async function getAlbum(id: string): Promise<AlbumDetails | null> {
  try {
    const res = await api.get('/api/albums', { params: { id } });
    return res.data?.data || null;
  } catch { return null; }
}

// ── Home feed (two fast parallel searches) ────────────────────────────────────

export async function getTrendingSongs(): Promise<Song[]> {
  try {
    const res = await searchSongs('arijit singh', 1, 20);
    return res.results;
  } catch { return []; }
}
