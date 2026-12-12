// Seviye ve zorluk sınırına göre pist + lift kombinasyonuyla rota önerisi (Dijkstra).
import type { Difficulty, Level, Lift, Piste, Poi, Resort, RouteStep } from '../types';
import { liftIsOpen, pisteIsOpen, poiOpen } from './hours';
import { FOOD_TYPES } from '../theme/colors';

export const DIFFICULTY_ORDER: Difficulty[] = ['green', 'blue', 'red', 'black'];

/** Kullanıcı seviyesine göre izin verilen en zor pist */
export const LEVEL_MAX: Record<Level, Difficulty> = {
  baslangic: 'blue', // başlangıç: yeşil + mavi; siyah asla
  orta: 'red',
  ileri: 'black',
};

export const LEVEL_LABEL: Record<Level, string> = {
  baslangic: 'Başlangıç',
  orta: 'Orta',
  ileri: 'İleri',
};

export function allowedDifficulties(level: Level, userMax?: Difficulty): Difficulty[] {
  const lvl = DIFFICULTY_ORDER.indexOf(LEVEL_MAX[level]);
  const usr = userMax ? DIFFICULTY_ORDER.indexOf(userMax) : 3;
  const max = Math.min(lvl, usr);
  return DIFFICULTY_ORDER.slice(0, max + 1);
}

export interface RouteOptions {
  level: Level;
  maxDifficulty?: Difficulty;
  now?: Date;
  /** Kapalı olanları yine de dahil et (sadece test/önizleme) */
  includeClosed?: boolean;
}

export interface RouteResult {
  steps: RouteStep[];
  durationMin: number;
  distanceM: number;
  runs: number;
  lifts: Lift[];
  pistes: Piste[];
  foodOnRoute: Poi[];
  nodePath: string[];
}

// Ortalama hızlar (dk hesabı)
const SKI_SPEED_MPS: Record<Difficulty, number> = { green: 4, blue: 5.5, red: 7, black: 7.5 };
const LEVEL_SPEED: Record<Level, number> = { baslangic: 0.6, orta: 1, ileri: 1.25 };

interface Edge {
  to: string;
  step: RouteStep;
  minutes: number;
  meters: number;
}

function buildGraph(resort: Resort, opts: RouteOptions): Map<string, Edge[]> {
  const now = opts.now ?? new Date();
  const allowed = new Set(allowedDifficulties(opts.level, opts.maxDifficulty));
  const g = new Map<string, Edge[]>();
  const add = (from: string, e: Edge) => {
    if (!g.has(from)) g.set(from, []);
    g.get(from)!.push(e);
  };
  for (const p of resort.map.pistes) {
    if (!allowed.has(p.difficulty)) continue;
    if (!opts.includeClosed && !pisteIsOpen(p, resort, now)) continue;
    const minutes = p.lengthM / (SKI_SPEED_MPS[p.difficulty] * LEVEL_SPEED[opts.level]) / 60;
    add(p.from, { to: p.to, step: { kind: 'piste', id: p.id }, minutes, meters: p.lengthM });
  }
  for (const l of resort.map.lifts) {
    if (!opts.includeClosed && !liftIsOpen(l, resort, now)) continue;
    const minutes = l.rideMin + (l.queueMin ?? 0);
    add(l.from, { to: l.to, step: { kind: 'lift', id: l.id }, minutes, meters: l.lengthM });
    if (l.downhillRide) add(l.to, { to: l.from, step: { kind: 'liftDown', id: l.id }, minutes: minutes + 1, meters: l.lengthM });
  }
  return g;
}

export function findRoute(resort: Resort, fromNode: string, toNode: string, opts: RouteOptions): RouteResult | null {
  const g = buildGraph(resort, opts);
  const dist = new Map<string, number>([[fromNode, 0]]);
  const prev = new Map<string, { node: string; edge: Edge }>();
  const visited = new Set<string>();
  // Küçük graf: basit O(n²) Dijkstra yeterli
  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const [k, v] of dist) if (!visited.has(k) && v < best) { best = v; u = k; }
    if (u === null) break;
    if (u === toNode) break;
    visited.add(u);
    for (const e of g.get(u) ?? []) {
      const nd = best + e.minutes;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, { node: u, edge: e });
      }
    }
  }
  if (fromNode !== toNode && !prev.has(toNode)) return null;
  const edges: Edge[] = [];
  const nodePath = [toNode];
  let cur = toNode;
  while (cur !== fromNode) {
    const p = prev.get(cur)!;
    edges.unshift(p.edge);
    nodePath.unshift(p.node);
    cur = p.node;
  }
  return summarizeSteps(resort, edges.map((e) => e.step), opts.level, nodePath);
}

