import { useEffect, useState } from 'react';
import type { Resort } from '../types';
import { refreshLiveStatus, STATUS_API_URL } from '../services/dataSource';

/** Canlı durum API'si tanımlıysa 5 dakikada bir günceller; dönen sayaç yeniden çizim tetikler. */
export function useLiveStatus(resort: Resort): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!STATUS_API_URL) return;
    let alive = true;
    const run = () => refreshLiveStatus(resort).then((ok) => ok && alive && setVersion((v) => v + 1));
    run();
    const t = setInterval(run, 5 * 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [resort]);
  return version;
}
