import { useEffect, useState } from 'react';
import {
  FEATURED_DAILY_PLAYLISTS,
  FEATURED_RELEASE_ALBUMS,
  fetchPopularCharts,
  getLocalDayKey,
  type PopularChartsResult
} from '../services/musicService';

const EMPTY_CHARTS: PopularChartsResult = {
  global: [],
  indonesia: [],
  albums: FEATURED_RELEASE_ALBUMS,
  playlists: FEATURED_DAILY_PLAYLISTS,
  dayKey: getLocalDayKey(),
  source: 'fallback'
};

let cachedChartsPromise: Promise<PopularChartsResult> | null = null;
let cachedChartsData: PopularChartsResult | null = null;
let cachedDayKey: string | null = null;

function msUntilNextLocalMidnight(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5, 0);
  return Math.max(5_000, next.getTime() - now.getTime());
}

/**
 * Loads and caches Global & Indonesia popular charts, Top Daily Albums, and
 * Top Daily Playlists across views, rolling over automatically at local 00:00
 * with zero Vercel compute.
 */
export function usePopularCharts() {
  const todayKey = getLocalDayKey();
  const hasFreshCache = cachedChartsData !== null && cachedDayKey === todayKey;

  const [popularCharts, setPopularCharts] = useState<PopularChartsResult>(() =>
    hasFreshCache && cachedChartsData ? cachedChartsData : EMPTY_CHARTS
  );
  const [isLoadingCharts, setIsLoadingCharts] = useState(!hasFreshCache);

  useEffect(() => {
    let active = true;
    let midnightTimer: number | null = null;

    const loadCharts = (forceRefresh = false) => {
      const currentDayKey = getLocalDayKey();
      if (!forceRefresh && cachedChartsData && cachedDayKey === currentDayKey) {
        if (active) {
          setPopularCharts(cachedChartsData);
          setIsLoadingCharts(false);
        }
        return;
      }

      if (cachedDayKey !== currentDayKey || forceRefresh) {
        cachedChartsData = null;
        cachedChartsPromise = null;
        cachedDayKey = currentDayKey;
        if (active) setIsLoadingCharts(true);
      }

      const requestPromise =
        cachedChartsPromise ?? (cachedChartsPromise = fetchPopularCharts(forceRefresh));

      requestPromise
        .then((res) => {
          cachedChartsData = res;
          cachedDayKey = res.dayKey || currentDayKey;
          if (active) setPopularCharts(res);
        })
        .finally(() => {
          if (active) setIsLoadingCharts(false);
        });
    };

    const scheduleMidnightRollover = () => {
      if (midnightTimer !== null) window.clearTimeout(midnightTimer);
      midnightTimer = window.setTimeout(() => {
        loadCharts(true);
        scheduleMidnightRollover();
      }, msUntilNextLocalMidnight());
    };

    const onVisible = () => {
      if (document.visibilityState !== 'hidden' && cachedDayKey !== getLocalDayKey()) {
        loadCharts(true);
        scheduleMidnightRollover();
      }
    };

    loadCharts(false);
    scheduleMidnightRollover();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      if (midnightTimer !== null) window.clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return { popularCharts, isLoadingCharts };
}
