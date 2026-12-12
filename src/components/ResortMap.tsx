// Pist haritası (SVG). Çizgiler OpenStreetMap'teki gerçek pist ve lift hatlarıdır; veri uygulamayla
// gelir, bu yüzden internet olmadan da çalışır. Mapbox token'ı ve geliştirme derlemesi varsa
// MapboxResortMap aynı çizgileri gerçek uydu/arazi haritası üzerinde gösterir.
import React, { memo, useMemo } from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, Defs, G, Image as SvgImage, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText, ClipPath } from 'react-native-svg';
import type { Lift, MapNode, Piste, Poi, PoiType, Resort, RouteStep } from '../types';
import { liftIsOpen, pisteIsOpen, poiOpen } from '../lib/hours';
import { baseName, liftPoints, pistePath, pisteMidpoint } from '../lib/mapGeometry';
import { FOOD_TYPES, poiMeta } from '../theme/colors';
import { useTheme } from '../state/AppContext';

export interface MapMember {
  uid: string;
  name: string;
  color: string;
  x: number;
  y: number;
  needsHelp?: boolean;
  photoUri?: string;
  stale?: boolean;
}

export interface MapTrack {
  points: { x: number; y: number }[];
  kind: 'run' | 'lift';
}

interface Props {
  resort: Resort;
  now: Date;
  size: number;
  poiFilter?: Set<PoiType>;
  onlyOpenFood?: boolean;
  selectedId?: string | null;
  highlight?: RouteStep[];
  userPos?: { x: number; y: number; simulated?: boolean } | null;
  members?: MapMember[];
  meeting?: { x: number; y: number; label: string } | null;
  tracks?: MapTrack[];
  pickMode?: boolean;
  showLabels?: boolean;
  onPressPiste?: (p: Piste) => void;
  onPressLift?: (l: Lift) => void;
  onPressPoi?: (p: Poi) => void;
  onPressNode?: (n: MapNode) => void;
  onPressMember?: (m: MapMember) => void;
}

