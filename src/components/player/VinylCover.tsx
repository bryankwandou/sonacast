import React, { useEffect, useRef } from 'react';
import { sharedAudioEngine } from '../../services/audioEngine';
import { applyCoverFallback, DEFAULT_COVER_DATA_URI } from '../../utils/coverFallback';
import { Disc3, Radio } from 'lucide-react';

interface VinylCoverProps {
  coverUrl: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  isPlaying: boolean;
  lowCpuMode?: boolean;
}

export const VinylCover: React.FC<VinylCoverProps> = ({
  coverUrl,
  title,
  artist,
  album,
  genre,
  isPlaying,
  lowCpuMode = false
}) => {
  const ambientGlowRef = useRef<HTMLDivElement | null>(null);
  const discRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const resetTransforms = () => {
      if (ambientGlowRef.current) {
        ambientGlowRef.current.style.transform = 'scale(1)';
      }
      if (discRef.current) {
        discRef.current.style.transform = 'scale(1)';
      }
    };

    if (!isPlaying || lowCpuMode) {
      resetTransforms();
      return;
    }

    let animId = 0;
    let lastFrameMs = 0;
    const poll = (now: number) => {
      if (now - lastFrameMs >= 85) {
        lastFrameMs = now;
        const hidden =
          typeof document !== 'undefined' &&
          (document.hidden || document.documentElement.dataset.androidBg === 'true');
        if (!hidden) {
          const bass = sharedAudioEngine.getSpectrum().bass;
          if (ambientGlowRef.current) {
            ambientGlowRef.current.style.transform = `scale(${(1 + bass * 0.4).toFixed(3)})`;
          }
          if (discRef.current) {
            discRef.current.style.transform = `scale(${(1 + bass * 0.04).toFixed(3)})`;
          }
        }
      }
      animId = requestAnimationFrame(poll);
    };
    animId = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(animId);
      resetTransforms();
    };
  }, [isPlaying, lowCpuMode]);

  return (
    <div
      className="relative w-full h-full min-h-[280px] sm:min-h-[320px] xl:min-h-[400px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] flex flex-col items-center justify-center p-5 sm:p-7 select-none transition-colors"
      style={{ background: 'var(--hero-gradient)', boxShadow: 'var(--card-shadow)' }}
    >
      {/* Background ambient lighting */}
      <div
        ref={ambientGlowRef}
        className="absolute w-80 h-80 sm:w-96 sm:h-96 rounded-full bg-[var(--accent-soft)] blur-3xl pointer-events-none transition-transform duration-100 ease-out"
        style={{ transform: 'scale(1)' }}
      />

      {/* Main Turntable Stage */}
      <div className="relative flex items-center justify-center">
        {/* Vinyl Disc */}
        <div
          ref={discRef}
          className={`relative w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-gradient-to-tr from-black via-[#111622] to-black shadow-2xl border-4 border-[#1E2536] flex items-center justify-center transition-transform duration-75 ${
            isPlaying ? 'animate-[spin_20s_linear_infinite]' : ''
          }`}
          style={{
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45), 0 0 28px rgba(16, 185, 129, 0.22)',
            transform: 'scale(1)'
          }}
        >
          {/* Vinyl Grooves */}
          <div className="absolute inset-4 rounded-full border border-white/5" />
          <div className="absolute inset-8 rounded-full border border-white/5" />
          <div className="absolute inset-12 rounded-full border border-white/5" />
          <div className="absolute inset-16 rounded-full border border-white/5" />
          <div className="absolute inset-20 rounded-full border border-white/5" />

          {/* Album Cover Center Label */}
          <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden border-2 border-[var(--accent-emerald)] shadow-inner">
            <img
              src={coverUrl || DEFAULT_COVER_DATA_URI}
              alt={title}
              onError={(e) => applyCoverFallback(e, title, artist)}
              className="w-full h-full object-cover"
            />
            {/* Center Spindle Hole */}
            <div className="absolute inset-0 m-auto w-6 h-6 rounded-full bg-[#07090F] border-2 border-white/80 shadow-md" />
          </div>
        </div>

        {/* Tone Arm Simulation */}
        <div
          className={`absolute -top-6 right-2 sm:right-6 w-20 sm:w-28 h-44 pointer-events-none transition-transform duration-700 ease-in-out origin-top-right ${
            isPlaying ? 'rotate-12' : '-rotate-12'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-gray-500 border-2 border-gray-300 ml-auto" />
          <div className="w-1.5 h-32 bg-gradient-to-b from-gray-400 to-gray-600 ml-auto mr-1.5 rounded-full" />
          <div className="w-4 h-6 bg-[var(--accent-emerald)] rounded-sm ml-auto mr-0.5 shadow-lg" />
        </div>
      </div>

      {/* Track Metadata Card */}
      <div className="mt-7 text-center max-w-md z-10 px-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--accent-text)] mb-2">
          <Disc3 size={12} className={isPlaying ? 'animate-spin' : ''} />
          <span>{genre}</span>
          <span className="text-[var(--text-dim)]">&middot;</span>
          <span className="truncate max-w-[160px]">{album}</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight truncate">{title}</h2>
        <p className="text-sm font-medium text-[var(--text-secondary)] mt-1 truncate">{artist}</p>
      </div>

      {/* Bottom Live Audio Indicator */}
      <div className="mt-4 flex items-center gap-2 text-xs text-[var(--text-dim)]">
        <Radio size={14} className="text-[var(--accent-text)] animate-pulse" />
        <span>320 kbps Master Audio</span>
      </div>
    </div>
  );
};

