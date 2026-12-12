import type { Lift, MapNode, Piste, Poi, Resort } from '../../types';

/** scripts/osm-import.mjs çıktısı: OpenStreetMap'ten üretilmiş gerçek merkez haritası */
export interface OsmResortData {
  id: string;
  lat: number;
  lon: number;
  baseAlt: number;
  summitAlt: number;
  bbox: Resort['bbox'];
  metersPerUnit: number;
  map: {
    nodes: MapNode[];
    pistes: Omit<Piste, 'updatedAt'>[];
    lifts: Omit<Lift, 'updatedAt'>[];
    pois: Poi[];
  };
}
