import type {
  BlendRoom,
  CloudLibrarySnapshot,
  FavoriteTrack,
  FollowedArtist,
  ListenerProfile,
  ListeningStats,
  SearchHistoryEntry,
  Track,
  UserPlaylist
} from '../types';
import { hasCloudSessionHint } from './authService';

const LISTENER_ID_KEY = 'sonacast_listener_id_v1';
const DISPLAY_NAME_KEY = 'sonacast_display_name_v1';
const LIB_CACHE_PREFIX = 'sonacast_neon_lib_cache_v2_';
const BLENDS_CACHE_PREFIX = 'sonacast_neon_blends_cache_v1_';
const PENDING_OPS_STORAGE_KEY = 'sonacast_pending_cloud_ops_v1';
const CLOUD_BACKOFF_STORAGE_KEY = 'sonacast_cloud_backoff_until_v1';
const CLOUD_BACKOFF_STREAK_KEY = 'sonacast_cloud_backoff_streak_v1';

// 45s cold-cache TTL + on-demand rev-check keeps signed-in accounts synchronized across laptop & APK
const LIB_CACHE_TTL_MS = 45_000;
const BLENDS_CACHE_TTL_MS = 60 * 60 * 1000;
// 1.5s debounce window coalesces rapid edits into 1 single batch_ops POST for near-instant cross-device sync
const CLOUD_FLUSH_DEBOUNCE_MS = 1_500;
const BACKOFF_LADDER_MS = [60_000, 180_000, 600_000, 1_800_000] as const;
const SYNC_BROADCAST_CHANNEL = 'sonacast_sync_v1';

// Ephemeral high-frequency events remain 100% browser-local (0 ms Vercel compute)
const LOCAL_ONLY_ACTIONS = new Set([
  'record_play',
  'clear_history',
  'record_search',
  'delete_search_item',
  'clear_search_history'
]);

interface CachedLibraryEntry {
  snapshot: CloudLibrarySnapshot;
  cachedAt: number;
  remoteSyncedAt: number;
  rev?: string;
}

interface PendingCloudOp {
  key: string;
  listenerId: string;
  displayName: string;
  action: string;
  payload: Record<string, unknown>;
}

export interface ListenerIdentity {
  listenerId: string;
  displayName: string;
}

function sanitizeText(raw: unknown, maxLen: number, fallback = ''): string {
  const input = String(raw ?? '');
  let stripped = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    stripped += code < 32 || code === 127 ? ' ' : input[i];
  }
  const cleaned = stripped.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeId(raw: unknown, fallback = '', maxLen = 96): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_.:@-]+/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteCount; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out.toUpperCase();
}

function isQuotaOrServiceError(status: number): boolean {
  return status === 402 || status === 429 || status === 503;
}

function normalizeTrackPayload(raw: unknown): Track | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<Track>;
  const id = sanitizeId(obj.id, '', 140);
  const title = sanitizeText(obj.title, 180);
  const artist = sanitizeText(obj.artist, 180);
  if (!id || !title || !artist) return null;

  return {
    id,
    title,
    artist,
    album: sanitizeText(obj.album, 180, 'Single'),
    duration: Math.max(0, Math.min(7200, Math.round(Number(obj.duration) || 0))),
    coverUrl: sanitizeText(obj.coverUrl, 1200, ''),
    ...(obj.videoUrl ? { videoUrl: sanitizeText(obj.videoUrl, 1200, '') } : {}),
    ...(obj.audioUrl ? { audioUrl: sanitizeText(obj.audioUrl, 1200, '') } : {}),
    ...(obj.fallbackAudioUrl ? { fallbackAudioUrl: sanitizeText(obj.fallbackAudioUrl, 1200, '') } : {}),
    ...(obj.youtubeId ? { youtubeId: sanitizeText(obj.youtubeId, 32, '') } : {}),
    ...(Array.isArray(obj.candidateVideoIds)
      ? { candidateVideoIds: obj.candidateVideoIds.slice(0, 8).map((v) => sanitizeText(v, 32, '')).filter(Boolean) }
      : {}),
    ...(obj.streamSource ? { streamSource: obj.streamSource } : {}),
    ...(obj.sourceTag ? { sourceTag: sanitizeText(obj.sourceTag, 64, '') } : {}),
    genre: sanitizeText(obj.genre, 64, 'Pop'),
    // Strip heavy lyrics from cloud sync payloads so batch_ops stays compact (< 64 KB keepalive limit)
    lyrics: [],
    artistSolanaAddress: sanitizeText(obj.artistSolanaAddress, 80, ''),
    bpm: Math.max(40, Math.min(260, Math.round(Number(obj.bpm) || 120)))
  };
}

export function getOrCreateListenerIdentity(): ListenerIdentity {
  if (typeof window === 'undefined') {
    return { listenerId: 'lst_default', displayName: 'Listener' };
  }
  let listenerId = window.localStorage.getItem(LISTENER_ID_KEY) || '';
  if (!listenerId || !/^lst_[a-z0-9_]+$/i.test(listenerId)) {
    const rand = Math.random().toString(36).slice(2, 10);
    listenerId = `lst_${Date.now().toString(36)}_${rand}`;
    window.localStorage.setItem(LISTENER_ID_KEY, listenerId);
  }
  const displayName =
    window.localStorage.getItem(DISPLAY_NAME_KEY)?.trim() ||
    `Listener ${listenerId.slice(-4).toUpperCase()}`;
  return { listenerId, displayName };
}

export function saveListenerDisplayName(name: string): void {
  if (typeof window === 'undefined') return;
  const clean = name.trim().slice(0, 60);
  if (clean) {
    window.localStorage.setItem(DISPLAY_NAME_KEY, clean);
  }
}

export function setAuthenticatedListenerIdentity(listenerId: string, displayName: string): void {
  if (typeof window === 'undefined') return;
  if (/^lst_[a-z0-9_]+$/i.test(listenerId)) {
    window.localStorage.setItem(LISTENER_ID_KEY, listenerId);
  }
  const cleanName = displayName.trim().slice(0, 60);
  if (cleanName) {
    window.localStorage.setItem(DISPLAY_NAME_KEY, cleanName);
  }
}

