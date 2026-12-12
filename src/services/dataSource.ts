// Gerçek veri bağlantı noktası.
// Şu an pist/lift/mekân verileri `data/resorts.ts` içindeki örnek veridir ve açık/kapalı
// durumu çalışma saatine göre otomatik hesaplanır. Bir işletmeci API'si veya Firestore
// koleksiyonu hazır olduğunda EXPO_PUBLIC_STATUS_API_URL tanımlayın; uygulama 5 dakikada
// bir `${URL}/${resortId}.json` adresinden aşağıdaki biçimde canlı durum çeker ve örnek
// verinin üzerine yazar. Ekranlar değişmez.
//
// {
//   "pistes": { "p1": { "closed": true, "reason": "Rüzgâr", "updatedAt": "2026-12-12T09:10:00Z" } },
//   "lifts":  { "l2": { "closed": false, "queueMin": 12, "updatedAt": "..." } },
//   "pois":   { "f1": { "crowd": "kalabalik", "hours": [{ "days": [0,1,2,3,4,5,6], "open": "09:30", "close": "16:00" }] } },
//   "snowDepthCm": 135
// }
import type { OpeningHours, Poi, Resort } from '../types';
import { RESORTS } from '../data/resorts';

export const STATUS_API_URL = process.env.EXPO_PUBLIC_STATUS_API_URL ?? '';

export interface LiveStatusPayload {
  pistes?: Record<string, { closed?: boolean; reason?: string; updatedAt?: string }>;
  lifts?: Record<string, { closed?: boolean; reason?: string; queueMin?: number; updatedAt?: string }>;
  pois?: Record<string, { crowd?: Poi['crowd']; hours?: OpeningHours[] }>;
  snowDepthCm?: number;
}

export function getResorts(): Resort[] {
  return RESORTS;
}

/** Canlı durumu örnek verinin üzerine uygular (yerinde günceller). */
export function applyLiveStatus(resort: Resort, s: LiveStatusPayload): void {
  for (const p of resort.map.pistes) {
    const u = s.pistes?.[p.id];
    if (u) Object.assign(p, { closedManually: u.closed ?? p.closedManually, closedReason: u.reason ?? p.closedReason, updatedAt: u.updatedAt ?? new Date().toISOString() });
  }
  for (const l of resort.map.lifts) {
    const u = s.lifts?.[l.id];
    if (u) Object.assign(l, { closedManually: u.closed ?? l.closedManually, closedReason: u.reason ?? l.closedReason, queueMin: u.queueMin ?? l.queueMin, updatedAt: u.updatedAt ?? new Date().toISOString() });
  }
  for (const poi of resort.map.pois) {
    const u = s.pois?.[poi.id];
    if (u) Object.assign(poi, { crowd: u.crowd ?? poi.crowd, hours: u.hours ?? poi.hours });
  }
  if (typeof s.snowDepthCm === 'number') resort.snowDepthCm = s.snowDepthCm;
}

export async function refreshLiveStatus(resort: Resort): Promise<boolean> {
  if (!STATUS_API_URL) return false;
  try {
    const res = await fetch(`${STATUS_API_URL.replace(/\/$/, '')}/${resort.id}.json`);
    if (!res.ok) return false;
    applyLiveStatus(resort, (await res.json()) as LiveStatusPayload);
    return true;
  } catch {
    return false;
  }
}
