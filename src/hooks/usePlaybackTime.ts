import { useEffect, useRef, useState } from 'react';
import { sharedAudioEngine } from '../services/audioEngine';

export interface UsePlaybackTimeOptions {
  cadence?: 'second' | 'lyrics';
  enabled?: boolean;
  lowCpuMode?: boolean;
}

/**
 * Subscribes only the calling leaf component to live playback position updates,
 * preventing full-app React re-renders every second.
 */
export function usePlaybackTime(options: UsePlaybackTimeOptions = {}): number {
  const { cadence = 'second', enabled = true, lowCpuMode = false } = options;
  const [time, setTime] = useState<number>(() => sharedAudioEngine.getCurrentTime());
  const lastSecRef = useRef<number>(Math.floor(sharedAudioEngine.getCurrentTime()));
  const lastCommitMsRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    const initial = sharedAudioEngine.getCurrentTime();
    lastSecRef.current = Math.floor(initial);
    lastCommitMsRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    setTime(cadence === 'second' ? Math.floor(initial) : initial);

    const unsubscribe = sharedAudioEngine.subscribeTimeUpdate((t) => {
      if (
        typeof document !== 'undefined' &&
        (document.hidden || document.documentElement.dataset.androidBg === 'true')
      ) {
        return;
      }

      if (cadence === 'second') {
        const sec = Math.floor(t);
        if (sec === lastSecRef.current) return;
        lastSecRef.current = sec;
        setTime(sec);
        return;
      }

      const now = performance.now();
      const isMobile =
        typeof document !== 'undefined' && document.documentElement.dataset.mobilePerf === 'true';
      const minGapMs = lowCpuMode || isMobile ? 480 : 220;
      if (now - lastCommitMsRef.current < minGapMs) return;
      lastCommitMsRef.current = now;
      lastSecRef.current = Math.floor(t);
      setTime(t);
    });
    return () => {
      unsubscribe();
    };
  }, [cadence, enabled, lowCpuMode]);

  return time;
}