export function rotateGuestListenerIdentity(): ListenerIdentity {
  if (typeof window === 'undefined') {
    return { listenerId: 'lst_default', displayName: 'Listener' };
  }
  const rand = Math.random().toString(36).slice(2, 10);
  const listenerId = `lst_${Date.now().toString(36)}_${rand}`;
  const displayName = `Listener ${listenerId.slice(-4).toUpperCase()}`;
  window.localStorage.setItem(LISTENER_ID_KEY, listenerId);
  window.localStorage.setItem(DISPLAY_NAME_KEY, displayName);
  return { listenerId, displayName };
}

function buildEmptySnapshot(listenerId: string, displayName = 'Listener'): CloudLibrarySnapshot {
  const safeName = sanitizeText(displayName, 60, 'Listener');
  const rawHandle = safeName.toLowerCase().replace(/[^a-z0-9_]+/g, '') || 'listener';
  const profile: ListenerProfile = {
    listenerId,
    displayName: safeName,
    handle: `@${rawHandle}`,
    bio: ''
  };
  const stats: ListeningStats = {
    totalPlays: 0,
    totalMinutes: 0,
    favoritesCount: 0,
    albumsCount: 0,
    followedCount: 0,
    topArtists: [],
    topGenres: []
  };
  return {
    connected: true,
    database: hasCloudSessionHint() ? 'neon-postgres' : 'local-first',
    profile,
    favorites: [],
    albums: [],
    followedArtists: [],
    recentHistory: [],
    searchHistory: [],
    stats
  };
}

function recomputeStats(snap: CloudLibrarySnapshot): ListeningStats {
  const artistScores = new Map<string, number>();
  const genreScores = new Map<string, number>();
  const bump = (artist: string, genre: string, w: number) => {
    const primary = String(artist || '').split(/,|feat\.?|ft\.?|&/i)[0].trim();
    if (primary) artistScores.set(primary, (artistScores.get(primary) || 0) + w);
    if (genre) genreScores.set(genre, (genreScores.get(genre) || 0) + w);
  };
  for (const f of snap.favorites) bump(f.artist, f.genre, 2);
  for (const h of snap.recentHistory) bump(h.artist, h.genre, 1);
  for (const a of snap.followedArtists) bump(a.name, a.genre, 3);

  return {
    totalPlays: Math.max(snap.stats?.totalPlays || 0, snap.recentHistory.length),
    totalMinutes: Math.max(snap.stats?.totalMinutes || 0, Math.round(snap.recentHistory.length * 3)),
    favoritesCount: snap.favorites.length,
    albumsCount: snap.albums.length,
    followedCount: snap.followedArtists.length,
    topArtists: [...artistScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, score]) => ({ name, score })),
    topGenres: [...genreScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, score]) => ({ name, score }))
  };
}

function notifyCrossTabSync(listenerId: string): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(SYNC_BROADCAST_CHANNEL);
    ch.postMessage({ listenerId, updatedAt: Date.now() });
    ch.close();
  } catch {
    // Ignore BroadcastChannel restrictions in sandboxed environments
  }
}

export function subscribeCrossTabLibrarySync(onUpdate: (listenerId: string) => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  let ch: BroadcastChannel | null = null;
  const messageHandler = (ev: MessageEvent<{ listenerId?: string }>) => {
    const targetId = ev?.data?.listenerId;
    if (targetId && typeof targetId === 'string') {
      onUpdate(targetId);
    }
  };
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      ch = new BroadcastChannel(SYNC_BROADCAST_CHANNEL);
      ch.addEventListener('message', messageHandler);
    } catch {
      ch = null;
    }
  }
  const storageHandler = (ev: StorageEvent) => {
    if (!ev.key || !ev.key.startsWith(LIB_CACHE_PREFIX)) return;
    const targetId = ev.key.slice(LIB_CACHE_PREFIX.length);
    if (targetId) {
      onUpdate(targetId);
    }
  };
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener('storage', storageHandler);
    if (ch) {
      ch.removeEventListener('message', messageHandler);
      ch.close();
    }
  };
}

function readCachedLibrary(listenerId: string): CachedLibraryEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LIB_CACHE_PREFIX}${listenerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedLibraryEntry>;
    if (!parsed?.snapshot?.connected) return null;
    return {
      snapshot: parsed.snapshot,
      cachedAt: Number(parsed.cachedAt) || 0,
      remoteSyncedAt: Number(parsed.remoteSyncedAt) || 0,
      rev: typeof parsed.rev === 'string' ? parsed.rev : parsed.snapshot.rev
    };
  } catch {
    return null;
  }
}

