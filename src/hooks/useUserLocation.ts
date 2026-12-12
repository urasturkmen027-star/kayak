import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { Resort } from '../types';
import { geoToMap, isInsideResort, mapToGeo } from '../lib/geo';
import { nodeById } from '../lib/mapGeometry';

export interface UserPos {
  x: number;
  y: number;
  lat: number;
  lon: number;
  alt: number | null;
  simulated: boolean;
  accuracy?: number | null;
}

/**
 * Haritadaki mavi nokta. Merkezin dışındaysan (ör. evde test ederken) etek istasyonunda
 * simüle edilmiş konum gösterilir. Pil için "Balanced" doğruluk ve 15 m mesafe filtresi.
 */
export function useUserLocation(resort: Resort, enabled = true, batterySaver = false): { pos: UserPos | null; permission: boolean | null } {
  const [pos, setPos] = useState<UserPos | null>(null);
  const [permission, setPermission] = useState<boolean | null>(null);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    const simulate = () => {
      const base = nodeById(resort, 'base');
      const g = mapToGeo(resort, base.x, base.y - 30);
      setPos({ x: base.x, y: base.y - 30, lat: g.lat, lon: g.lon, alt: base.alt, simulated: true });
    };
    simulate();
    if (!enabled) return;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        setPermission(status === 'granted');
        if (status !== 'granted') return;
        sub = await Location.watchPositionAsync(
          {
            accuracy: batterySaver ? Location.Accuracy.Low : Location.Accuracy.Balanced,
            distanceInterval: batterySaver ? 50 : 15,
            timeInterval: batterySaver ? 30000 : 5000,
          },
          (loc) => {
            const { latitude, longitude, altitude, accuracy } = loc.coords;
            if (!isInsideResort(resort, latitude, longitude)) return simulate();
            const m = geoToMap(resort, latitude, longitude);
            setPos({ ...m, lat: latitude, lon: longitude, alt: altitude, simulated: false, accuracy });
          },
        );
      } catch {
        setPermission(false);
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [resort, enabled, batterySaver]);

  return { pos, permission };
}
