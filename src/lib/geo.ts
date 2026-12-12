import type { GeoPoint, Resort } from '../types';

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversine(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function pointDistance(a: GeoPoint, b: GeoPoint): number {
  return haversine(a.lat, a.lon, b.lat, b.lon);
}

/** Coğrafi koordinatı resort harita koordinatına (0..1000) çevirir. */
export function geoToMap(resort: Resort, lat: number, lon: number): { x: number; y: number } {
  const { north, south, west, east } = resort.bbox;
  return {
    x: ((lon - west) / (east - west)) * 1000,
    y: ((north - lat) / (north - south)) * 1000,
  };
}

export function mapToGeo(resort: Resort, x: number, y: number): { lat: number; lon: number } {
  const { north, south, west, east } = resort.bbox;
  return {
    lat: north - (y / 1000) * (north - south),
    lon: west + (x / 1000) * (east - west),
  };
}

export function isInsideResort(resort: Resort, lat: number, lon: number, marginKm = 3): boolean {
  return haversine(resort.lat, resort.lon, lat, lon) < marginKm * 1000 + 2000;
}

/** Nokta – doğru parçası uzaklığı (harita koordinatlarında) */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function windDirectionLabel(deg: number): string {
  const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