function ResortMapInner({
  resort,
  now,
  size,
  poiFilter,
  onlyOpenFood,
  selectedId,
  highlight,
  userPos,
  members,
  meeting,
  tracks,
  pickMode,
  showLabels = true,
  onPressPiste,
  onPressLift,
  onPressPoi,
  onPressNode,
  onPressMember,
}: Props) {
  const { c, isDark, diffColors } = useTheme();
  const { nodes, pistes, lifts, pois } = resort.map;

  const hlPistes = useMemo(() => new Set(highlight?.filter((s) => s.kind === 'piste').map((s) => s.id)), [highlight]);
  const hlLifts = useMemo(() => new Set(highlight?.filter((s) => s.kind !== 'piste').map((s) => s.id)), [highlight]);

  const visiblePois = pois.filter((p) => {
    if (poiFilter && poiFilter.size > 0 && !poiFilter.has(p.type)) return false;
    if (onlyOpenFood && FOOD_TYPES.includes(p.type) && poiOpen(p, now).state === 'closed') return false;
    return true;
  });

  // Bölünmüş pistlerde adı yalnızca en uzun parçaya yaz (kalabalığı önler)
  const labelIds = useMemo(() => {
    const best = new Map<string, Piste>();
    for (const p of pistes) {
      const k = baseName(p.name);
      const cur = best.get(k);
      if (!cur || p.lengthM > cur.lengthM) best.set(k, p);
    }
    return new Set([...best.values()].map((p) => p.id));
  }, [pistes]);
  const routeColor = '#FFC400';

  return (
    <Svg width={size} height={size} viewBox="0 0 1000 1000">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={isDark ? '#0A1824' : '#D8ECF8'} />
          <Stop offset="1" stopColor={c.mapBg} />
        </LinearGradient>
        <LinearGradient id="mountain" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.mapSnow} />
          <Stop offset="1" stopColor={isDark ? '#132A3B' : '#E4F0F7'} />
        </LinearGradient>
        <ClipPath id="avatarClip">
          <Circle cx="0" cy="0" r="20" />
        </ClipPath>
      </Defs>

      {/* Zemin (kar) */}
      <Rect x="0" y="0" width="1000" height="1000" fill="url(#mountain)" />
      <SvgText fontFamily={FONT} x={992} y={992} fontSize={13} fill={c.textMuted} textAnchor="end">
        © OpenStreetMap katkıcıları
      </SvgText>

      {/* Rota vurgusu (altta parlama) */}
      {pistes.filter((p) => hlPistes.has(p.id)).map((p) => (
        <Path key={`hl${p.id}`} d={pistePath(resort, p)} stroke={routeColor} strokeWidth={24} strokeOpacity={0.75} fill="none" strokeLinecap="round" />
      ))}
      {lifts.filter((l) => hlLifts.has(l.id)).map((l) => {
        const lp = liftPoints(resort, l);
        const a = lp[0];
        const b2 = lp[lp.length - 1];
        return <Line key={`hl${l.id}`} x1={a[0]} y1={a[1]} x2={b2[0]} y2={b2[1]} stroke={routeColor} strokeWidth={20} strokeOpacity={0.75} strokeLinecap="round" />;
      })}

      {/* Pistler */}
      <G opacity={tracks?.length ? 0.4 : 1}>
      {pistes.map((p) => {
        const open = pisteIsOpen(p, resort, now);
        const col = open ? diffColors[p.difficulty] : c.closed;
        const d = pistePath(resort, p);
        const sel = selectedId === p.id;
        const [mx, my] = pisteMidpoint(resort, p);
        return (
          <G key={p.id}>
            <Path d={d} stroke={isDark ? '#0A1824' : '#FFFFFF'} strokeWidth={sel ? 16 : 12} fill="none" strokeLinecap="round" />
            <Path d={d} stroke={col} strokeWidth={sel ? 11 : 7} fill="none" strokeLinecap="round" strokeDasharray={open ? undefined : '14 10'} />
            {!open && (
              // Kapalı: üstü çizili işaret
              <G>
                <Line x1={mx - 12} y1={my - 12} x2={mx + 12} y2={my + 12} stroke={c.danger} strokeWidth={5} strokeLinecap="round" />
                <Line x1={mx - 12} y1={my + 12} x2={mx + 12} y2={my - 12} stroke={c.danger} strokeWidth={5} strokeLinecap="round" />
              </G>
            )}
            {showLabels && labelIds.has(p.id) && (
              <G>
                <Rect x={mx + 10} y={my - 13} width={baseName(p.name).length * 9.5 + 10} height={24} rx={6} fill={isDark ? '#0F2230' : '#FFFFFF'} opacity={0.88} />
                <SvgText fontFamily={FONT} x={mx + 15} y={my + 4} fontSize={16} fontWeight="bold" fill={open ? col : c.closed} textDecoration={open ? undefined : 'line-through'}>
                  {baseName(p.name)}
                </SvgText>
              </G>
            )}
            {/* Eldivenle dokunmak için geniş görünmez dokunma alanı */}
            <Path d={d} stroke="transparent" strokeWidth={34} fill="none" onPress={onPressPiste ? () => onPressPiste(p) : undefined} />
          </G>
        );
      })}

      </G>

      {/* Liftler */}
      <G opacity={tracks?.length ? 0.4 : 1}>
      {lifts.map((l) => {
        const open = liftIsOpen(l, resort, now);
        const lp = liftPoints(resort, l);
        const a = lp[0];
        const b = lp[lp.length - 1];
        const col = open ? (isDark ? '#E3EEF5' : '#1F2D3A') : c.closed;
        const sel = selectedId === l.id;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ux = (b[0] - a[0]) / len;
        const uy = (b[1] - a[1]) / len;
        const ticks = Math.floor(len / 40);
        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;
        return (
          <G key={l.id}>
            <Line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={col} strokeWidth={sel ? 7 : 4} strokeDasharray={open ? undefined : '10 8'} />
            {open &&
              Array.from({ length: ticks }, (_, i) => {
                const t = (i + 1) / (ticks + 1);
                const px = a[0] + (b[0] - a[0]) * t;
                const py = a[1] + (b[1] - a[1]) * t;
                return <Line key={i} x1={px - uy * 7} y1={py + ux * 7} x2={px + uy * 7} y2={py - ux * 7} stroke={col} strokeWidth={3} />;
              })}
            {!open && (
              <G>
                <Line x1={mx - 11} y1={my - 11} x2={mx + 11} y2={my + 11} stroke={c.danger} strokeWidth={5} strokeLinecap="round" />
                <Line x1={mx - 11} y1={my + 11} x2={mx + 11} y2={my - 11} stroke={c.danger} strokeWidth={5} strokeLinecap="round" />
              </G>
            )}
            <Line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="transparent" strokeWidth={30} onPress={onPressLift ? () => onPressLift(l) : undefined} />
          </G>
        );
      })}

      </G>

      {/* Gün içi kayıt izi */}
      {tracks?.map((t, i) => (
        <Path
          key={`tr${i}`}
          d={t.points.map((p, k) => `${k ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')}
          stroke={t.kind === 'run' ? '#1E88E5' : '#8A9AA6'}
          strokeWidth={t.kind === 'run' ? 9 : 5}
          strokeDasharray={t.kind === 'lift' ? '10 8' : undefined}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* İstasyonlar ve zirveler */}
      {nodes.map((n) => {
        const isSummit = n.kind === 'summit';
        const r = pickMode ? 18 : n.kind === 'junction' ? 6 : 10;
        const labeled = n.kind === 'base' || n.kind === 'summit';
        return (
          <G key={n.id} onPress={onPressNode ? () => onPressNode(n) : undefined}>
            {pickMode && <Circle cx={n.x} cy={n.y} r={30} fill={c.primary} opacity={0.18} />}
            {isSummit ? (
              <Polygon points={`${n.x},${n.y - 18} ${n.x - 16},${n.y + 10} ${n.x + 16},${n.y + 10}`} fill={isDark ? '#E3EEF5' : '#37474F'} stroke={isDark ? '#0A1824' : '#fff'} strokeWidth={3} />
            ) : (
              <Circle cx={n.x} cy={n.y} r={r} fill={n.kind === 'junction' ? c.closed : c.primary} stroke={isDark ? '#0A1824' : '#fff'} strokeWidth={3} />
            )}
            {labeled && showLabels && (
              <SvgText fontFamily={FONT} x={n.x} y={n.y + (isSummit ? -26 : 30)} fontSize={17} fontWeight="bold" fill={c.text} textAnchor="middle" stroke={isDark ? '#0A1824' : '#fff'} strokeWidth={0.6}>
                {n.name}
                {isSummit ? ` ${n.alt} m` : ''}
              </SvgText>
            )}
            <Circle cx={n.x} cy={n.y} r={28} fill="transparent" />
          </G>
        );
      })}

      {/* Mekânlar */}
      {visiblePois.map((p) => {
        const meta = poiMeta[p.type];
        const st = FOOD_TYPES.includes(p.type) ? poiOpen(p, now).state : 'open';
        const ring = st === 'open' ? '#0E8A3E' : st === 'closing_soon' ? '#E06A00' : '#C62828';
        const sel = selectedId === p.id;
        return (
          <G key={p.id} onPress={onPressPoi ? () => onPressPoi(p) : undefined}>
            <Circle cx={p.x} cy={p.y} r={sel ? 20 : 14} fill={isDark ? '#0F2230' : '#fff'} stroke={FOOD_TYPES.includes(p.type) ? ring : meta.color} strokeWidth={sel ? 4.5 : 3} />
            <SvgText fontFamily={FONT} x={p.x} y={p.y + 5} fontSize={15} textAnchor="middle">
              {meta.icon}
            </SvgText>
            <Circle cx={p.x} cy={p.y} r={28} fill="transparent" />
          </G>
        );
      })}

      {/* Buluşma noktası */}
      {meeting && (
        <G>
          <Line x1={meeting.x} y1={meeting.y} x2={meeting.x} y2={meeting.y - 46} stroke="#AD1457" strokeWidth={4} />
          <Polygon points={`${meeting.x},${meeting.y - 46} ${meeting.x + 34},${meeting.y - 36} ${meeting.x},${meeting.y - 26}`} fill="#E91E63" />
          <Circle cx={meeting.x} cy={meeting.y} r={7} fill="#AD1457" />
        </G>
      )}

      {/* Grup üyeleri */}
      {members?.map((m) => (
        <G key={m.uid} onPress={onPressMember ? () => onPressMember(m) : undefined} opacity={m.stale ? 0.55 : 1}>
          {m.needsHelp && <Circle cx={m.x} cy={m.y} r={40} fill="#FF1744" opacity={0.3} />}
          <Circle cx={m.x} cy={m.y} r={24} fill={m.needsHelp ? '#FF1744' : m.color} stroke="#fff" strokeWidth={4} />
          {m.photoUri ? (
            <G x={m.x} y={m.y}>
              <SvgImage x={-20} y={-20} width={40} height={40} href={{ uri: m.photoUri }} clipPath="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
            </G>
          ) : (
            <SvgText fontFamily={FONT} x={m.x} y={m.y + 7} fontSize={19} fontWeight="bold" fill="#fff" textAnchor="middle">
              {m.name.slice(0, 1).toUpperCase()}
            </SvgText>
          )}
          <SvgText fontFamily={FONT} x={m.x} y={m.y + 44} fontSize={15} fontWeight="bold" fill={m.needsHelp ? '#FF1744' : c.text} textAnchor="middle" stroke={isDark ? '#0A1824' : '#fff'} strokeWidth={0.5}>
            {m.needsHelp ? `🆘 ${m.name}` : m.name}
          </SvgText>
        </G>
      ))}

      {/* Kullanıcı: mavi nokta */}
      {userPos && (
        <G>
          <Circle cx={userPos.x} cy={userPos.y} r={30} fill="#1E88E5" opacity={0.18} />
          <Circle cx={userPos.x} cy={userPos.y} r={13} fill="#1E88E5" stroke="#fff" strokeWidth={4} />
        </G>
      )}
    </Svg>
  );
}

const FONT = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined;

export const ResortMap = memo(ResortMapInner);
