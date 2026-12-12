// Mapbox yalnızca yerel modülü içeren geliştirme/üretim derlemesinde (expo run / EAS) yüklenir.
// Expo Go'da yerel modül bulunmadığından null döner ve SVG harita kullanılır.
import { NativeModules } from 'react-native';
import { MAPBOX_TOKEN } from '../services/config';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cached: any | null | undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getMapbox(): any | null {
  if (cached !== undefined) return cached;
  cached = null;
  if (!MAPBOX_TOKEN || NativeModules.RNMBXModule == null) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@rnmapbox/maps');
    const Mapbox = mod.default ?? mod;
    Mapbox.setAccessToken(MAPBOX_TOKEN);
    cached = Mapbox;
  } catch {
    cached = null;
  }
  return cached;
}
