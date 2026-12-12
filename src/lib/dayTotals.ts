import type { Resort, SkiDay } from '../types';
import { geoToMap } from './geo';
import type { MapTrack } from '../components/ResortMap';

export interface Totals {
  days: number;
  distanceKm: number;
  runs: number;
  verticalDropM: number;
  maxSpeedKmh: number;
  durationMin: number;
}

export function totals(days: SkiDay[]): Totals {
  return days.reduce<Totals>(
    (a, d) => ({
      days: a.days + 1,
      distanceKm: Math.round((a.distanceKm + d.distanceKm) * 10) / 10,
      runs: a.runs + d.runs,
      verticalDropM: a.verticalDropM + d.verticalDropM,
      maxSpeedKmh: Math.max(a.maxSpeedKmh, d.maxSpeedKmh),
      durationMin: a.durationMin + d.durationMin,
    }),
    { days: 0, distanceKm: 0, runs: 0, verticalDropM: 0, maxSpeedKmh: 0, durationMin: 0 },
  );
}

export function startOfWeek(now = new Date()): number {
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7; // Pazartesi başlangıç
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}

/** Kayak sezonu 1 Kasım'da başlar */
export function startOfSeason(now = new Date()): number {
  const y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
  return new Date(y, 10, 1).getTime();
}

export function seasonLabel(now = new Date()): string {
  const y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
  return `${y}–${String(y + 1).slice(2)} sezonu`;
}

export function dayTracks(resort: Resort, day: Pick<SkiDay, 'points' | 'segments'>): MapTrack[] {
  return day.segments.map((s) => ({
    kind: s.kind,
    points: day.points.slice(s.start, s.end + 1).map((p) => geoToMap(resort, p.lat, p.lon)),
  }));
}
