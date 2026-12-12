import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { videoDuration, type CardScene, type LessonVideo, type SlopeColor, type SlopeScene } from '../data/lessonVideos';
import { useTheme } from '../state/AppContext';
import { F } from '../theme/fonts';

const W = 320;
const H = 180;
const Y0 = 16;
const SPAN = 148;
const SKI_L = 30;

const SLOPE_META: Record<SlopeColor, { label: string; color: string }> = {
  green: { label: 'Yeşil pist', color: '#2E9E5B' },
  blue: { label: 'Mavi pist', color: '#1E6FD9' },
  red: { label: 'Kırmızı pist', color: '#D7263D' },
  black: { label: 'Siyah pist', color: '#111111' },
};

function fmt(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Sahnedeki ilerleme: duran sahnelerde son %20'de kayakçı bekler */
function progress(s: SlopeScene, u: number): number {
  if (!s.stop) return u;
  const q = Math.min(1, u / 0.8);
  return 1 - (1 - q) * (1 - q);
}

function point(s: SlopeScene, p: number): { x: number; y: number } {
  const span = s.stop ? SPAN * 0.78 : SPAN;
  const n = s.turns;
  if (!n) return { x: W / 2, y: Y0 + span * p };
  const k = s.finish ?? 0.3;
  const amp = s.amp ?? 70;
  return {
    x: W / 2 + amp * Math.sin(p * n * Math.PI),
    y: Y0 + span * (p + (k * Math.sin(2 * Math.PI * n * p)) / (2 * Math.PI * n)),
  };
}

function SlopeFrame({ s, u, id }: { s: SlopeScene; u: number; id: string }) {
  const p = progress(s, u);
  const pos = point(s, p);
  // Yön: durunca bile son yönü korumak için ileriye bak
  const pa = Math.min(p, 0.995);
  const a = point(s, Math.max(0, pa - 0.004));
  const b = point(s, pa + 0.004);
  let vx = b.x - a.x;
  let vy = b.y - a.y;
  if (s.across) {
    vx = 1;
    vy = 0;
  }
  const heading = (Math.atan2(-vx, vy) * 180) / Math.PI;
  // Dönüş yönü (eğrilik işareti): gövde eğimi ve savurma için
  const c = point(s, Math.min(1, pa + 0.012));
  const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  const turnSign = s.turns ? Math.sign(cross) || 1 : 0;

  const wq = Math.min(1, u / 0.8);
  const wedge = s.stance === 'wedge' ? (s.wedge ?? 15) + ((s.wedgeTo ?? s.wedge ?? 15) - (s.wedge ?? 15)) * wq : 0;
  const rad = (wedge * Math.PI) / 180;
  const sep = s.stance === 'wedge' ? (s.cross ? (SKI_L / 2) * Math.sin(rad) - 3.5 : (SKI_L / 2) * Math.sin(rad) + 2.6) : 4.2;
  const skidYaw = s.skid ? s.skid * turnSign * Math.abs(Math.sin(p * s.turns * Math.PI)) : 0;
  const leanX = s.lean ? -6 * turnSign * Math.abs(Math.sin(p * s.turns * Math.PI)) : 0;

  // Kar üzerindeki iz
  const trail = useMemo(() => {
    if (s.trail === 'none' || p <= 0) return null;
    const steps = Math.max(2, Math.round(70 * p));
    const pts: { x: number; y: number; nx: number; ny: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const q = (p * i) / steps;
      const m = point(s, q);
      const m2 = point(s, Math.min(1, q + 0.004));
      let dx = m2.x - m.x;
      let dy = m2.y - m.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      pts.push({ x: m.x, y: m.y, nx: -dy, ny: dx });
    }
    const line = (off: number) => pts.map((q, i) => `${i ? 'L' : 'M'}${(q.x + q.nx * off).toFixed(1)} ${(q.y + q.ny * off).toFixed(1)}`).join(' ');
    return { line };
  }, [s, p]);

  const trees = [
    [10, 22], [22, 52], [8, 84], [20, 118], [10, 150], [24, 170],
    [306, 30], [296, 64], [310, 96], [298, 130], [308, 162],
  ];

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`snow-${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F7FAFC" />
          <Stop offset="1" stopColor="#DCE7EE" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={W} height={H} fill={`url(#snow-${id})`} />
      {/* Ratrak izleri */}
      {Array.from({ length: 22 }, (_, i) => (
        <Line key={i} x1={40 + i * 11} y1="0" x2={40 + i * 11} y2={H} stroke="#C9D8E2" strokeWidth={0.6} opacity={0.6} />
      ))}
      {/* Pist kenarı ağaçlar */}
      {trees.map(([x, y], i) => (
        <G key={i}>
          <Polygon points={`${x},${y - 13} ${x - 8},${y + 3} ${x + 8},${y + 3}`} fill="#1E5B45" />
          <Polygon points={`${x},${y - 18} ${x - 6},${y - 6} ${x + 6},${y - 6}`} fill="#247055" />
        </G>
      ))}
      {/* Eğim yönü */}
      <G opacity={0.35}>
        <Line x1="282" y1="12" x2="282" y2="34" stroke="#0F2A3D" strokeWidth={2} />
        <Polygon points="276,32 288,32 282,40" fill="#0F2A3D" />
      </G>

      {trail && s.trail === 'wedge' && <Path d={trail.line(0)} stroke="#B7CBD8" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.55} />}
      {trail && s.trail === 'parallel' && (
        <>
          <Path d={trail.line(-3.5)} stroke="#A9BFCD" strokeWidth={3} fill="none" opacity={0.8} />
          <Path d={trail.line(3.5)} stroke="#A9BFCD" strokeWidth={3} fill="none" opacity={0.8} />
        </>
      )}
      {trail && s.trail === 'carve' && (
        <>
          <Path d={trail.line(-3)} stroke="#6F8FA4" strokeWidth={1.3} fill="none" />
          <Path d={trail.line(3)} stroke="#6F8FA4" strokeWidth={1.3} fill="none" />
        </>
      )}

      {/* Kayakçı (yukarıdan görünüm) */}
      <G transform={`translate(${pos.x.toFixed(2)} ${pos.y.toFixed(2)}) rotate(${heading.toFixed(2)}) scale(1.35)`}>
        <G transform={`rotate(${skidYaw.toFixed(2)})`}>
          {[-1, 1].map((side) => (
            <G key={side} transform={`translate(${side * sep} 0) rotate(${(side * wedge).toFixed(2)})`}>
              <Rect x={-1.9} y={-SKI_L / 2} width={3.8} height={SKI_L} rx={1.9} fill="#E8590C" />
              <Rect x={-1.9} y={SKI_L / 2 - 5} width={3.8} height={5} rx={1.9} fill="#FFB27F" />
            </G>
          ))}
        </G>
        {s.pole && Math.abs(Math.cos(p * s.turns * Math.PI)) > 0.93 && (
          <Circle cx={turnSign * 13} cy={10} r={4} stroke="#0F2A3D" strokeWidth={1.2} fill="none" opacity={0.7} />
        )}
        <G transform={`translate(${leanX.toFixed(2)} 0) rotate(${(-heading * (s.across ? 0 : 0.55)).toFixed(2)})`}>
          <Line x1={-8} y1={0} x2={-12} y2={-11} stroke="#4A6273" strokeWidth={1.4} />
          <Line x1={8} y1={0} x2={12} y2={-11} stroke="#4A6273" strokeWidth={1.4} />
          <Rect x={-9} y={-3.5} width={18} height={7} rx={3.5} fill="#0F2A3D" />
          <Circle cx={0} cy={0.5} r={4.3} fill="#E8590C" stroke="#fff" strokeWidth={1} />
        </G>
      </G>
    </Svg>
  );
}

