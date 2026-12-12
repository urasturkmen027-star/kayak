// GPS kaydı: expo-location arka plan görevi (Android'de ön plan servisi bildirimiyle) ile
// uygulama kapalı/kilitliyken de konum toplanır. Noktalar parça parça depolanır (pil dostu).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { GeoPoint } from '../types';
import { loadJSON, saveJSON } from './storage';

export const LOCATION_TASK = 'karrota-ski-tracking';
const ACTIVE_KEY = 'track:active';
const CHUNK_PREFIX = 'track:c:';

export interface ActiveTracking {
  startedAt: number;
  resortId: string;
  mode: 'background' | 'foreground' | 'demo';
}

/** Arka plan görevinden çağrılır */
export async function appendLocations(locs: Location.LocationObject[]): Promise<void> {
  if (!locs.length) return;
  const pts: GeoPoint[] = locs
    .filter((l) => (l.coords.accuracy ?? 0) < 50) // kötü fix'leri at
    .map((l) => ({ lat: l.coords.latitude, lon: l.coords.longitude, alt: l.coords.altitude ?? 0, t: l.timestamp, speed: l.coords.speed, acc: l.coords.accuracy }));
  if (!pts.length) return;
  await AsyncStorage.setItem(CHUNK_PREFIX + pts[0].t + '-' + Math.random().toString(36).slice(2, 6), JSON.stringify(pts));
}

export async function readPoints(): Promise<GeoPoint[]> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(CHUNK_PREFIX)).sort();
  if (!keys.length) return [];
  const pairs = await AsyncStorage.multiGet(keys);
  const pts = pairs.flatMap(([, v]) => (v ? (JSON.parse(v) as GeoPoint[]) : []));
  return pts.sort((a, b) => a.t - b.t);
}

async function clearPoints(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(CHUNK_PREFIX));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}

export async function getActive(): Promise<ActiveTracking | null> {
  return loadJSON<ActiveTracking | null>(ACTIVE_KEY, null);
}

let fgSub: Location.LocationSubscription | null = null;

export async function startTracking(resortId: string, opts: { batterySaver: boolean; demoPoints?: GeoPoint[] }): Promise<ActiveTracking> {
  await clearPoints();
  if (opts.demoPoints) {
    const active: ActiveTracking = { startedAt: opts.demoPoints[0].t, resortId, mode: 'demo' };
    await AsyncStorage.setItem(CHUNK_PREFIX + '0', JSON.stringify(opts.demoPoints));
    await saveJSON(ACTIVE_KEY, active);
    return active;
  }
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') throw new Error('Konum izni verilmedi. Ayarlardan KarRota için konum iznini aç.');

  const accuracy = opts.batterySaver ? Location.Accuracy.Balanced : Location.Accuracy.High;
  const distanceInterval = opts.batterySaver ? 25 : 10;
  let mode: ActiveTracking['mode'] = 'foreground';

  if (Platform.OS !== 'web') {
    const bg = await Location.requestBackgroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
    if (bg.status === 'granted') {
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        accuracy,
        distanceInterval,
        timeInterval: opts.batterySaver ? 10000 : 4000,
        deferredUpdatesInterval: opts.batterySaver ? 60000 : 15000, // pil: konumları toplu teslim et
        deferredUpdatesDistance: opts.batterySaver ? 200 : 50,
        activityType: Location.LocationActivityType.Fitness,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'KarRota kaydediyor ⛷️',
          notificationBody: 'Kayak günün kaydediliyor. Bitirmek için uygulamayı aç.',
          notificationColor: '#0B63B6',
          killServiceOnDestroy: false,
        },
      });
      mode = 'background';
    }
  }
  if (mode === 'foreground') {
    fgSub = await Location.watchPositionAsync({ accuracy, distanceInterval }, (loc) => {
      appendLocations([loc]);
    });
  }
  const active: ActiveTracking = { startedAt: Date.now(), resortId, mode };
  await saveJSON(ACTIVE_KEY, active);
  return active;
}

export async function stopTracking(): Promise<{ active: ActiveTracking | null; points: GeoPoint[] }> {
  const active = await getActive();
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  } catch {}
  fgSub?.remove();
  fgSub = null;
  const points = await readPoints();
  await clearPoints();
  await AsyncStorage.removeItem(ACTIVE_KEY);
  return { active, points };
}
