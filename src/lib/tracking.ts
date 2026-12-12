// GPS kaydını analiz eder: iniş (irtifa düşüyor) / lift (irtifa yükseliyor) algılama,
// pist eşleştirme ve gün istatistikleri.
import type { GeoPoint, Piste, Resort, SkiDay, TrackSegment } from '../types';
import { geoToMap, haversine, mapToGeo } from './geo';
import { baseName, distanceToPolyline, liftPoints, nodeById, pistePoints } from './mapGeometry';
import { findRoute } from './routing';

const MAX_REASONABLE_KMH = 140; // GPS sıçramalarını ele
const SEG_THRESHOLD_M = 25; // yön değişimi için gereken irtifa farkı
const MIN_SEGMENT_DROP_M = 30; // iniş/lift sayılması için minimum irtifa değişimi

export function smoothAltitudes(points: GeoPoint[], window = 5): number[] {
  const half = Math.floor(window / 2);
  return points.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let k = Math.max(0, i - half); k <= Math.min(points.length - 1, i + half); k++) {
      sum += points[k].alt;
      n++;
    }
    return sum / n;
  });
}

/** İki nokta arası hız (km/sa); cihaz hızı varsa onu kullanır */
export function speedKmh(a: GeoPoint, b: GeoPoint): number {
  if (b.speed != null && b.speed >= 0) return b.speed * 3.6;
  const dt = (b.t - a.t) / 1000;
  if (dt <= 0) return 0;
  return (haversine(a.lat, a.lon, b.lat, b.lon) / dt) * 3.6;
}

