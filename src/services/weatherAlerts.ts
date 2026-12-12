import type { Resort } from '../types';
import { snowDepthOf, weatherIcon, weatherText, type ResortWeather } from '../lib/weather';
import { notifyOnce } from './notifications';
import { updateWeatherWidget } from './widget';
import { formatClock } from '../lib/hours';

export const FRESH_SNOW_THRESHOLD_CM = 10;

/** Hava verisi geldiğinde: uyarı bildirimleri, sabah taze kar bildirimi, widget güncellemesi */
export async function processWeather(resort: Resort, w: ResortWeather, opts: { favorite: boolean; notifications: boolean }) {
  if (opts.favorite) {
    const today = w.summit.daily[0];
    updateWeatherWidget({
      resort: resort.name,
      temp: w.summit.current.temp,
      icon: weatherIcon(w.summit.current.code, w.summit.current.isDay),
      condition: weatherText(w.summit.current.code),
      snowCm: Math.round(w.overnightSnowCm),
      depthCm: snowDepthOf(resort, w),
      score: today?.score ?? 0,
      wind: w.summit.current.wind,
      updated: formatClock(w.fetchedAt),
    });
  }
  if (!opts.notifications || w.sample) return;
  const hour = new Date().getHours();
  if (opts.favorite && hour >= 5 && hour < 11 && w.overnightSnowCm > FRESH_SNOW_THRESHOLD_CM) {
    await notifyOnce(`fresh:${resort.id}`, `❄️ ${resort.name}: gece ${Math.round(w.overnightSnowCm)} cm taze kar!`, 'Toz kar seni bekliyor. İlk liftler ' + resort.liftOpen + "'da açılıyor.");
  }
  if (opts.favorite) {
    for (const warn of w.warnings) {
      if (warn.kind === 'uv') continue; // UV hatırlatması uygulama içinde gösterilir
      await notifyOnce(`warn:${resort.id}:${warn.kind}`, `⚠️ ${resort.name}: ${warn.title}`, warn.text);
    }
    const uv = w.warnings.find((x) => x.kind === 'uv');
    if (uv && hour >= 8 && hour < 13) await notifyOnce(`uv:${resort.id}`, '😎 UV yüksek', 'Güneş gözlüğü ve krem kullanmayı unutma.');
  }
}
