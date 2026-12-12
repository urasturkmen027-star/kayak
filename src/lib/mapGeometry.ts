import type { Lift, MapNode, Piste, Resort } from '../types';
import { distToSegment, mapToGeo } from './geo';

export type Pt = [number, number];

export function nodeById(resort: Resort, id: string): MapNode {
  const n = resort.map.nodes.find((x) => x.id === id);
  if (!n) throw new Error(`Düğüm bulunamadı: ${id}`);
  return n;
}

/** Pistin eğrisi için kontrol noktası */
function controlPoint(a: MapNode, b: MapNode, bend: number): Pt {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  // dik vektör
  return [mx - dy * bend, my + dx * bend];
}

export function pistePoints(resort: Resort, p: Piste, steps = 16): Pt[] {
  const a = nodeById(resort, p.from);
  const b = nodeById(resort, p.to);
  const c = controlPoint(a, b, p.bend ?? 0);
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c[0] + t ** 2 * b.x;
    const y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c[1] + t ** 2 * b.y;
    pts.push([x, y]);
  }
  return pts;
}

export function pistePath(resort: Resort, p: Piste): string {
  const a = nodeById(resort, p.from);
  const b = nodeById(resort, p.to);
  const c = controlPoint(a, b, p.bend ?? 0);
  return `M ${a.x} ${a.y} Q ${c[0]} ${c[1]} ${b.x} ${b.y}`;
}

export function pisteMidpoint(resort: Resort, p: Piste): Pt {
  const pts = pistePoints(resort, p, 2);
  return pts[1];
}

export function liftPoints(resort: Resort, l: Lift): Pt[] {
  const a = nodeById(resort, l.from);
  const b = nodeById(resort, l.to);
  return [
    [a.x, a.y],
    [b.x, b.y],
  ];
}

export function distanceToPolyline(x: number, y: number, pts: Pt[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    best = Math.min(best, distToSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  }
  return best;
}

/** En yakın düğüm (harita koordinatı) */
export function nearestNode(resort: Resort, x: number, y: number): MapNode {
  let best = resort.map.nodes[0];
  let bd = Infinity;
  for (const n of resort.map.nodes) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}

/** Mapbox vb. için GeoJSON üretimi (gerçek harita katmanı) */
export function resortToGeoJSON(resort: Resort, openPiste: (p: Piste) => boolean, openLift: (l: Lift) => boolean) {
  const toLngLat = ([x, y]: Pt) => {
    const g = mapToGeo(resort, x, y);
    return [g.lon, g.lat];
  };
  return {
    type: 'FeatureCollection' as const,
    features: [
      ...resort.map.pistes.map((p) => ({
        type: 'Feature' as const,
        id: p.id,
        properties: { kind: 'piste', id: p.id, name: p.name, difficulty: p.difficulty, open: openPiste(p) },
        geometry: { type: 'LineString' as const, coordinates: pistePoints(resort, p).map(toLngLat) },
      })),
      ...resort.map.lifts.map((l) => ({
        type: 'Feature' as const,
        id: l.id,
        properties: { kind: 'lift', id: l.id, name: l.name, liftType: l.type, open: openLift(l) },
        geometry: { type: 'LineString' as const, coordinates: liftPoints(resort, l).map(toLngLat) },
      })),
      ...resort.map.pois.map((poi) => ({
        type: 'Feature' as const,
        id: poi.id,
        properties: { kind: 'poi', id: poi.id, name: poi.name, poiType: poi.type },
        geometry: { type: 'Point' as const, coordinates: toLngLat([poi.x, poi.y]) },
      })),
      ...resort.map.nodes.map((n) => ({
        type: 'Feature' as const,
        id: n.id,
        properties: { kind: 'node', id: n.id, name: n.name, nodeKind: n.kind, alt: n.alt },
        geometry: { type: 'Point' as const, coordinates: toLngLat([n.x, n.y]) },
      })),
    ],
  };
}