export function summarizeSteps(resort: Resort, steps: RouteStep[], level: Level, nodePath?: string[], now = new Date()): RouteResult {
  let durationMin = 0;
  let distanceM = 0;
  const lifts: Lift[] = [];
  const pistes: Piste[] = [];
  const nodes = new Set<string>(nodePath ?? []);
  for (const s of steps) {
    if (s.kind === 'piste') {
      const p = resort.map.pistes.find((x) => x.id === s.id)!;
      pistes.push(p);
      durationMin += p.lengthM / (SKI_SPEED_MPS[p.difficulty] * LEVEL_SPEED[level]) / 60;
      distanceM += p.lengthM;
      nodes.add(p.from).add(p.to);
    } else {
      const l = resort.map.lifts.find((x) => x.id === s.id)!;
      lifts.push(l);
      durationMin += l.rideMin + (l.queueMin ?? 0);
      distanceM += l.lengthM;
      nodes.add(l.from).add(l.to);
    }
  }
  const foodOnRoute = resort.map.pois.filter(
    (p) => FOOD_TYPES.includes(p.type) && nodes.has(p.nodeId) && poiOpen(p, now).state !== 'closed',
  );
  return {
    steps,
    durationMin: Math.round(durationMin),
    distanceM: Math.round(distanceM),
    runs: pistes.length,
    lifts,
    pistes,
    foodOnRoute,
    nodePath: nodePath ?? [],
  };
}

/** Kendi rotanı oluştur: seçilen pist/liftin bir sonrakine bağlanıp bağlanmadığı */
export function stepEnd(resort: Resort, s: RouteStep): string {
  if (s.kind === 'piste') return resort.map.pistes.find((p) => p.id === s.id)!.to;
  const l = resort.map.lifts.find((x) => x.id === s.id)!;
  return s.kind === 'lift' ? l.to : l.from;
}

export function stepStart(resort: Resort, s: RouteStep): string {
  if (s.kind === 'piste') return resort.map.pistes.find((p) => p.id === s.id)!.from;
  const l = resort.map.lifts.find((x) => x.id === s.id)!;
  return s.kind === 'lift' ? l.from : l.to;
}

/** Seçili adımlardan sonra eklenebilecek adımlar */
export function nextStepOptions(resort: Resort, steps: RouteStep[]): RouteStep[] {
  if (steps.length === 0) {
    return [
      ...resort.map.pistes.map((p) => ({ kind: 'piste' as const, id: p.id })),
      ...resort.map.lifts.map((l) => ({ kind: 'lift' as const, id: l.id })),
    ];
  }
  const end = stepEnd(resort, steps[steps.length - 1]);
  const opts: RouteStep[] = [];
  for (const p of resort.map.pistes) if (p.from === end) opts.push({ kind: 'piste', id: p.id });
  for (const l of resort.map.lifts) {
    if (l.from === end) opts.push({ kind: 'lift', id: l.id });
    if (l.downhillRide && l.to === end) opts.push({ kind: 'liftDown', id: l.id });
  }
  return opts;
}

/** Kullanıcının seviyesine göre rota adımı uyarısı */
export function stepWarnings(resort: Resort, steps: RouteStep[], level: Level, now = new Date()): string[] {
  const allowed = new Set(allowedDifficulties(level));
  const w: string[] = [];
  for (const s of steps) {
    if (s.kind === 'piste') {
      const p = resort.map.pistes.find((x) => x.id === s.id)!;
      if (!allowed.has(p.difficulty)) w.push(`${p.name} seviyene göre zor olabilir.`);
      if (!pisteIsOpen(p, resort, now)) w.push(`${p.name} şu an kapalı.`);
    } else {
      const l = resort.map.lifts.find((x) => x.id === s.id)!;
      if (!liftIsOpen(l, resort, now)) w.push(`${l.name} şu an kapalı.`);
    }
  }
  return w;
}

export function stepLabel(resort: Resort, s: RouteStep): string {
  if (s.kind === 'piste') return resort.map.pistes.find((p) => p.id === s.id)?.name ?? s.id;
  const l = resort.map.lifts.find((x) => x.id === s.id);
  return (l?.name ?? s.id) + (s.kind === 'liftDown' ? ' (aşağı iniş)' : '');
}