function writeCachedLibrary(
  listenerId: string,
  snapshot: CloudLibrarySnapshot,
  remoteSyncedAt?: number,
  rev?: string
): void {
  if (typeof window === 'undefined') return;
  try {
    const prev = readCachedLibrary(listenerId);
    const nextRev = rev !== undefined ? rev : snapshot.rev ?? prev?.rev;
    const compactSnap: CloudLibrarySnapshot = nextRev ? { ...snapshot, rev: nextRev } : snapshot;
    const entry: CachedLibraryEntry = {
      snapshot: compactSnap,
      cachedAt: Date.now(),
      remoteSyncedAt: remoteSyncedAt ?? prev?.remoteSyncedAt ?? 0,
      rev: nextRev
    };
    window.localStorage.setItem(`${LIB_CACHE_PREFIX}${listenerId}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

function applyOptimisticMutation(
  base: CloudLibrarySnapshot,
  action: string,
  payload: Record<string, unknown>
): CloudLibrarySnapshot {
  const next: CloudLibrarySnapshot = {
    ...base,
    connected: true,
    profile: { ...base.profile },
    favorites: [...base.favorites],
    albums: base.albums.map((a) => ({ ...a, tracks: [...a.tracks] })),
    followedArtists: [...base.followedArtists],
    recentHistory: [...base.recentHistory],
    searchHistory: [...(base.searchHistory || [])],
    stats: { ...base.stats }
  };

  if (action === 'upsert_profile') {
    const displayName = sanitizeText(payload.displayName, 60, next.profile.displayName || 'Listener');
    const rawHandle = sanitizeText(payload.handle, 32, displayName)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '');
    next.profile = {
      ...next.profile,
      displayName,
      handle: `@${rawHandle || 'listener'}`,
      bio: sanitizeText(payload.bio, 240, '')
    };
  } else if (action === 'toggle_favorite') {
    const track = normalizeTrackPayload(payload.track);
    if (track) {
      const idx = next.favorites.findIndex((f) => f.id === track.id);
      if (idx >= 0 && payload.forceState !== true) {
        next.favorites.splice(idx, 1);
      } else if (idx >= 0) {
        next.favorites[idx] = { ...next.favorites[idx], ...track };
      } else if (payload.forceState !== false) {
        const fav: FavoriteTrack = { ...track, favoritedAt: Date.now() };
        next.favorites.unshift(fav);
      }
    }
  } else if (action === 'update_favorite_meta') {
    const trackId = sanitizeId(payload.trackId, '', 120);
    const target = next.favorites.find((f) => f.id === trackId);
    if (target) {
      if (typeof payload.note === 'string') target.note = sanitizeText(payload.note, 500, '');
      if (typeof payload.pinned === 'boolean') target.pinned = payload.pinned;
    }
  } else if (action === 'create_album') {
    const name = sanitizeText(payload.name, 80);
    if (name) {
      const initialTrack = payload.initialTrack ? normalizeTrackPayload(payload.initialTrack) : null;
      const now = Date.now();
      const reqId = sanitizeId(payload.albumId, '', 96);
      const reqShare = sanitizeId(payload.shareCode, '', 24).toUpperCase();
      const created: UserPlaylist = {
        id: /^alb_[a-z0-9_]{6,80}$/i.test(reqId) ? reqId : `alb_${now}_${randomHex(3).toLowerCase()}`,
        name,
        description: sanitizeText(payload.description, 240, ''),
        coverUrl: sanitizeText(payload.coverUrl, 1000, initialTrack?.coverUrl || ''),
        shareCode: /^ALB-[A-Z0-9]{4,12}$/.test(reqShare) ? reqShare : `ALB-${randomHex(3)}`,
        isPublic: payload.isPublic !== false,
        tracks: initialTrack ? [initialTrack] : [],
        createdAt: now,
        updatedAt: now
      };
      next.albums.unshift(created);
    }
  } else if (action === 'rename_album') {
    const albumId = sanitizeId(payload.albumId, '', 96);
    const name = sanitizeText(payload.name, 80);
    const target = next.albums.find((a) => a.id === albumId);
    if (target && name) {
      target.name = name;
      target.description = sanitizeText(payload.description, 240, target.description || '');
      target.updatedAt = Date.now();
    }
  } else if (action === 'delete_album') {
    const albumId = sanitizeId(payload.albumId, '', 96);
    next.albums = next.albums.filter((a) => a.id !== albumId);
  } else if (action === 'add_to_album') {
    const albumId = sanitizeId(payload.albumId, '', 96);
    const track = normalizeTrackPayload(payload.track);
    const target = next.albums.find((a) => a.id === albumId);
    if (target && track) {
      if (!target.tracks.some((t) => t.id === track.id)) {
        target.tracks.push(track);
      }
      if (!target.coverUrl && track.coverUrl) target.coverUrl = track.coverUrl;
      target.updatedAt = Date.now();
    }
  } else if (action === 'remove_from_album') {
    const albumId = sanitizeId(payload.albumId, '', 96);
    const trackId = sanitizeId(payload.trackId, '', 120);
    const target = next.albums.find((a) => a.id === albumId);
    if (target && trackId) {
      target.tracks = target.tracks.filter((t) => t.id !== trackId);
      target.updatedAt = Date.now();
    }
  } else if (action === 'toggle_follow_artist') {
    const artistName = sanitizeText(payload.artistName, 120);
    const genre = sanitizeText(payload.genre, 64, 'Pop');
    if (artistName) {
      const idx = next.followedArtists.findIndex(
        (a) => a.name.toLowerCase() === artistName.toLowerCase()
      );
      if (idx >= 0 && payload.forceState !== true) {
        next.followedArtists.splice(idx, 1);
      } else if (idx === -1 && payload.forceState !== false) {
        const entry: FollowedArtist = { name: artistName, genre, followedAt: Date.now() };
        next.followedArtists.unshift(entry);
      }
    }
  } else if (action === 'record_play') {
    const track = normalizeTrackPayload(payload.track);
    if (track) {
      next.recentHistory = [
        { ...track, playedAt: Date.now() },
        ...next.recentHistory.filter((item) => item.id !== track.id)
      ].slice(0, 50);
      next.stats.totalPlays = (next.stats.totalPlays || 0) + 1;
      next.stats.totalMinutes =
        (next.stats.totalMinutes || 0) + Math.max(1, Math.round((track.duration || 180) / 60));
    }
  } else if (action === 'clear_history') {
    next.recentHistory = [];
  } else if (action === 'record_search') {
    const q = sanitizeText(payload.query, 120);
    const rawMode = String(payload.mode || 'songs');
    const mode: SearchHistoryEntry['mode'] =
      rawMode === 'albums' || rawMode === 'playlists' || rawMode === 'lyrics' ? rawMode : 'songs';
    const matchedTrack = normalizeTrackPayload(payload.track ?? payload.matchedTrack);
    if (q || matchedTrack) {
      const finalQuery = q || `${matchedTrack?.title || ''} ${matchedTrack?.artist || ''}`.trim().slice(0, 120);
      const normFinal = finalQuery.trim().replace(/\s+/g, ' ').toLowerCase();
      next.searchHistory = (next.searchHistory || []).filter((item) => {
        if (matchedTrack && item.matchedTrack?.id === matchedTrack.id) return false;
        if (item.query.trim().replace(/\s+/g, ' ').toLowerCase() === normFinal) return false;
        return true;
      });
      next.searchHistory.unshift({
        id: `sh_${Date.now().toString(36)}_${randomHex(2).toLowerCase()}`,
        query: finalQuery,
        mode,
        ...(matchedTrack ? { matchedTrack } : {}),
        searchedAt: Date.now()
      });
      next.searchHistory = next.searchHistory.slice(0, 24);
    }
  } else if (action === 'delete_search_item') {
    const itemId = sanitizeId(payload.id, '', 64);
    const query = sanitizeText(payload.query, 120, '').toLowerCase();
    next.searchHistory = (next.searchHistory || []).filter((item) => {
      if (itemId && item.id === itemId) return false;
      if (!itemId && query && item.query.toLowerCase() === query) return false;
      return true;
    });
  } else if (action === 'clear_search_history') {
    next.searchHistory = [];
  } else if (action === 'sync_local_state') {
    const incomingFavs = Array.isArray(payload.favorites) ? payload.favorites : [];
    const existingFavIds = new Set(next.favorites.map((f) => f.id));
    for (const raw of incomingFavs) {
      const tr = normalizeTrackPayload(raw);
      if (tr && !existingFavIds.has(tr.id)) {
        existingFavIds.add(tr.id);
        next.favorites.push({ ...tr, favoritedAt: Date.now() });
      }
    }
    const incomingAlbums = Array.isArray(payload.albums) ? payload.albums : [];
    const existingAlbIds = new Set(next.albums.map((a) => a.id));
    for (const rawAlb of incomingAlbums) {
      if (!rawAlb || typeof rawAlb !== 'object') continue;
      const alb = rawAlb as Partial<UserPlaylist>;
      const id = sanitizeId(alb.id, '', 96);
      const name = sanitizeText(alb.name, 80);
      if (!id || !name || existingAlbIds.has(id)) continue;
      existingAlbIds.add(id);
      const tracks = (Array.isArray(alb.tracks) ? alb.tracks : [])
        .map(normalizeTrackPayload)
        .filter((t): t is Track => Boolean(t))
        .slice(0, 60);
      next.albums.push({
        id,
        name,
        description: sanitizeText(alb.description, 240, ''),
        coverUrl: sanitizeText(alb.coverUrl, 1000, tracks[0]?.coverUrl || ''),
        shareCode: sanitizeId(alb.shareCode, `ALB-${randomHex(3)}`, 24).toUpperCase(),
        isPublic: alb.isPublic !== false,
        tracks,
        createdAt: Number(alb.createdAt) || Date.now(),
        updatedAt: Date.now()
      });
    }
  }

  next.stats = recomputeStats(next);
  return next;
}

// Coalesced persistent batch queue + quota backoff (single POST /api/library per burst)
const pendingOpsMap = new Map<string, PendingCloudOp>();
let flushTimer: number | null = null;
let lifecycleHooksAttached = false;
let isFlushingCloudOps = false;

function hydratePendingOpsFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PENDING_OPS_STORAGE_KEY);
    if (!raw) return;
    const list = JSON.parse(raw) as PendingCloudOp[];
    if (!Array.isArray(list)) return;
    for (const op of list) {
      if (op && op.key && op.listenerId && op.action) {
        pendingOpsMap.set(op.key, op);
      }
    }
  } catch {
    // Ignore storage corruption
  }
}

hydratePendingOpsFromStorage();

function persistPendingOps(): void {
  if (typeof window === 'undefined') return;
  try {
    if (pendingOpsMap.size === 0) {
      window.localStorage.removeItem(PENDING_OPS_STORAGE_KEY);
    } else {
      const compact = Array.from(pendingOpsMap.values()).slice(-100);
      window.localStorage.setItem(PENDING_OPS_STORAGE_KEY, JSON.stringify(compact));
    }
  } catch {
    // Ignore quota errors
  }
}

function readCloudBackoffUntil(): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Number(window.localStorage.getItem(CLOUD_BACKOFF_STORAGE_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function recordCloudBackoff(): void {
  if (typeof window === 'undefined') return;
  try {
    const prevStreak = Number(window.localStorage.getItem(CLOUD_BACKOFF_STREAK_KEY) || 0) || 0;
    const delay = BACKOFF_LADDER_MS[Math.min(prevStreak, BACKOFF_LADDER_MS.length - 1)];
    window.localStorage.setItem(CLOUD_BACKOFF_STREAK_KEY, String(prevStreak + 1));
    window.localStorage.setItem(CLOUD_BACKOFF_STORAGE_KEY, String(Date.now() + delay));
  } catch {
    // Ignore storage errors
  }
}

export function clearCloudBackoff(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CLOUD_BACKOFF_STORAGE_KEY);
    window.localStorage.removeItem(CLOUD_BACKOFF_STREAK_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getPendingCloudOpsCount(): number {
  return pendingOpsMap.size;
}

export function clearPendingCloudOps(): void {
  if (flushTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  pendingOpsMap.clear();
  persistPendingOps();
  clearCloudBackoff();
}

export function hasPendingCloudOps(): boolean {
  return pendingOpsMap.size > 0;
}

export async function flushPendingCloudOps(useKeepalive = false): Promise<boolean> {
  if (flushTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!hasCloudSessionHint()) return false;
  if (pendingOpsMap.size === 0 || isFlushingCloudOps) return false;
  if (Date.now() < readCloudBackoffUntil()) return false;

  isFlushingCloudOps = true;
  const entries = Array.from(pendingOpsMap.entries());
  pendingOpsMap.clear();
  persistPendingOps();

  try {
    const grouped = new Map<string, { displayName: string; ops: Array<{ key: string; op: PendingCloudOp }> }>();
    for (const [key, op] of entries) {
      const existing = grouped.get(op.listenerId);
      if (existing) {
        existing.ops.push({ key, op });
      } else {
        grouped.set(op.listenerId, { displayName: op.displayName, ops: [{ key, op }] });
      }
    }

    let allOk = true;
    const failedOps: Array<[string, PendingCloudOp]> = [];

    for (const [listenerId, group] of grouped.entries()) {
      for (let i = 0; i < group.ops.length; i += 45) {
        const chunk = group.ops.slice(i, i + 45);
        try {
          const res = await fetch('/api/library', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            keepalive: useKeepalive,
            body: JSON.stringify({
              listenerId,
              displayName: group.displayName,
              action: 'batch_ops',
              lightweight: true,
              ops: chunk.map((c) => ({
                action: c.op.action,
                payload: c.op.payload
              }))
            })
          });
          if (!res.ok) {
            allOk = false;
            if (isQuotaOrServiceError(res.status)) {
              recordCloudBackoff();
            }
            for (const item of chunk) {
              failedOps.push([item.key, item.op]);
            }
          } else {
            const resp = (await res.json().catch(() => ({}))) as { rev?: string };
            const cached = readCachedLibrary(listenerId);
            if (cached) {
              writeCachedLibrary(listenerId, cached.snapshot, Date.now(), resp.rev || '');
            }
            notifyCrossTabSync(listenerId);
          }
        } catch {
          allOk = false;
          recordCloudBackoff();
          for (const item of chunk) {
            failedOps.push([item.key, item.op]);
          }
        }
      }
    }

    if (failedOps.length > 0) {
      // Preserve any newly queued entries added while awaiting fetch on top of failed ops
      const newer = Array.from(pendingOpsMap.entries());
      pendingOpsMap.clear();
      for (const [k, op] of failedOps) pendingOpsMap.set(k, op);
      for (const [k, op] of newer) pendingOpsMap.set(k, op);
      persistPendingOps();
      return false;
    }

    clearCloudBackoff();
    return allOk;
  } finally {
    isFlushingCloudOps = false;
  }
}

function ensureLifecycleHooks(): void {
  if (typeof window === 'undefined' || lifecycleHooksAttached) return;
  lifecycleHooksAttached = true;
  window.addEventListener('pagehide', () => {
    void flushPendingCloudOps(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && pendingOpsMap.size > 0) {
      void flushPendingCloudOps(true);
    }
  });
  window.addEventListener('online', () => {
    if (pendingOpsMap.size > 0) {
      void flushPendingCloudOps(false);
    }
  });
}

function scheduleCloudOp(op: PendingCloudOp): void {
  pendingOpsMap.set(op.key, op);
  persistPendingOps();
  if (typeof window === 'undefined') return;
  ensureLifecycleHooks();
  if (flushTimer !== null) {
    window.clearTimeout(flushTimer);
  }
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushPendingCloudOps(false);
  }, CLOUD_FLUSH_DEBOUNCE_MS);
}

export async function fetchNeonLibrary(
  listenerId: string,
  forceRefresh = false,
  opts?: { checkRev?: boolean }
): Promise<CloudLibrarySnapshot | null> {
  const cleanId = sanitizeId(listenerId, '', 96);
  if (!cleanId) return null;

  const cached = readCachedLibrary(cleanId);
  if (!hasCloudSessionHint()) {
    return cached?.snapshot || buildEmptySnapshot(cleanId, getOrCreateListenerIdentity().displayName);
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    !opts?.checkRev &&
    cached &&
    ((cached.remoteSyncedAt > 0 && now - cached.remoteSyncedAt < LIB_CACHE_TTL_MS) ||
      (cached.cachedAt > 0 && now - cached.cachedAt < 10_000))
  ) {
    return cached.snapshot;
  }

  if (forceRefresh) {
    clearCloudBackoff();
  }
  if (Date.now() < readCloudBackoffUntil()) {
    return cached?.snapshot || null;
  }

  // Push any queued local mutations BEFORE pulling from Neon so offline/recent likes are never overwritten
  if (pendingOpsMap.size > 0) {
    await flushPendingCloudOps(false);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const revParam =
      !forceRefresh && cached?.rev ? `&rev=${encodeURIComponent(cached.rev)}` : '';
    const res = await fetch(`/api/library?listenerId=${encodeURIComponent(cleanId)}${revParam}`, {
      credentials: 'include',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) {
        recordCloudBackoff();
      }
      return cached?.snapshot || null;
    }
    const data = (await res.json()) as CloudLibrarySnapshot;
    if (data && data.connected && data.unchanged && cached?.snapshot) {
      clearCloudBackoff();
      writeCachedLibrary(cleanId, cached.snapshot, Date.now(), data.rev || cached.rev);
      return cached.snapshot;
    }
    if (data && data.connected) {
      clearCloudBackoff();
      // Preserve locally tracked play/search history alongside authoritative Neon favorites & albums
      const merged: CloudLibrarySnapshot = cached
        ? {
            ...data,
            recentHistory:
              data.recentHistory.length > 0 ? data.recentHistory : cached.snapshot.recentHistory,
            searchHistory:
              (data.searchHistory?.length || 0) > 0
                ? data.searchHistory
                : cached.snapshot.searchHistory
          }
        : data;
      writeCachedLibrary(cleanId, merged, Date.now(), data.rev);
      notifyCrossTabSync(cleanId);
      return merged;
    }
    return cached?.snapshot || null;
  } catch {
    return cached?.snapshot || null;
  }
}

let mutationChain: Promise<unknown> = Promise.resolve();

export function mutateNeonLibrary(
  action: string,
  payload: Record<string, unknown>
): Promise<CloudLibrarySnapshot | null> {
  const executeMutation = async (): Promise<CloudLibrarySnapshot | null> => {
    const { listenerId, displayName } = getOrCreateListenerIdentity();
    const cached = readCachedLibrary(listenerId);
    const base = cached?.snapshot || buildEmptySnapshot(listenerId, displayName);
    const optimistic = applyOptimisticMutation(base, action, payload);
    writeCachedLibrary(listenerId, optimistic);

    // Ephemeral events & anonymous guest mode stay 100% browser-local (0 ms Vercel compute)
    if (LOCAL_ONLY_ACTIONS.has(action) || !hasCloudSessionHint()) {
      return optimistic;
    }

    const createdAlbumId = action === 'create_album' ? optimistic.albums[0]?.id : undefined;
    const createdShareCode = action === 'create_album' ? optimistic.albums[0]?.shareCode : undefined;
    const normalizedPayload: Record<string, unknown> = { ...payload };

    if (action === 'toggle_favorite') {
      const track = normalizeTrackPayload(payload.track);
      if (track) {
        normalizedPayload.track = track;
        normalizedPayload.forceState =
          typeof payload.forceState === 'boolean'
            ? payload.forceState
            : optimistic.favorites.some((f) => f.id === track.id);
      }
    } else if (action === 'add_to_album') {
      const track = normalizeTrackPayload(payload.track);
      if (track) {
        normalizedPayload.track = track;
      }
    } else if (action === 'toggle_follow_artist') {
      const artistName = sanitizeText(payload.artistName, 120);
      if (artistName) {
        normalizedPayload.forceState = optimistic.followedArtists.some(
          (a) => a.name.toLowerCase() === artistName.toLowerCase()
        );
      }
    } else if (action === 'create_album' && createdAlbumId) {
      normalizedPayload.albumId = createdAlbumId;
      if (createdShareCode) {
        normalizedPayload.shareCode = createdShareCode;
      }
    } else if (action === 'sync_local_state') {
      const rawFavs = Array.isArray(payload.favorites) ? payload.favorites : [];
      normalizedPayload.favorites = rawFavs
        .slice(0, 200)
        .map(normalizeTrackPayload)
        .filter((t): t is Track => Boolean(t));
      const rawAlbums = Array.isArray(payload.albums) ? payload.albums : [];
      normalizedPayload.albums = rawAlbums.slice(0, 30).map((alb) => {
        const a = (alb || {}) as Partial<UserPlaylist>;
        return {
          id: sanitizeId(a.id, '', 96),
          name: sanitizeText(a.name, 80),
          description: sanitizeText(a.description, 240, ''),
          coverUrl: sanitizeText(a.coverUrl, 1000, ''),
          shareCode: sanitizeId(a.shareCode, '', 24).toUpperCase(),
          isPublic: a.isPublic !== false,
          tracks: (Array.isArray(a.tracks) ? a.tracks : [])
            .slice(0, 60)
            .map(normalizeTrackPayload)
            .filter((t): t is Track => Boolean(t))
        };
      });
    }

    // Immediate cloud sync for structural album creation / login local-merge unless backed off
    if (action === 'create_album' || action === 'sync_local_state') {
      if (Date.now() >= readCloudBackoffUntil()) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          const res = await fetch('/api/library', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              listenerId,
              displayName,
              action,
              ...normalizedPayload
            }),
            signal: controller.signal
          });
          clearTimeout(timer);
          if (res.ok) {
            const data = (await res.json()) as CloudLibrarySnapshot;
            if (data && data.connected) {
              clearCloudBackoff();
              writeCachedLibrary(listenerId, data, Date.now(), data.rev);
              notifyCrossTabSync(listenerId);
              return data;
            }
          } else if (isQuotaOrServiceError(res.status)) {
            recordCloudBackoff();
          }
        } catch {
          recordCloudBackoff();
        }
      }

      // Quota-fallback queue preserves structural edits safely for next recovery batch
      scheduleCloudOp({
        key: createdAlbumId ? `create_album:${createdAlbumId}` : `${action}:${listenerId}`,
        listenerId,
        displayName,
        action,
        payload: normalizedPayload
      });
      return optimistic;
    }

    // Coalesce & debounce lightweight persistent Neon mutations (favorites, album edits, follows, profile)
    const opKey =
      action === 'toggle_favorite'
        ? `${action}:${String((payload.track as Track | undefined)?.id || '')}`
        : action === 'update_favorite_meta'
          ? `${action}:${String(payload.trackId || '')}`
          : action === 'add_to_album' || action === 'remove_from_album'
            ? `${action}:${String(payload.albumId || '')}:${String((payload.track as Track | undefined)?.id || payload.trackId || '')}`
            : `${action}:${String(payload.albumId || payload.artistName || 'profile')}`;

    scheduleCloudOp({
      key: opKey,
      listenerId,
      displayName,
      action,
      payload: normalizedPayload
    });

    return optimistic;
  };

  const next = mutationChain.then(executeMutation, executeMutation);
  mutationChain = next.catch(() => null);
  return next;
}

function readLocalBlendsCache(listenerId: string): { blends: BlendRoom[]; cachedAt: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${BLENDS_CACHE_PREFIX}${listenerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { blends?: BlendRoom[]; cachedAt?: number };
    if (!Array.isArray(parsed.blends)) return null;
    return { blends: parsed.blends, cachedAt: Number(parsed.cachedAt) || 0 };
  } catch {
    return null;
  }
}

function writeLocalBlendsCache(listenerId: string, blends: BlendRoom[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${BLENDS_CACHE_PREFIX}${listenerId}`,
      JSON.stringify({ blends, cachedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function buildLocalBlendRoom(params: {
  listenerId: string;
  displayName: string;
  title?: string;
  tracks: Track[];
  partnerName?: string;
  partnerId?: string;
  partnerTracks?: Track[];
}): BlendRoom {
  const summarize = (rawTracks: Track[] | undefined, fallbackName: string) => {
    const safeTracks = (Array.isArray(rawTracks) ? rawTracks : [])
      .map(normalizeTrackPayload)
      .filter((t): t is Track => Boolean(t))
      .slice(0, 40);
    const artistSet = new Set<string>();
    const genreSet = new Set<string>();
    let bpmSum = 0;
    for (const t of safeTracks) {
      const primary = String(t.artist || '').split(/,|feat\.?|ft\.?|&/i)[0].trim();
      if (primary) artistSet.add(primary);
      genreSet.add(t.genre || 'Pop');
      bpmSum += Number(t.bpm) || 120;
    }
    return {
      name: sanitizeText(fallbackName, 60, 'Listener'),
      artists: [...artistSet],
      genres: [...genreSet],
      avgBpm: safeTracks.length > 0 ? Math.round(bpmSum / safeTracks.length) : 118,
      tracks: safeTracks
    };
  };

  const creatorSummary = summarize(params.tracks, params.displayName);
  const partnerTracks = Array.isArray(params.partnerTracks) ? params.partnerTracks : [];
  const hasPartner = partnerTracks.length > 0 && Boolean(sanitizeText(params.partnerName, 60));
  const now = Date.now();
  const blendCode = `BLND-${randomHex(2)}${Math.floor(10 + Math.random() * 89)}`;

  if (!hasPartner) {
    return {
      blendCode,
      creatorId: params.listenerId,
      creatorName: creatorSummary.name,
      partnerId: null,
      partnerName: null,
      title: sanitizeText(params.title, 96, `${creatorSummary.name} Blend`),
      matchScore: 100,
      sharedArtists: creatorSummary.artists.slice(0, 6),
      sharedGenres: creatorSummary.genres.slice(0, 6),
      blendedTracks: creatorSummary.tracks,
      creatorProfile: {
        name: creatorSummary.name,
        artists: creatorSummary.artists,
        genres: creatorSummary.genres,
        avgBpm: creatorSummary.avgBpm
      },
      partnerProfile: null,
      status: 'open',
      createdAt: now,
      updatedAt: now
    };
  }

  const partnerSummary = summarize(partnerTracks, sanitizeText(params.partnerName, 60, 'Curated Mix'));
  const artistSetA = new Set(creatorSummary.artists.map((a) => a.toLowerCase()));
  const sharedArtists = partnerSummary.artists.filter((a) => artistSetA.has(a.toLowerCase()));
  const genreSetA = new Set(creatorSummary.genres.map((g) => g.toLowerCase()));
  const sharedGenres = partnerSummary.genres.filter((g) => genreSetA.has(g.toLowerCase()));

  const bpmScore = Math.max(0, 28 - Math.abs(creatorSummary.avgBpm - partnerSummary.avgBpm) * 0.6);
  const unionArtists = Math.max(1, new Set([...artistSetA, ...partnerSummary.artists.map((a) => a.toLowerCase())]).size);
  const artistScore = Math.min(40, (sharedArtists.length / unionArtists) * 110);
  const unionGenres = Math.max(1, new Set([...genreSetA, ...partnerSummary.genres.map((g) => g.toLowerCase())]).size);
  const genreScore = Math.min(32, (sharedGenres.length / unionGenres) * 65);
  const matchScore = Math.max(46, Math.min(99, Math.round(32 + artistScore + genreScore + bpmScore)));

  const seenKeys = new Set<string>();
  const blendedTracks: Track[] = [];
  const maxLen = Math.max(creatorSummary.tracks.length, partnerSummary.tracks.length);
  for (let i = 0; i < maxLen && blendedTracks.length < 36; i += 1) {
    const pair = [
      creatorSummary.tracks[i] ? { ...creatorSummary.tracks[i], sourceTag: `Blend · ${creatorSummary.name}` } : null,
      partnerSummary.tracks[i] ? { ...partnerSummary.tracks[i], sourceTag: `Blend · ${partnerSummary.name}` } : null
    ];
    for (const item of pair) {
      if (!item) continue;
      const primary = String(item.artist || '').split(/\s*(?:,|feat\.?|ft\.?|&| x )\s*/i)[0].trim().toLowerCase();
      const key = `${item.title.toLowerCase()}::${primary}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      blendedTracks.push(item);
    }
  }

  return {
    blendCode,
    creatorId: params.listenerId,
    creatorName: creatorSummary.name,
    partnerId: sanitizeId(params.partnerId, 'persona', 96),
    partnerName: partnerSummary.name,
    title: sanitizeText(params.title, 96, `${creatorSummary.name} + ${partnerSummary.name}`),
    matchScore,
    sharedArtists: sharedArtists.slice(0, 8),
    sharedGenres: sharedGenres.slice(0, 8),
    blendedTracks,
    creatorProfile: {
      name: creatorSummary.name,
      artists: creatorSummary.artists,
      genres: creatorSummary.genres,
      avgBpm: creatorSummary.avgBpm
    },
    partnerProfile: {
      name: partnerSummary.name,
      artists: partnerSummary.artists,
      genres: partnerSummary.genres,
      avgBpm: partnerSummary.avgBpm
    },
    status: 'matched',
    createdAt: now,
    updatedAt: now
  };
}

export async function fetchListenerBlends(
  listenerId: string,
  forceRefresh = false
): Promise<BlendRoom[]> {
  const cleanId = sanitizeId(listenerId, '', 96);
  if (!cleanId) return [];

  const cached = readLocalBlendsCache(cleanId);
  if (!hasCloudSessionHint()) {
    return cached?.blends || [];
  }

  if (!forceRefresh && cached && Date.now() - cached.cachedAt < BLENDS_CACHE_TTL_MS) {
    return cached.blends;
  }

  if (Date.now() < readCloudBackoffUntil()) {
    return cached?.blends || [];
  }

  try {
    const res = await fetch(`/api/blend?listenerId=${encodeURIComponent(cleanId)}`, {
      credentials: 'include'
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) recordCloudBackoff();
      return cached?.blends || [];
    }
    const data = (await res.json()) as { blends?: BlendRoom[] };
    const list = Array.isArray(data.blends) ? data.blends : [];
    clearCloudBackoff();
    writeLocalBlendsCache(cleanId, list);
    return list;
  } catch {
    return cached?.blends || [];
  }
}

export async function fetchBlendByCode(code: string): Promise<BlendRoom | null> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return null;
  const { listenerId } = getOrCreateListenerIdentity();
  const localMatch = readLocalBlendsCache(listenerId)?.blends.find(
    (b) => b.blendCode.toUpperCase() === cleanCode
  );
  if (Date.now() < readCloudBackoffUntil()) {
    return localMatch || null;
  }
  try {
    const res = await fetch(`/api/blend?code=${encodeURIComponent(cleanCode)}`, {
      credentials: 'include'
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) recordCloudBackoff();
      return localMatch || null;
    }
    const data = (await res.json()) as { blend?: BlendRoom };
    clearCloudBackoff();
    return data.blend || localMatch || null;
  } catch {
    return localMatch || null;
  }
}

export async function createBlendInNeon(params: {
  title?: string;
  tracks: Track[];
  partnerName?: string;
  partnerId?: string;
  partnerTracks?: Track[];
}): Promise<BlendRoom | null> {
  const { listenerId, displayName } = getOrCreateListenerIdentity();
  const localSave = () => {
    const room = buildLocalBlendRoom({ listenerId, displayName, ...params });
    const prev = readLocalBlendsCache(listenerId)?.blends || [];
    writeLocalBlendsCache(listenerId, [room, ...prev].slice(0, 25));
    return room;
  };

  if (!hasCloudSessionHint() || Date.now() < readCloudBackoffUntil()) {
    return localSave();
  }

  try {
    const res = await fetch('/api/blend', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_blend',
        listenerId,
        displayName,
        ...params
      })
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) {
        recordCloudBackoff();
        return localSave();
      }
      return null;
    }
    const data = (await res.json()) as { blend?: BlendRoom };
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`${BLENDS_CACHE_PREFIX}${listenerId}`);
    }
    clearCloudBackoff();
    return data.blend || null;
  } catch {
    recordCloudBackoff();
    return localSave();
  }
}

export async function joinBlendInNeon(blendCode: string, tracks: Track[]): Promise<BlendRoom | null> {
  const { listenerId, displayName } = getOrCreateListenerIdentity();
  const cleanCode = blendCode.trim().toUpperCase();
  if (!cleanCode) return null;

  const localJoinFallback = () => {
    const prev = readLocalBlendsCache(listenerId)?.blends || [];
    const existing = prev.find((b) => b.blendCode.toUpperCase() === cleanCode);
    if (existing) return existing;
    const room = buildLocalBlendRoom({
      listenerId,
      displayName,
      title: `Blend ${cleanCode}`,
      tracks
    });
    writeLocalBlendsCache(listenerId, [room, ...prev].slice(0, 25));
    return room;
  };

  if (!hasCloudSessionHint() || Date.now() < readCloudBackoffUntil()) {
    return localJoinFallback();
  }

  try {
    const res = await fetch('/api/blend', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'join_blend',
        listenerId,
        displayName,
        blendCode: cleanCode,
        tracks
      })
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) {
        recordCloudBackoff();
        return localJoinFallback();
      }
      return null;
    }
    const data = (await res.json()) as { blend?: BlendRoom };
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`${BLENDS_CACHE_PREFIX}${listenerId}`);
    }
    clearCloudBackoff();
    return data.blend || null;
  } catch {
    recordCloudBackoff();
    return localJoinFallback();
  }
}

export async function deleteBlendInNeon(blendCode: string): Promise<BlendRoom[] | null> {
  const { listenerId } = getOrCreateListenerIdentity();
  const deleteLocal = () => {
    const prev = readLocalBlendsCache(listenerId)?.blends || [];
    const filtered = prev.filter((b) => b.blendCode !== blendCode);
    writeLocalBlendsCache(listenerId, filtered);
    return filtered;
  };

  if (!hasCloudSessionHint() || Date.now() < readCloudBackoffUntil()) {
    return deleteLocal();
  }

  try {
    const res = await fetch('/api/blend', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'delete_blend',
        listenerId,
        blendCode
      })
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) {
        recordCloudBackoff();
        return deleteLocal();
      }
      return null;
    }
    const data = (await res.json()) as { blends?: BlendRoom[] };
    const list = Array.isArray(data.blends) ? data.blends : [];
    clearCloudBackoff();
    writeLocalBlendsCache(listenerId, list);
    return list;
  } catch {
    recordCloudBackoff();
    return deleteLocal();
  }
}

export async function fetchSharedAlbum(shareCode: string): Promise<UserPlaylist | null> {
  const cleanCode = shareCode.trim().toUpperCase();
  if (!cleanCode || Date.now() < readCloudBackoffUntil()) return null;
  try {
    const res = await fetch(`/api/blend?albumCode=${encodeURIComponent(cleanCode)}`, {
      credentials: 'include'
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) recordCloudBackoff();
      return null;
    }
    const data = (await res.json()) as { album?: UserPlaylist };
    clearCloudBackoff();
    return data.album || null;
  } catch {
    return null;
  }
}

export async function cloneSharedAlbumToNeon(
  shareCode: string
): Promise<CloudLibrarySnapshot | null> {
  const { listenerId, displayName } = getOrCreateListenerIdentity();
  const cloneLocally = async (): Promise<CloudLibrarySnapshot | null> => {
    const sharedAlbum = await fetchSharedAlbum(shareCode);
    if (!sharedAlbum) return null;
    const cached = readCachedLibrary(listenerId);
    const base = cached?.snapshot || buildEmptySnapshot(listenerId, displayName);
    const nextSnap = applyOptimisticMutation(base, 'create_album', {
      name: sharedAlbum.name,
      description: sharedAlbum.description || '',
      coverUrl: sharedAlbum.coverUrl || sharedAlbum.tracks[0]?.coverUrl || '',
      initialTrack: sharedAlbum.tracks[0]
    });
    const createdId = nextSnap.albums[0]?.id;
    let updatedSnap = nextSnap;
    if (createdId) {
      for (const extra of sharedAlbum.tracks.slice(1)) {
        updatedSnap = applyOptimisticMutation(updatedSnap, 'add_to_album', {
          albumId: createdId,
          track: extra
        });
      }
    }
    writeCachedLibrary(listenerId, updatedSnap);
    return updatedSnap;
  };

  if (!hasCloudSessionHint() || Date.now() < readCloudBackoffUntil()) {
    return cloneLocally();
  }

  try {
    const res = await fetch('/api/blend', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'clone_shared_album',
        listenerId,
        displayName,
        shareCode: shareCode.trim().toUpperCase()
      })
    });
    if (!res.ok) {
      if (isQuotaOrServiceError(res.status)) {
        recordCloudBackoff();
        return cloneLocally();
      }
      return null;
    }
    const data = (await res.json()) as { snapshot?: CloudLibrarySnapshot };
    if (data.snapshot && data.snapshot.connected) {
      clearCloudBackoff();
      writeCachedLibrary(listenerId, data.snapshot, Date.now());
      return data.snapshot;
    }
    return null;
  } catch {
    recordCloudBackoff();
    return cloneLocally();
  }
}
