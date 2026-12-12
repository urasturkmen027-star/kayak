import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Resort } from '../types';
import { getResortWeather, type ResortWeather } from '../lib/weather';
import { processWeather } from '../services/weatherAlerts';
import { useApp } from '../state/AppContext';

/** Ekran açıkken hava verisi bu sıklıkla yenilenir (Open-Meteo 15 dk'da bir güncellenir). */
export const WEATHER_REFRESH_MS = 10 * 60 * 1000;

export function useResortWeather(resort: Resort) {
  const { settings } = useApp();
  const [data, setData] = useState<ResortWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);

  const load = useCallback(
    async (force = false) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      try {
        const w = await getResortWeather(resort, { force });
        setData(w);
        processWeather(resort, w, { favorite: resort.id === settings.favoriteResortId, notifications: settings.notifications });
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [resort, settings.favoriteResortId, settings.notifications],
  );

  useEffect(() => {
    setData(null);
    load();
    // Gerçek veri canlı kalsın: düzenli yenile, uygulamaya dönünce de yenile
    const t = setInterval(() => load(true), WEATHER_REFRESH_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') load();
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [load]);

  return { data, loading, refresh: () => load(true) };
}
