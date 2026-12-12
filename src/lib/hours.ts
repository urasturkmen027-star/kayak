// Çalışma saatine ve şu anki saate göre otomatik açık/kapalı hesabı.
import type { Lift, OpeningHours, Piste, Poi, Resort } from '../types';

export type OpenState = 'open' | 'closing_soon' | 'closed';

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function minutesOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

const CLOSING_SOON_MIN = 45;

export interface OpenInfo {
  state: OpenState;
  label: string;
  todayHours?: string;
  minutesLeft?: number;
  /** Saat bilgisi kaynakta yok */
  unknown?: boolean;
}

export function hoursToday(hours: OpeningHours[] | undefined, now = new Date()): OpeningHours | undefined {
  return hours?.find((h) => h.days.includes(now.getDay()));
}

export function openInfo(hours: OpeningHours[] | undefined, now = new Date()): OpenInfo {
  // Kaynakta (OpenStreetMap) saat yoksa açık varsayılır ama bu açıkça belirtilir
  if (!hours || hours.length === 0) return { state: 'open', label: 'Saat bilgisi yok', unknown: true };
  const h = hoursToday(hours, now);
  if (!h) return { state: 'closed', label: 'Bugün kapalı' };
  const cur = minutesOfDay(now);
  const o = toMinutes(h.open);
  const c = toMinutes(h.close);
  const todayHours = `${h.open} – ${h.close}`;
  if (cur < o) return { state: 'closed', label: `Kapalı · ${h.open}'da açılır`, todayHours };
  if (cur >= c) return { state: 'closed', label: 'Kapalı', todayHours };
  const left = c - cur;
  if (left <= CLOSING_SOON_MIN) return { state: 'closing_soon', label: `Yakında kapanıyor (${left} dk)`, todayHours, minutesLeft: left };
  return { state: 'open', label: 'Açık', todayHours, minutesLeft: left };
}

export function poiOpen(poi: Poi, now = new Date()): OpenInfo {
  return openInfo(poi.hours, now);
}

/** Liftler resort çalışma saatinde ve elle kapatılmamışsa açıktır. */
export function liftIsOpen(lift: Lift, resort: Resort, now = new Date()): boolean {
  if (lift.closedManually) return false;
  const cur = minutesOfDay(now);
  return cur >= toMinutes(resort.liftOpen) && cur < toMinutes(resort.liftClose);
}

/** Pist; çalışma saatindeyse, elle kapatılmamışsa ve kendisine ulaşılabiliyorsa açıktır. */
export function pisteIsOpen(piste: Piste, resort: Resort, now = new Date()): boolean {
  if (piste.closedManually) return false;
  const cur = minutesOfDay(now);
  // Pistler son liftten 30 dk sonra kapanır (son iniş için)
  return cur >= toMinutes(resort.liftOpen) && cur < toMinutes(resort.liftClose) + 30;
}

export function minutesUntilPistesClose(resort: Resort, now = new Date()): number {
  return toMinutes(resort.liftClose) - minutesOfDay(now);
}

export function formatDuration(min: number): string {
  if (min <= 0) return '0 dk';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} sa ${m} dk` : `${m} dk`;
}

export function formatClock(iso: string | number): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function timeAgo(ts: number | string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(ts).getTime());
  const m = Math.round(diff / 60000);
  if (m < 1) return 'az önce';
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} sa önce`;
  return `${Math.floor(h / 24)} gün önce`;
}
