import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Disc3,
  FolderPlus,
  Heart,
  Loader2,
  Pause,
  Play,
  Search,
  SkipForward,
  User
} from 'lucide-react';
import type { AuthUser, PlaybackContextInfo, TabType, Track } from '../../types';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { applyCoverFallback, DEFAULT_COVER_DATA_URI } from '../../utils/coverFallback';
import { ThemeLanguageControls } from '../layout/ThemeLanguageControls';
import { computeTrackMusicFlags } from '../../services/recommendationEngine';
import { usePlaybackTime } from '../../hooks/usePlaybackTime';

interface LandingViewProps {
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  currentTime?: number;
  resolvingTrackId: string | null;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onEnterApp: (tab?: TabType, searchQuery?: string) => void;
  onOpenWallet: () => void;
  onOpenPitchDeck: () => void;
  onOpenAuth?: () => void;
  authUser?: AuthUser | null;
  likedTrackIds?: Set<string>;
  onToggleLike?: (track: Track) => void;
  onOpenAddToAlbum?: (track: Track) => void;
  onPlayTrackList?: (
    tracks: Track[],
    shuffle?: boolean,
    contextInfo?: PlaybackContextInfo,
    startIndex?: number
  ) => void;
  lyricsOffset?: number;
}

function formatDurationClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const LandingView: React.FC<LandingViewProps> = ({
  tracks,
  currentTrack,
  isPlaying,
  currentTime: currentTimeProp,
  resolvingTrackId,
  onSelectTrack,
  onTogglePlay,
  onSeek,
  onNext,
  onEnterApp,
  onOpenWallet,
  onOpenPitchDeck,
  onOpenAuth,
  authUser = null,
  likedTrackIds,
  onToggleLike,
  onOpenAddToAlbum,
  lyricsOffset = 0
}) => {
  const { t } = useAppPreferences();
  const liveTime = usePlaybackTime({ cadence: 'lyrics', enabled: currentTimeProp === undefined });
  const currentTime = currentTimeProp ?? liveTime;
  const [heroSearchQuery, setHeroSearchQuery] = useState('');

  const curatedPool = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const item of tracks) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      list.push(item);
      if (list.length >= 12) break;
    }
    return list;
  }, [tracks]);

  const previewTracks = useMemo(() => {
    const unique: Track[] = [];
    const ids = new Set<string>();
    if (currentTrack && currentTrack.id) {
      ids.add(currentTrack.id);
      unique.push(currentTrack);
    }
    for (const item of curatedPool) {
      if (!ids.has(item.id)) {
        ids.add(item.id);
        unique.push(item);
      }
      if (unique.length >= 4) break;
    }
    return unique;
  }, [curatedPool, currentTrack]);

  const currentFlagCount = useMemo(
    () => (currentTrack.musicFlags?.count ?? computeTrackMusicFlags(currentTrack).count),
    [currentTrack]
  );

  const activeLyricText = useMemo(() => {
    const lines = currentTrack.lyrics || [];
    if (lines.length === 0) return `${currentTrack.artist} · ${currentTrack.album}`;
    const effective = Math.max(0, currentTime + lyricsOffset);
    let matched = lines[0]?.text || '';
    for (let i = 0; i < lines.length; i += 1) {
      if (effective >= lines[i].time) {
        matched = lines[i].text;
      } else {
        break;
      }
    }
    return matched || `${currentTrack.artist} · ${currentTrack.album}`;
  }, [currentTrack.lyrics, currentTrack.artist, currentTrack.album, currentTime, lyricsOffset]);

  const isCurrentResolving = resolvingTrackId === currentTrack.id;
  const isLiked = likedTrackIds?.has(currentTrack.id) ?? false;
  const safeDuration = Math.max(currentTrack.duration || 0, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearchQuery.trim();
    onEnterApp('search', q || undefined);
  };

  const editorialIndexRows: {
    num: string;
    title: string;
    desc: string;
    actionLabel: string;
    tab: TabType;
  }[] = [
    {
      num: '01',
      title: t.pillar1Title,
      desc: t.pillar1Desc,
      actionLabel: t.navSearch,
      tab: 'search'
    },
    {
      num: '02',
      title: t.pillar2Title,
      desc: t.pillar2Desc,
      actionLabel: t.navDiscover,
      tab: 'discover'
    },
    {
      num: '03',
      title: t.pillar3Title,
      desc: t.pillar3Desc,
      actionLabel: t.navRadio,
      tab: 'radio'
    },
    {
      num: '04',
      title: t.pillar4Title,
      desc: t.pillar4Desc,
      actionLabel: t.navVisualizer,
      tab: 'visualizer'
    }
  ];

  const architectureSpecs = [
    { metric: '362M+', label: 'Federated Audio Index' },
    { metric: `${currentFlagCount}`, label: 'Acoustic & Cultural Flags' },
    { metric: '23', label: 'Isolated Language Graphs' },
    { metric: '0 ms', label: 'Local-First Guest Sync' }
  ];

  return (
    <div
      data-testid="standalone-landing"
      className="min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col transition-colors"
    >
      {/* Architectural Masthead */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 text-left cursor-pointer shrink-0 group"
            >
              <div className="w-8 h-8 rounded-lg border border-[var(--border-medium)] bg-[var(--bg-surface)] flex items-center justify-center transition-colors group-hover:border-[var(--border-strong)]">
                <Disc3
                  size={15}
                  className={isPlaying ? 'animate-spin text-[var(--accent-emerald)]' : 'text-[var(--text-primary)]'}
                  style={isPlaying ? { animationDuration: '6s' } : undefined}
                />
              </div>
              <span className="font-editorial text-2xl leading-none tracking-tight text-[var(--text-primary)]">
                {t.appName}
              </span>
            </button>

            <span className="hidden lg:inline-flex items-center gap-2 pl-4 border-l border-[var(--border-subtle)] text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-dim)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)]" />
              <span>362M+ CATALOG · {currentFlagCount} FLAGS</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0 [&_select]:max-w-[54px] sm:[&_select]:max-w-none">
            <ThemeLanguageControls variant="landing" />

            {onOpenAuth && (
              <button
                type="button"
                data-testid="landing-auth-btn"
                onClick={onOpenAuth}
                aria-label={authUser ? authUser.displayName : t.authSignIn}
                className="min-h-[44px] sm:min-h-[38px] px-3 sm:px-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-medium)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <User size={13} className="text-[var(--accent-text)] shrink-0" />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {authUser ? authUser.displayName : t.authSignIn}
                </span>
              </button>
            )}

            <button
              type="button"
              data-testid="enter-app-btn"
              onClick={() => onEnterApp('discover')}
              className="min-h-[44px] sm:min-h-[38px] px-4 sm:px-5 rounded-full bg-[var(--ink-solid)] text-[var(--ink-solid-fg)] text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span className="sm:hidden">Player</span>
              <span className="hidden sm:inline">{t.enterPlayerCta}</span>
              <ArrowRight size={13} className="hidden sm:inline" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Asymmetric 7/5 Broadsheet Hero + Studio Reference Monitor */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Broadsheet Column */}
            <div className="lg:col-span-7 space-y-7 min-w-0">
              <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--text-dim)]">
                <span className="w-7 h-px bg-[var(--border-strong)] shrink-0" />
                <span>{t.editorialEyebrow}</span>
              </div>

              <h1 className="font-editorial text-[44px] sm:text-[62px] xl:text-[70px] leading-[0.99] tracking-[-0.025em] text-[var(--text-primary)]">
                {t.editorialHeroLead}{' '}
                <span className="italic font-normal text-[var(--text-secondary)]">
                  {t.editorialHeroHighlight}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
                {t.editorialDeck}
              </p>

              {/* Direct Catalog Search Entry */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="flex flex-col sm:flex-row gap-2 max-w-xl p-1.5 rounded-2xl border border-[var(--border-medium)] bg-[var(--bg-surface)]"
              >
                <div className="relative flex-1 min-w-0">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-dim)] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={heroSearchQuery}
                    onChange={(e) => setHeroSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    aria-label={t.searchPlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-dim)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[var(--ink-solid)] text-[var(--ink-solid-fg)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                >
                  <span>{t.navSearch}</span>
                  <ArrowRight size={13} />
                </button>
              </form>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="hero-enter-player-btn"
                  onClick={() => onEnterApp('discover')}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-[var(--ink-solid)] text-[var(--ink-solid-fg)] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>{t.enterPlayerCta}</span>
                  <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  data-testid="hero-open-music-btn"
                  onClick={() => onEnterApp('music')}
                  className="min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-medium)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Disc3 size={15} className="text-[var(--accent-text)]" />
                  <span>{t.navMusic}</span>
                </button>

                <button
                  type="button"
                  data-testid="hero-preview-toggle"
                  onClick={onTogglePlay}
                  className="min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] text-[var(--text-primary)] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {isCurrentResolving ? (
                    <Loader2 size={15} className="animate-spin text-[var(--accent-text)]" />
                  ) : isPlaying ? (
                    <Pause size={15} className="text-[var(--accent-text)]" />
                  ) : (
                    <Play size={15} className="fill-current" />
                  )}
                  <span>{t.previewTrackLabel}</span>
                </button>
              </div>

              {/* Precision Hairline Architecture Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-subtle)] rounded-xl overflow-hidden bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
                {architectureSpecs.map((spec) => (
                  <div key={spec.label} className="px-4 py-3 space-y-0.5">
                    <div className="font-mono text-base sm:text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                      {spec.metric}
                    </div>
                    <div className="text-[11px] text-[var(--text-dim)] leading-tight">
                      {spec.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Studio Reference Monitor */}
            <div className="lg:col-span-5 min-w-0">
              <div
                data-testid="landing-preview-player"
                className="rounded-2xl border border-[var(--border-medium)] bg-[var(--bg-surface)] overflow-hidden transition-colors"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                {/* Console Monitor Header */}
                <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--text-dim)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isPlaying
                          ? 'bg-[var(--accent-emerald)] animate-pulse'
                          : 'bg-[var(--text-dim)]'
                      }`}
                    />
                    <span className="truncate">
                      MONITOR A · {currentFlagCount}F GENOME
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterApp('discover')}
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                  >
                    <span>{t.tryInPlayer}</span>
                    <ArrowUpRight size={12} />
                  </button>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Active Master Frame */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-medium)] shrink-0">
                      <img
                        src={currentTrack.coverUrl || DEFAULT_COVER_DATA_URI}
                        alt={currentTrack.title}
                        onError={(e) => applyCoverFallback(e, currentTrack.title, currentTrack.artist)}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold">
                        <span>{currentFlagCount}f</span>
                        <span>·</span>
                        <span className="truncate max-w-[140px]">{currentTrack.genre}</span>
                      </div>
                      <h2 className="font-editorial text-2xl sm:text-[28px] leading-tight text-[var(--text-primary)] truncate">
                        {currentTrack.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
                        {currentTrack.artist}
                      </p>
                      <p className="text-[11px] italic text-[var(--text-dim)] truncate">
                        {activeLyricText}
                      </p>
                    </div>
                  </div>

                  {/* Timecode Scrubber & Tactile Transport */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--text-dim)] tabular-nums">
                      <span>{formatDurationClock(currentTime)}</span>
                      <div
                        role="slider"
                        tabIndex={0}
                        aria-label={t.nowPlaying}
                        aria-valuemin={0}
                        aria-valuemax={safeDuration}
                        aria-valuenow={Math.floor(currentTime)}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                          onSeek(Math.floor(ratio * safeDuration));
                        }}
                        className="flex-1 h-1.5 rounded-full bg-[var(--bg-elevated)] cursor-pointer overflow-hidden"
                      >
                        <div
                          className="h-full bg-[var(--accent-emerald)] transition-[width] duration-150"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span>{formatDurationClock(currentTrack.duration)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid="landing-play-btn"
                          onClick={onTogglePlay}
                          className="min-h-[40px] px-4 rounded-full bg-[var(--ink-solid)] text-[var(--ink-solid-fg)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          {isCurrentResolving ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : isPlaying ? (
                            <Pause size={14} className="fill-current" />
                          ) : (
                            <Play size={14} className="fill-current" />
                          )}
                          <span>{isPlaying ? 'Pause' : 'Play'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={onNext}
                          aria-label="Next track"
                          className="w-10 h-10 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <SkipForward size={15} />
                        </button>

                        {onToggleLike && (
                          <button
                            type="button"
                            onClick={() => onToggleLike(currentTrack)}
                            aria-label={t.likedSongs}
                            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                              isLiked
                                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-dim)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Heart size={15} className={isLiked ? 'fill-current' : ''} />
                          </button>
                        )}

                        {onOpenAddToAlbum && (
                          <button
                            type="button"
                            data-testid="landing-album-btn"
                            onClick={() => onOpenAddToAlbum(currentTrack)}
                            aria-label={t.addToAlbum}
                            title={t.addToAlbum}
                            className="w-10 h-10 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-dim)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <FolderPlus size={15} />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onEnterApp('visualizer')}
                        className="hidden sm:inline-block text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        {t.lyrics} &amp; {t.modeOrbwave}
                      </button>
                    </div>
                  </div>

                  {/* 4-Row Master Reference Track Sheet */}
                  <div className="border-t border-[var(--border-subtle)] pt-3 divide-y divide-[var(--border-subtle)]">
                    {previewTracks.map((item, idx) => {
                      const selected = item.id === currentTrack.id;
                      const resolving = resolvingTrackId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => (selected ? onTogglePlay() : onSelectTrack(item))}
                          className={`w-full py-2 px-2 flex items-center justify-between gap-3 text-left rounded-lg transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[var(--bg-elevated)]'
                              : 'hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-[11px] font-mono text-[var(--text-dim)] w-4 shrink-0 tabular-nums">
                              0{idx + 1}
                            </span>
                            <img
                              src={item.coverUrl || DEFAULT_COVER_DATA_URI}
                              alt={item.title}
                              onError={(e) => applyCoverFallback(e, item.title, item.artist)}
                              className="w-8 h-8 rounded object-cover shrink-0 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-semibold truncate ${
                                  selected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-dim)] truncate">
                                {item.artist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-[var(--text-dim)] tabular-nums">
                            <span>{formatDurationClock(item.duration)}</span>
                            {resolving ? (
                              <Loader2 size={13} className="animate-spin text-[var(--accent-text)]" />
                            ) : selected && isPlaying ? (
                              <Pause size={13} className="text-[var(--accent-text)]" />
                            ) : (
                              <Play size={13} />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric 12-Column Workspace Bento Ledger */}
        <section
          data-testid="landing-portals"
          className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-12 border-t border-[var(--border-subtle)] space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-dim)]">
                Dedicated Player Workspaces
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[var(--text-primary)]">
                Engineered Listening Destinations
              </h2>
            </div>

            <button
              type="button"
              data-testid="landing-browse-music-btn"
              onClick={() => onEnterApp('music')}
              className="text-xs font-semibold text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Open /music Hub</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Flagship Left 6-Col Portal (/music) */}
            <button
              type="button"
              data-testid="landing-music-portal-card"
              onClick={() => onEnterApp('music')}
              className="lg:col-span-6 p-6 rounded-2xl border border-[var(--border-medium)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-left transition-colors cursor-pointer group flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-text)] font-bold">
                    /music · Flagship Hub
                  </span>
                  <ArrowUpRight size={15} className="text-[var(--text-dim)] group-hover:text-[var(--text-primary)] transition-colors" />
                </div>
                <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                  {t.navMusic} Catalog &amp; Editorial Charts
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  Federated studio masters across 362M+ reachable tracks with verified Pop Timur Viral &amp; Galau mixes, Popular Albums, and regional daily charts.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center -space-x-2">
                  {previewTracks.slice(0, 3).map((coverItem) => (
                    <img
                      key={`portal-cov-${coverItem.id}`}
                      src={coverItem.coverUrl || DEFAULT_COVER_DATA_URI}
                      alt={coverItem.title}
                      onError={(e) => applyCoverFallback(e, coverItem.title, coverItem.artist)}
                      className="w-9 h-9 rounded-lg object-cover border border-[var(--border-medium)] bg-[var(--bg-elevated)]"
                    />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Browse /music</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </button>

            {/* Right 6-Col Architectural 2x2 Grid */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 border border-[var(--border-subtle)] rounded-2xl overflow-hidden bg-[var(--bg-surface)] divide-y sm:divide-y-0">
              <button
                type="button"
                onClick={() => onEnterApp('discover')}
                className="p-5 sm:border-r sm:border-b border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-left transition-colors cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-text)] font-bold">
                    /home
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.navLanding}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Personalized Daily Mixes, Jump Back In shelf, and continuous cohesive autoplay.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>{t.enterPlayerCta}</span>
                  <ArrowRight size={12} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onEnterApp('search')}
                className="p-5 sm:border-b border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-left transition-colors cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-text)] font-bold">
                    /search
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.navSearch}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Instant song, album, playlist, and lyric search filtered across 28 orthogonal flags.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Browse /search</span>
                  <ArrowRight size={12} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onEnterApp('radio')}
                className="p-5 sm:border-r border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-left transition-colors cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-text)] font-bold">
                    /radio
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.navRadio}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Live global stations indexed by language, city, genre, and real-time audio health.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Browse /radio</span>
                  <ArrowRight size={12} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onEnterApp('blend')}
                className="p-5 hover:bg-[var(--bg-elevated)] text-left transition-colors cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-text)] font-bold">
                    /blend
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.navBlend}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Combine listener taste vectors into a shared acoustic room with local-first resilience.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Browse /blend</span>
                  <ArrowRight size={12} />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* 4-Row Typographic Capabilities Ledger */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-12 border-t border-[var(--border-subtle)]">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-dim)] mb-6">
            {t.landingHighlightsTitle}
          </p>

          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {editorialIndexRows.map((row) => (
              <button
                key={row.num}
                type="button"
                onClick={() => onEnterApp(row.tab)}
                className="w-full py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-8 text-left group cursor-pointer transition-colors hover:bg-[var(--bg-surface)] px-2 sm:px-3"
              >
                <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                  <span className="font-mono text-xs text-[var(--text-dim)] shrink-0 tabular-nums">
                    {row.num}
                  </span>
                  <h3 className="font-editorial text-xl sm:text-2xl text-[var(--text-primary)] shrink-0">
                    {row.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 min-w-0 flex-1 pl-8 sm:pl-0">
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md sm:text-right">
                    {row.desc}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-dim)] group-hover:text-[var(--text-primary)] shrink-0 transition-colors">
                    <span className="hidden md:inline">{row.actionLabel}</span>
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Editorial Colophon Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-10 flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="space-y-2 max-w-xs">
            <span className="font-editorial text-2xl text-[var(--text-primary)] block">
              {t.appName}
            </span>
            <p className="text-xs text-[var(--text-dim)] leading-relaxed">
              {t.footerTagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-16 text-xs">
            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-dim)]">
                {t.footerExplore}
              </p>
              <div className="flex flex-col items-start gap-1.5">
                <button
                  type="button"
                  data-testid="footer-music-link"
                  onClick={() => onEnterApp('music')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navMusic}
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('discover')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navDiscover}
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('search')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navSearch}
                </button>
                <button
                  type="button"
                  data-testid="footer-favorites-link"
                  onClick={() => onEnterApp('favorites')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navFavorites}
                </button>
                <button
                  type="button"
                  data-testid="footer-blend-link"
                  onClick={() => onEnterApp('blend')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navBlend}
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('radio')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navRadio}
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('podcasts')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navPodcasts}
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('visualizer')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navVisualizer}
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-dim)]">
                {t.footerProtocol}
              </p>
              <div className="flex flex-col items-start gap-1.5">
                <button
                  type="button"
                  data-testid="footer-proof-link"
                  onClick={() => onEnterApp('proofOfStream')}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navProofOfStream}
                </button>
                <button
                  type="button"
                  data-testid="footer-pitch-link"
                  onClick={onOpenPitchDeck}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.navPitchDeck}
                </button>
                <button
                  type="button"
                  data-testid="footer-wallet-link"
                  onClick={onOpenWallet}
                  className="py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {t.connectWallet}
                </button>
                <a
                  href="./downloads/sonacast.apk"
                  download="sonacast.apk"
                  data-testid="footer-apk-link"
                  className="py-1 text-[var(--accent-text)] hover:underline inline-flex items-center gap-1"
                >
                  <span>{t.downloadApk}</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
