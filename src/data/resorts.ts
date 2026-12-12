// Kayak merkezleri – GERÇEK VERİ
// Pist, lift ve mekânlar OpenStreetMap'ten üretilir (scripts/osm-import.mjs → osm/generated.ts).
// Veri © OpenStreetMap katkıcıları, ODbL lisansı. Rakımlar AWS Terrain Tiles'tan okunur.
//
// OSM'de bulunmayan bilgiler uydurulmaz:
//  - Menü, fiyat, puan, yorum ve fotoğraf yoktur.
//  - Mekân saatleri yalnızca OSM'de `opening_hours` varsa gösterilir.
//  - Kuyruk ve kar kalınlığı yalnızca canlı veriden (durum API'si, kullanıcı bildirimi, Open-Meteo) gelir.
//  - Lift saatleri merkezlerin genel sezon saatleridir (`hoursEstimated`); işletme API'si bağlanınca güncellenir.
import type { Resort } from '../types';
import { OSM_RESORTS } from './osm/generated';

interface ResortMeta {
  id: string;
  name: string;
  city: string;
  description: string;
  liftOpen: string;
  liftClose: string;
}

const META: ResortMeta[] = [
  { id: 'uludag', name: 'Uludağ', city: 'Bursa', description: "İstanbul'a en yakın büyük merkez; oteller bölgesi ve geniş pist ağı.", liftOpen: '09:00', liftClose: '16:30' },
  { id: 'palandoken', name: 'Palandöken', city: 'Erzurum', description: 'Uzun ve dik pistleri, kuru toz karıyla ünlü yüksek irtifa merkezi.', liftOpen: '09:00', liftClose: '16:30' },
  { id: 'erciyes', name: 'Erciyes', city: 'Kayseri', description: "Türkiye'nin en geniş pist ağlarından biri; Tekir, Hacılar ve Develi kapıları.", liftOpen: '09:00', liftClose: '16:30' },
  { id: 'kartalkaya', name: 'Kartalkaya', city: 'Bolu', description: 'Çam ormanları arasında, otel merkezli kayak alanı.', liftOpen: '09:00', liftClose: '16:30' },
  { id: 'sarikamis', name: 'Sarıkamış', city: 'Kars', description: 'Sarıçam ormanları içinde, kristal kar olarak bilinen kuru kar.', liftOpen: '09:00', liftClose: '16:30' },
  { id: 'davraz', name: 'Davraz', city: 'Isparta', description: 'Eğirdir Gölü manzaralı, Akdeniz bölgesinin kayak merkezi.', liftOpen: '09:00', liftClose: '16:30' },
  { id: 'ilgaz', name: 'Ilgaz', city: 'Kastamonu', description: 'Karadeniz ormanlarıyla çevrili, aileler için sakin bir merkez.', liftOpen: '09:00', liftClose: '16:30' },
];

function buildResort(meta: ResortMeta): Resort {
  const d = OSM_RESORTS.find((x) => x.id === meta.id);
  if (!d) throw new Error(`OSM verisi yok: ${meta.id}`);
  const now = new Date().toISOString();
  return {
    id: meta.id,
    name: meta.name,
    city: meta.city,
    description: meta.description,
    lat: d.lat,
    lon: d.lon,
    baseAlt: d.baseAlt,
    summitAlt: d.summitAlt,
    bbox: d.bbox,
    metersPerUnit: d.metersPerUnit,
    liftOpen: meta.liftOpen,
    liftClose: meta.liftClose,
    hoursEstimated: true,
    map: {
      nodes: d.map.nodes.map((n) => ({ ...n })),
      pistes: d.map.pistes.map((p) => ({ ...p, updatedAt: now })),
      lifts: d.map.lifts.map((l) => ({ ...l, updatedAt: now })),
      pois: d.map.pois.map((p) => ({ ...p })),
    },
  };
}

export const RESORTS: Resort[] = META.map(buildResort);

export function getResort(id: string | undefined | null): Resort {
  return RESORTS.find((r) => r.id === id) ?? RESORTS[0];
}

export const DATA_ATTRIBUTION = 'Harita verisi © OpenStreetMap katkıcıları (ODbL)';
