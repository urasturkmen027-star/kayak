import { useEffect, useState } from 'react';

/** Her dakika güncellenen "şimdi" – açık/kapalı durumlarının canlı kalması için */
export function useNow(intervalMs = 60000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