function CardFrame({ s, u, t }: { s: CardScene; u: number; t: number }) {
  const scale = Math.min(1, 0.55 + u * 5);
  const bob = Math.sin(t * 2.6) * 4;
  const bad = s.verdict === 'yanlis';
  return (
    <View style={{ flex: 1, backgroundColor: bad ? '#3A1418' : '#0F2A3D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, gap: 6 }}>
      <Text style={{ fontSize: 64, transform: [{ translateY: bob }, { scale }] }}>{s.icon}</Text>
      <Text style={{ color: '#fff', fontFamily: F.display, fontSize: 30, lineHeight: 32, textAlign: 'center', textTransform: 'uppercase', opacity: Math.min(1, u * 6) }}>{s.title}</Text>
    </View>
  );
}

/**
 * Ders videosu oynatıcı: oynat/durdur, sahne çubuğu, süre ve altyazı.
 * Kare kare çizilir; internet ve video dosyası gerekmez.
 */
export function LessonVideoPlayer({ video, title }: { video: LessonVideo; title: string }) {
  const { c } = useTheme();
  const total = useMemo(() => videoDuration(video), [video]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(0);
  const [barW, setBarW] = useState(1);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      tRef.current = Math.min(total, tRef.current + (now - last) / 1000);
      last = now;
      setT(tRef.current);
      if (tRef.current >= total) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  const seek = (sec: number) => {
    tRef.current = Math.max(0, Math.min(total - 0.01, sec));
    setT(tRef.current);
  };
  const toggle = () => {
    if (!playing && tRef.current >= total - 0.02) seek(0);
    setPlaying((x) => !x);
  };

  // Geçerli sahne
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < video.scenes.length; i++) {
    if (t < acc + video.scenes[i].dur || i === video.scenes.length - 1) {
      idx = i;
      break;
    }
    acc += video.scenes[i].dur;
  }
  const scene = video.scenes[idx];
  const u = Math.max(0, Math.min(1, (t - acc) / scene.dur));
  const ended = !playing && t >= total - 0.02;

  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#081822', borderWidth: 1, borderColor: c.border }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title} ders videosu, ${playing ? 'durdur' : 'oynat'}. ${scene.caption}`} onPress={toggle} style={{ aspectRatio: 16 / 9, width: '100%' }}>
        {scene.kind === 'slope' ? <SlopeFrame s={scene} u={u} id={String(idx)} /> : <CardFrame s={scene} u={u} t={t} />}

        {/* Üst etiketler */}
        <View style={{ position: 'absolute', top: 8, left: 8, right: 8, flexDirection: 'row', justifyContent: 'space-between' }} pointerEvents="none">
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <View style={{ backgroundColor: 'rgba(8,24,34,0.75)', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 }}>
              <Text style={{ color: '#fff', fontFamily: F.label, fontSize: 13, letterSpacing: 1 }}>{idx + 1}/{video.scenes.length}</Text>
            </View>
            {scene.kind === 'slope' && (
              <View style={{ backgroundColor: SLOPE_META[scene.slope].color, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 }}>
                <Text style={{ color: '#fff', fontFamily: F.label, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase' }}>{SLOPE_META[scene.slope].label}</Text>
              </View>
            )}
          </View>
          {scene.verdict && (
            <View style={{ backgroundColor: scene.verdict === 'dogru' ? '#1E6B4C' : '#C62828', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: '#fff', fontFamily: F.title, fontSize: 15, letterSpacing: 1 }}>{scene.verdict === 'dogru' ? '✓ DOĞRU' : '✕ YANLIŞ'}</Text>
            </View>
          )}
        </View>

        {!playing && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: t === 0 || ended ? 'rgba(8,24,34,0.35)' : 'transparent' }} pointerEvents="none">
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 28, color: '#0F2A3D', marginLeft: ended ? 0 : 5 }}>{ended ? '↻' : '▶'}</Text>
            </View>
          </View>
        )}
      </Pressable>

      {/* Altyazı */}
      <View style={{ paddingHorizontal: 12, paddingVertical: 10, minHeight: 62, justifyContent: 'center', backgroundColor: '#081822' }}>
        <Text style={{ color: '#fff', fontFamily: F.bodyBold, fontSize: 16, lineHeight: 21 }} accessibilityLiveRegion="polite">
          {scene.caption}
        </Text>
      </View>

      {/* Kontroller */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingBottom: 12, backgroundColor: '#081822' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Durdur' : ended ? 'Baştan oynat' : 'Oynat'} onPress={toggle} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: '#E8590C', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 18, fontFamily: F.title }}>{playing ? '❚❚' : ended ? '↻' : '▶'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Video ilerlemesi"
          accessibilityValue={{ min: 0, max: Math.round(total), now: Math.round(t), text: `${fmt(t)} / ${fmt(total)}` }}
          onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width || 1)}
          onPress={(e) => seek((e.nativeEvent.locationX / barW) * total)}
          style={{ flex: 1, height: 44, justifyContent: 'center' }}
        >
          <View style={{ flexDirection: 'row', gap: 3, height: 8 }}>
            {video.scenes.map((sc, i) => {
              const start = video.scenes.slice(0, i).reduce((a, x) => a + x.dur, 0);
              const fill = Math.max(0, Math.min(1, (t - start) / sc.dur));
              return (
                <View key={i} style={{ flex: sc.dur, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
                  <View style={{ width: `${fill * 100}%`, height: '100%', backgroundColor: sc.verdict === 'yanlis' ? '#FF6B6B' : '#FFB27F' }} />
                </View>
              );
            })}
          </View>
        </Pressable>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontFamily: F.label, fontSize: 15, minWidth: 74, textAlign: 'right' }}>
          {fmt(t)} / {fmt(total)}
        </Text>
      </View>
    </View>
  );
}
