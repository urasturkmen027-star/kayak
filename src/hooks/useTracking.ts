import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { GeoPoint, SkiDay, TrackSegment } from '../types';
import { getResort } from '../data/resorts';
import { buildSkiDay, computeStats, matchSegments, segmentTrack, simulateTrack, type LiveStats } from '../lib/tracking';
import { getActive, readPoints, startTracking, stopTracking, type ActiveTracking } from '../services/tracker';

export function useTracking(batterySaver: boolean) {
  const [active, setActive] = useState<ActiveTracking | null>(null);
  const [points, setPoints] = useState<GeoPoint[]>([]);
  const [segments, setSegments] = useState<TrackSegment[]>([]);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    const a = await getActive();
    setActive(a);
    if (!a) return;
    const pts = await readPoints();
    const resort = getResort(a.resortId);
    const segs = matchSegments(resort, pts, segmentTrack(pts));
    setPoints(pts);
    setSegments(segs);
    const end = a.mode === 'demo' && pts.length ? pts[pts.length - 1].t : Date.now();
    setStats(computeStats(pts, segs, a.startedAt, end));
  }, []);

  useEffect(() => {
    refresh();
    // Ekran açıkken periyodik yenileme; pil tasarrufunda daha seyrek
    timer.current = setInterval(refresh, batterySaver ? 10000 : 3000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      if (timer.current) clearInterval(timer.current);
      sub.remove();
    };
  }, [refresh, batterySaver]);

  const start = useCallback(
    async (resortId: string, demo = false) => {
      const demoPoints = demo ? simulateTrack(getResort(resortId), 5) : undefined;
      const a = await startTracking(resortId, { batterySaver, demoPoints });
      setActive(a);
      await refresh();
    },
    [batterySaver, refresh],
  );

  const finish = useCallback(async (): Promise<SkiDay | null> => {
    const { active: a, points: pts } = await stopTracking();
    setActive(null);
    setPoints([]);
    setSegments([]);
    setStats(null);
    if (!a || pts.length < 3) return null;
    const end = a.mode === 'demo' ? pts[pts.length - 1].t : Date.now();
    return buildSkiDay(getResort(a.resortId), pts, a.startedAt, end);
  }, []);

  return { active, points, segments, stats, start, finish };
}
