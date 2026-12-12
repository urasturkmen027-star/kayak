// Gerçek arazi haritası (Mapbox). Pistler, liftler ve mekânlar GeoJSON katmanı olarak çizilir.
// Yalnızca EXPO_PUBLIC_MAPBOX_TOKEN tanımlı ve geliştirme derlemesi kullanılıyorsa görünür.
import React, { useMemo } from 'react';
import type { Lift, Piste, Poi, Resort, RouteStep } from '../types';
import { liftIsOpen, pisteIsOpen } from '../lib/hours';
import { resortToGeoJSON } from '../lib/mapGeometry';
import { difficultyColor, poiMeta } from '../theme/colors';
import { getMapbox } from './mapboxLoader';

interface Props {
  resort: Resort;
  now: Date;
  highlight?: RouteStep[];
  onPressPiste?: (p: Piste) => void;
  onPressLift?: (l: Lift) => void;
  onPressPoi?: (p: Poi) => void;
}

export function isMapboxAvailable(): boolean {
  return getMapbox() != null;
}

export function MapboxResortMap({ resort, now, highlight, onPressPiste, onPressLift, onPressPoi }: Props) {
  const MB = getMapbox();
  const shape = useMemo(
    () => resortToGeoJSON(resort, (p) => pisteIsOpen(p, resort, now), (l) => liftIsOpen(l, resort, now)),
    [resort, now],
  );
  const hlIds = useMemo(() => (highlight ?? []).map((s) => s.id), [highlight]);
  if (!MB) return null;
  const { MapView, Camera, ShapeSource, LineLayer, SymbolLayer, CircleLayer, UserLocation, StyleURL } = MB;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onPress = (e: any) => {
    const f = e?.features?.[0];
    if (!f) return;
    const { kind, id } = f.properties ?? {};
    if (kind === 'piste') onPressPiste?.(resort.map.pistes.find((p) => p.id === id)!);
    if (kind === 'lift') onPressLift?.(resort.map.lifts.find((l) => l.id === id)!);
    if (kind === 'poi') onPressPoi?.(resort.map.pois.find((p) => p.id === id)!);
  };

  return (
    <MapView style={{ flex: 1 }} styleURL={StyleURL.Outdoors} scaleBarEnabled={false} compassEnabled>
      <Camera defaultSettings={{ centerCoordinate: [resort.lon, resort.lat], zoomLevel: 13.2 }} />
      <UserLocation visible showsUserHeadingIndicator />
      <ShapeSource id="resort" shape={shape} onPress={onPress} hitbox={{ width: 30, height: 30 }}>
        <LineLayer
          id="route-hl"
          filter={['in', ['get', 'id'], ['literal', hlIds]]}
          style={{ lineColor: '#FFC400', lineWidth: 14, lineOpacity: 0.75, lineCap: 'round' }}
        />
        <LineLayer
          id="pistes"
          filter={['==', ['get', 'kind'], 'piste']}
          style={{
            lineColor: ['case', ['get', 'open'], ['match', ['get', 'difficulty'], 'green', difficultyColor.green, 'blue', difficultyColor.blue, 'red', difficultyColor.red, difficultyColor.black], '#8A9AA6'],
            lineWidth: 5,
            lineDasharray: ['case', ['get', 'open'], ['literal', [1, 0]], ['literal', [2, 1.5]]],
            lineCap: 'round',
          }}
        />
        <LineLayer
          id="lifts"
          filter={['==', ['get', 'kind'], 'lift']}
          style={{ lineColor: ['case', ['get', 'open'], '#1F2D3A', '#8A9AA6'], lineWidth: 3, lineDasharray: ['case', ['get', 'open'], ['literal', [1, 0]], ['literal', [2, 2]]] }}
        />
        <CircleLayer id="nodes" filter={['==', ['get', 'kind'], 'node']} style={{ circleRadius: 6, circleColor: '#0B63B6', circleStrokeColor: '#fff', circleStrokeWidth: 2 }} />
        <SymbolLayer
          id="pois"
          filter={['==', ['get', 'kind'], 'poi']}
          style={{
            textField: ['match', ['get', 'poiType'], ...Object.entries(poiMeta).flatMap(([k, v]) => [k, v.icon]), '•'],
            textSize: 20,
            textAllowOverlap: true,
          }}
        />
        <SymbolLayer
          id="labels"
          filter={['any', ['==', ['get', 'kind'], 'piste'], ['==', ['get', 'kind'], 'node']]}
          style={{ textField: ['get', 'name'], textSize: 12, textHaloColor: '#fff', textHaloWidth: 1.5, symbolPlacement: 'point', textOffset: [0, 1.2] }}
        />
      </ShapeSource>
    </MapView>
  );
}
