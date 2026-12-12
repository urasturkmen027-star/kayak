import type { Resort } from '../types';
import { liftIsOpen, pisteIsOpen, poiOpen } from './hours';
import { FOOD_TYPES } from '../theme/colors';

export function resortStatus(resort: Resort, now = new Date()) {
  const openPistes = resort.map.pistes.filter((p) => pisteIsOpen(p, resort, now));
  const openLifts = resort.map.lifts.filter((l) => liftIsOpen(l, resort, now));
  const food = resort.map.pois.filter((p) => FOOD_TYPES.includes(p.type));
  const openFood = food.filter((p) => poiOpen(p, now).state !== 'closed');
  const avgQueue = openLifts.length ? Math.round(openLifts.reduce((a, l) => a + l.queueMin, 0) / openLifts.length) : 0;
  const openKm = openPistes.reduce((a, p) => a + p.lengthM, 0) / 1000;
  return { openPistes, openLifts, openFood, food, avgQueue, openKm };
}
