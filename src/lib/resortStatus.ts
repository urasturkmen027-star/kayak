import type { Resort } from '../types';
import { liftIsOpen, pisteIsOpen, poiOpen } from './hours';
import { FOOD_TYPES } from '../theme/colors';
import { pisteGroups } from './mapGeometry';

export function resortStatus(resort: Resort, now = new Date()) {
  // Sayımlar bölünmüş parçalar yerine gerçek pist başına yapılır
  const allPistes = pisteGroups(resort.map.pistes);
  const openPistes = allPistes.filter((p) => pisteIsOpen(p, resort, now));
  const openLifts = resort.map.lifts.filter((l) => liftIsOpen(l, resort, now));
  const food = resort.map.pois.filter((p) => FOOD_TYPES.includes(p.type));
  const openFood = food.filter((p) => poiOpen(p, now).state !== 'closed');
  // Kuyruk yalnızca canlı veri/bildirimle bilinir; bilinmiyorsa null
  const known = openLifts.filter((l) => typeof l.queueMin === 'number');
  const avgQueue = known.length ? Math.round(known.reduce((a, l) => a + (l.queueMin ?? 0), 0) / known.length) : null;
  const openKm = openPistes.reduce((a, p) => a + p.lengthM, 0) / 1000;
  return { allPistes, openPistes, openLifts, openFood, food, avgQueue, openKm };
}
