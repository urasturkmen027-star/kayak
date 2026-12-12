import type { Level, SkiDay } from '../types';
import { BADGES, LESSONS, type Badge } from '../data/lessons';
import { startOfSeason, totals } from './dayTotals';

export function levelLessons(level: Level) {
  return LESSONS.filter((l) => l.level === level);
}

export function levelComplete(level: Level, completed: string[]): boolean {
  return levelLessons(level).every((l) => completed.includes(l.id));
}

/** Derslerden ve takip istatistiklerinden kazanılan rozetler */
export function earnedBadgeIds(completed: string[], days: SkiDay[], now = new Date()): Set<string> {
  const out = new Set<string>();
  for (const l of LESSONS) if (l.badge && completed.includes(l.id)) out.add(l.badge);
  if (levelComplete('baslangic', completed)) out.add('baslangic-mezunu');
  if (levelComplete('orta', completed)) out.add('orta-mezunu');
  if (levelComplete('ileri', completed)) out.add('ileri-mezunu');

  if (days.length) out.add('ilk-gun');
  const blueRuns = days.reduce((a, d) => a + d.segments.filter((s) => s.kind === 'run' && s.difficulty === 'blue').length, 0);
  if (blueRuns >= 5) out.add('mavi-pist-fatihi');
  if (days.some((d) => d.runs >= 10)) out.add('on-inis');
  if (days.some((d) => d.verticalDropM >= 1000)) out.add('bin-metre');
  if (days.some((d) => d.maxSpeedKmh >= 60)) out.add('hiz-tutkunu');
  const season = totals(days.filter((d) => d.startedAt >= startOfSeason(now)));
  if (season.distanceKm >= 100) out.add('100-km');
  return out;
}

export function badgeById(id: string): Badge | undefined {
  return BADGES.find((b) => b.id === id);
}

/** Rozet ilerlemesi (takip rozetleri için yüzde) */
export function badgeProgress(id: string, days: SkiDay[], now = new Date()): number | null {
  const season = totals(days.filter((d) => d.startedAt >= startOfSeason(now)));
  switch (id) {
    case '100-km':
      return Math.min(1, season.distanceKm / 100);
    case 'mavi-pist-fatihi':
      return Math.min(1, days.reduce((a, d) => a + d.segments.filter((s) => s.kind === 'run' && s.difficulty === 'blue').length, 0) / 5);
    case 'on-inis':
      return Math.min(1, Math.max(0, ...days.map((d) => d.runs)) / 10);
    case 'bin-metre':
      return Math.min(1, Math.max(0, ...days.map((d) => d.verticalDropM)) / 1000);
    case 'hiz-tutkunu':
      return Math.min(1, Math.max(0, ...days.map((d) => d.maxSpeedKmh)) / 60);
    default:
      return null;
  }
}
