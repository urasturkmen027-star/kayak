import { useCallback, useEffect, useState } from 'react';
import type { Resort } from '../types';
import { getResortWeather, type ResortWeather } from '../lib/weather';
import { processWeather } from '../services/weatherAlerts';
import { useApp } from '../state/AppContext';

export function useResortWeather(resort: Resort) {
  const { settings } = useApp();
  const [data, setData] = useState<ResortWeather | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      const w = await getResortWeather(resort, { force });
      setData(w);
      setLoading(false);
      processWeather(resort, w, { favorite: resort.id === settings.favoriteResortId, notifications: settings.notifications });
    },
    [resort, settings.favoriteResortId, settings.notifications],
  );

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  return { data, loading, refresh: () => load(true) };
}
