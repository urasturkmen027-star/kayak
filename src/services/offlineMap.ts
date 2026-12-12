// Çevrimdışı harita: şematik SVG harita uygulamayla birlikte gelir (internet gerekmez).
// "İndir" ile ayrıca mekân fotoğrafları, hava önbelleği ve (geliştirme derlemesinde Mapbox
// varsa) merkez çevresindeki arazi karoları cihaza indirilir.
import { Image } from 'react-native';
import type { Resort } from '../types';
import { getResortWeather } from '../lib/weather';
import { getMapbox } from '../components/mapboxLoader';
import { MAPBOX_TOKEN } from './config';

export interface DownloadProgress {
  step: string;
  percent: number;
}

export async function downloadResortOffline(resort: Resort, onProgress?: (p: DownloadProgress) => void): Promise<{ mapbox: boolean }> {
  onProgress?.({ step: 'Pist ve mekân verisi', percent: 10 });
  const photos = resort.map.pois.flatMap((p) => p.photos ?? []);
  let done = 0;
  await Promise.all(
    photos.map(async (u) => {
      try {
        await Image.prefetch(u);
      } catch {}
      done++;
      onProgress?.({ step: 'Mekân fotoğrafları', percent: 10 + Math.round((done / Math.max(1, photos.length)) * 40) });
    }),
  );
  onProgress?.({ step: 'Hava durumu', percent: 55 });
  await getResortWeather(resort, { force: true }).catch(() => {});

  let mapbox = false;
  const MB = getMapbox();
  if (MB && MAPBOX_TOKEN) {
    onProgress?.({ step: 'Arazi haritası karoları', percent: 60 });
    try {
      const { bbox } = resort;
      await new Promise<void>((resolve, reject) => {
        MB.offlineManager.createPack(
          {
            name: `karrota-${resort.id}`,
            styleURL: MB.StyleURL.Outdoors,
            bounds: [
              [bbox.east, bbox.north],
              [bbox.west, bbox.south],
            ],
            minZoom: 11,
            maxZoom: 16,
          },
          (_pack: unknown, status: { percentage: number }) => {
            onProgress?.({ step: 'Arazi haritası karoları', percent: 60 + Math.round(status.percentage * 0.4) });
            if (status.percentage >= 100) resolve();
          },
          (_pack: unknown, err: unknown) => reject(err),
        );
      });
      mapbox = true;
    } catch {
      // paket zaten varsa veya ağ yoksa SVG harita yine çalışır
    }
  }
  onProgress?.({ step: 'Tamamlandı', percent: 100 });
  return { mapbox };
}

export async function deleteResortOffline(resort: Resort): Promise<void> {
  const MB = getMapbox();
  if (MB) {
    try {
      await MB.offlineManager.deletePack(`karrota-${resort.id}`);
    } catch {}
  }
}