/** İrtifa eğilimine göre parçalara ayır */
export function segmentTrack(points: GeoPoint[]): TrackSegment[] {
  if (points.length < 3) return [];
  const alt = smoothAltitudes(points);
  const raw: { kind: 'run' | 'lift'; start: number; end: number }[] = [];
  let dir: 'up' | 'down' | null = null;
  let segStart = 0;
  let extremeIdx = 0; // mevcut yönde en uç nokta
  for (let i = 1; i < points.length; i++) {
    if (dir === null) {
      const d = alt[i] - alt[segStart];
      if (Math.abs(d) >= SEG_THRESHOLD_M / 2) {
        dir = d < 0 ? 'down' : 'up';
        extremeIdx = i;
      }
      continue;
    }
    const isMoreExtreme = dir === 'down' ? alt[i] <= alt[extremeIdx] : alt[i] >= alt[extremeIdx];
    if (isMoreExtreme) {
      extremeIdx = i;
      continue;
    }
    const reversal = Math.abs(alt[i] - alt[extremeIdx]);
    if (reversal >= SEG_THRESHOLD_M) {
      raw.push({ kind: dir === 'down' ? 'run' : 'lift', start: segStart, end: extremeIdx });
      segStart = extremeIdx;
      dir = dir === 'down' ? 'up' : 'down';
      extremeIdx = i;
    }
  }
  if (dir) raw.push({ kind: dir === 'down' ? 'run' : 'lift', start: segStart, end: points.length - 1 });

  return raw
    .map((s) => {
      let dist = 0;
      let maxSpd = 0;
      for (let i = s.start + 1; i <= s.end; i++) {
        dist += haversine(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
        const v = speedKmh(points[i - 1], points[i]);
        if (v < MAX_REASONABLE_KMH) maxSpd = Math.max(maxSpd, v);
      }
      return { kind: s.kind, start: s.start, end: s.end, altChange: Math.round(alt[s.end] - alt[s.start]), distanceM: Math.round(dist), maxSpeedKmh: Math.round(maxSpd * 10) / 10 };
    })
    .filter((s) => Math.abs(s.altChange) >= MIN_SEGMENT_DROP_M);
}

/** Bir inişi en uygun pistle eşleştir (harita koordinatında ortalama uzaklık) */
export function matchSegments(resort: Resort, points: GeoPoint[], segments: TrackSegment[]): TrackSegment[] {
  const pistePolys = resort.map.pistes.map((p) => ({ p, pts: pistePoints(resort, p) }));
  const liftPolys = resort.map.lifts.map((l) => ({ l, pts: liftPoints(resort, l) }));
  return segments.map((s) => {
    const sample: { x: number; y: number }[] = [];
    const step = Math.max(1, Math.floor((s.end - s.start) / 12));
    for (let i = s.start; i <= s.end; i += step) sample.push(geoToMap(resort, points[i].lat, points[i].lon));
    if (s.kind === 'run') {
      // Bir iniş birden çok pist parçasından geçebilir: her örnek noktası en yakın piste oy verir,
      // en çok oy alan pist (ve noktaların o piste yakın olması) eşleşme sayılır.
      const NEAR_M = 60;
      const votes = new Map<Piste, number>();
      for (const q of sample) {
        let bp: Piste | null = null;
        let bd = Infinity;
        for (const { p, pts } of pistePolys) {
          const d = distanceToPolyline(q.x, q.y, pts);
          if (d < bd) {
            bd = d;
            bp = p;
          }
        }
        if (bp && bd * resort.metersPerUnit < NEAR_M) votes.set(bp, (votes.get(bp) ?? 0) + 1);
      }
      // Aynı pistin parçalarını birlikte say, en uzun parçayı temsilci al
      const byName = new Map<string, { p: Piste; n: number }>();
      for (const [p, n] of votes) {
        const k = baseName(p.name);
        const cur = byName.get(k);
        if (!cur) byName.set(k, { p, n });
        else {
          cur.n += n;
          if (p.lengthM > cur.p.lengthM) cur.p = p;
        }
      }
      const best = [...byName.values()].sort((a, b) => b.n - a.n)[0];
      if (best && best.n >= sample.length * 0.3) return { ...s, pisteId: best.p.id, pisteName: baseName(best.p.name), difficulty: best.p.difficulty };
      return { ...s, pisteName: 'Pist dışı / bilinmeyen' };
    }
    let bestL: { id: string; name: string; score: number } | null = null;
    for (const { l, pts } of liftPolys) {
      const score = sample.reduce((a, q) => a + distanceToPolyline(q.x, q.y, pts), 0) / sample.length;
      if (!bestL || score < bestL.score) bestL = { id: l.id, name: l.name, score };
    }
    if (bestL && bestL.score * resort.metersPerUnit < 120) return { ...s, pisteId: bestL.id, pisteName: bestL.name };
    return { ...s, pisteName: 'Lift' };
  });
}

export interface LiveStats {
  currentSpeedKmh: number;
  distanceKm: number;
  maxSpeedKmh: number;
  runs: number;
  verticalDropM: number;
  durationMin: number;
  state: 'run' | 'lift' | 'idle';
}

export function computeStats(points: GeoPoint[], segments: TrackSegment[], startedAt: number, endAt = Date.now()): LiveStats {
  const runs = segments.filter((s) => s.kind === 'run');
  const distanceKm = runs.reduce((a, s) => a + s.distanceM, 0) / 1000;
  const maxSpeedKmh = runs.reduce((a, s) => Math.max(a, s.maxSpeedKmh), 0);
  const verticalDropM = runs.reduce((a, s) => a - s.altChange, 0);
  let currentSpeedKmh = 0;
  if (points.length >= 2) {
    const a = points[points.length - 2];
    const b = points[points.length - 1];
    currentSpeedKmh = endAt - b.t < 30000 ? Math.min(MAX_REASONABLE_KMH, speedKmh(a, b)) : 0;
  }
  const last = segments[segments.length - 1];
  const state: LiveStats['state'] = currentSpeedKmh < 2 ? 'idle' : last?.kind ?? 'idle';
  return {
    currentSpeedKmh: Math.round(currentSpeedKmh),
    distanceKm: Math.round(distanceKm * 100) / 100,
    maxSpeedKmh: Math.round(maxSpeedKmh),
    runs: runs.length,
    verticalDropM: Math.round(verticalDropM),
    durationMin: Math.round((endAt - startedAt) / 60000),
    state,
  };
}

export function buildSkiDay(resort: Resort, points: GeoPoint[], startedAt: number, endedAt: number): SkiDay {
  const segments = matchSegments(resort, points, segmentTrack(points));
  const st = computeStats(points, segments, startedAt, endedAt);
  const runSegs = segments.filter((s) => s.kind === 'run');
  const runTimeH = runSegs.reduce((a, s) => a + (points[s.end].t - points[s.start].t), 0) / 3600000;
  // Depolama için noktaları seyrelt (her 3 noktadan biri + segment uçları)
  const keep = new Set<number>();
  points.forEach((_, i) => i % 3 === 0 && keep.add(i));
  segments.forEach((s) => keep.add(s.start).add(s.end));
  keep.add(points.length - 1);
  const idxMap = new Map<number, number>();
  const thin: GeoPoint[] = [];
  [...keep].sort((a, b) => a - b).forEach((i) => {
    idxMap.set(i, thin.length);
    thin.push(points[i]);
  });
  return {
    id: 'd' + startedAt,
    resortId: resort.id,
    date: new Date(startedAt).toISOString(),
    startedAt,
    endedAt,
    points: thin,
    segments: segments.map((s) => ({ ...s, start: idxMap.get(s.start)!, end: idxMap.get(s.end)! })),
    distanceKm: st.distanceKm,
    maxSpeedKmh: st.maxSpeedKmh,
    avgSpeedKmh: runTimeH > 0 ? Math.round((st.distanceKm / runTimeH) * 10) / 10 : 0,
    runs: st.runs,
    verticalDropM: st.verticalDropM,
    durationMin: st.durationMin,
  };
}

/** Merkezde değilken denemek için: gerçek lift + pist hatlarından sahte GPS kaydı */
export function simulateTrack(resort: Resort, laps = 4, startAt = Date.now() - 3 * 3600000): GeoPoint[] {
  const plan: { kind: 'lift' | 'liftDown' | 'piste'; id: string }[] = [];
  const opts = { level: 'ileri' as const, includeClosed: true };
  // Etekten ulaşılabilen lift üstlerini, inişi en uzun olandan başlayarak sırayla dolaş
  const tops = [...new Set(resort.map.lifts.map((l) => l.to))]
    .map((top) => ({ top, up: findRoute(resort, 'base', top, opts), down: findRoute(resort, top, 'base', opts) }))
    .filter((x) => x.up && x.down && x.down.pistes.length > 0)
    .sort((a, b) => b.down!.distanceM - a.down!.distanceM);
  for (let i = 0; i < laps && tops.length; i++) {
    const t = tops[i % tops.length];
    for (const s of [...t.up!.steps, ...t.down!.steps]) plan.push({ kind: s.kind, id: s.id });
  }
  const pts: GeoPoint[] = [];
  let t = startAt;
  let seed = 1;
  const noise = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5);
  for (const step of plan) {
    let poly: [number, number][];
    let altA: number;
    let altB: number;
    let speedMs: number;
    if (step.kind !== 'piste') {
      const l = resort.map.lifts.find((x) => x.id === step.id)!;
      poly = liftPoints(resort, l);
      altA = nodeById(resort, l.from).alt;
      altB = nodeById(resort, l.to).alt;
      if (step.kind === 'liftDown') {
        poly = [...poly].reverse();
        [altA, altB] = [altB, altA];
      }
      speedMs = 4;
    } else {
      const p = resort.map.pistes.find((x) => x.id === step.id)!;
      poly = pistePoints(resort, p, 30);
      altA = nodeById(resort, p.from).alt;
      altB = nodeById(resort, p.to).alt;
      speedMs = 9 + Math.abs(noise()) * 8;
    }
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const k = Math.min(poly.length - 2, Math.floor(f * (poly.length - 1)));
      const lf = f * (poly.length - 1) - k;
      const x = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * lf + noise() * 2;
      const y = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * lf + noise() * 2;
      const g = mapToGeo(resort, x, y);
      const prev = pts[pts.length - 1];
      const d = prev ? haversine(prev.lat, prev.lon, g.lat, g.lon) : 0;
      t += Math.max(1000, (d / speedMs) * 1000);
      pts.push({ lat: g.lat, lon: g.lon, alt: altA + (altB - altA) * f + noise() * 3, t, speed: step.kind === 'piste' ? speedMs * (0.7 + Math.abs(noise())) : 4 });
    }
    t += step.kind === 'lift' ? 60000 : 120000; // kuyruk / mola
  }
  return pts;
}
