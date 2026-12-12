import React from 'react';
import { ImageBackground, Linking, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Resort } from '../types';
import { RESORT_PHOTOS, photoCredit } from '../data/photos';
import { snowDepthOf, weatherIcon, weatherText, type ResortWeather } from '../lib/weather';
import { timeAgo } from '../lib/hours';
import { useNow } from '../hooks/useNow';
import { useTheme } from '../state/AppContext';
import { pisteGroups } from '../lib/mapGeometry';
import { F } from '../theme/fonts';

/** Fotoğrafın altını koyulaştıran degrade: beyaz yazı her fotoğrafta okunur. */
function Scrim({ id, from = 0.15, to = 0.88 }: { id: string; from?: number; to?: number }) {
  return (
    <Svg style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#081822" stopOpacity={from} />
          <Stop offset="0.45" stopColor="#081822" stopOpacity={from} />
          <Stop offset="1" stopColor="#081822" stopOpacity={to} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function Credit({ resortId, light }: { resortId: string; light?: boolean }) {
  const p = RESORT_PHOTOS[resortId];
  if (!p) return null;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Fotoğraf kaynağı: ${photoCredit(p)}`} onPress={() => Linking.openURL(p.page)} hitSlop={8}>
      <Text numberOfLines={1} style={{ color: light ? 'rgba(255,255,255,0.78)' : undefined, fontFamily: F.body, fontSize: 11 }}>
        {photoCredit(p)}
      </Text>
    </Pressable>
  );
}

/**
 * Merkez kapak fotoğrafı + "skipass koçanı" şeklinde canlı veri şeridi.
 * Şeritteki her değer Open-Meteo'dan gelir ve ekran açıkken 10 dakikada bir yenilenir.
 */
export function ResortHero({ resort, weather, kicker }: { resort: Resort; weather: ResortWeather | null; kicker?: string }) {
  const { c } = useTheme();
  const now = useNow(30000);
  const photo = RESORT_PHOTOS[resort.id];
  const depth = snowDepthOf(resort, weather);
  const cur = weather?.summit.current;
  const baseCur = weather?.base.current;

  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
      <ImageBackground source={photo?.source} resizeMode="cover" style={{ height: 248, justifyContent: 'flex-end', backgroundColor: '#1B3549' }} accessibilityLabel={`${resort.name} kayak merkezi fotoğrafı`}>
        <Scrim id={`hero-${resort.id}`} />
        <View style={{ padding: 16, gap: 2 }}>
          {kicker ? (
            <View style={{ alignSelf: 'flex-start', backgroundColor: c.accent, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4 }}>
              <Text style={{ color: '#fff', fontFamily: F.label, fontSize: 14, letterSpacing: 1.4, textTransform: 'uppercase' }}>{kicker}</Text>
            </View>
          ) : null}
          <Text style={{ color: '#fff', fontFamily: F.display, fontSize: 54, lineHeight: 54, textTransform: 'uppercase' }} numberOfLines={1} adjustsFontSizeToFit>
            {resort.name}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.92)', fontFamily: F.bodyBold, fontSize: 15 }}>
            {resort.city} · {resort.baseAlt}–{resort.summitAlt} m
          </Text>
          <View style={{ marginTop: 6 }}>
            <Credit resortId={resort.id} light />
          </View>
        </View>
      </ImageBackground>

      {/* Koçan: delikli ayraç + canlı değerler */}
      <View>
        <View style={{ position: 'absolute', top: -11, left: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: c.bg }} />
        <View style={{ position: 'absolute', top: -11, right: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: c.bg }} />
        <View style={{ borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: c.border, marginHorizontal: 14 }} />
        <View style={{ flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 6 }}>
          <StubCell label="Zirve" value={cur ? `${Math.round(cur.temp)}°` : '—'} sub={cur ? `${weatherIcon(cur.code, cur.isDay)} ${weatherText(cur.code)}` : 'yükleniyor'} />
          <StubCell label="Etek" value={baseCur ? `${Math.round(baseCur.temp)}°` : '—'} sub={baseCur ? `💨 ${Math.round(baseCur.wind)} km/sa` : ' '} divider />
          <StubCell label="Kar" value={depth != null ? `${depth}` : '—'} unit={depth != null ? 'cm' : undefined} sub={weather ? `24 sa: +${Math.round(weather.last24hSnowCm)} cm` : ' '} divider accent />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 12 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: weather && !weather.sample ? c.success : c.closed }} />
          <Text style={{ color: c.textMuted, fontFamily: F.body, fontSize: 13, flex: 1 }}>
            {!weather
              ? 'Canlı hava verisi alınıyor…'
              : weather.sample
                ? 'Bağlantı yok: ÖRNEK VERİ gösteriliyor'
                : `Canlı · Open-Meteo · ${timeAgo(weather.fetchedAt, now.getTime())} güncellendi`}
          </Text>
        </View>
      </View>
    </View>
  );
}

function StubCell({ label, value, unit, sub, divider, accent }: { label: string; value: string; unit?: string; sub: string; divider?: boolean; accent?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, paddingHorizontal: 10, borderLeftWidth: divider ? 1 : 0, borderLeftColor: c.border }} accessible accessibilityLabel={`${label}: ${value}${unit ? ' ' + unit : ''}, ${sub}`}>
      <Text style={{ color: c.textMuted, fontFamily: F.label, fontSize: 14, letterSpacing: 1.2, textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: accent ? c.accent : c.text, fontFamily: F.display, fontSize: 40, lineHeight: 44 }}>
        {value}
        {unit ? <Text style={{ fontFamily: F.title, fontSize: 20 }}> {unit}</Text> : null}
      </Text>
      <Text numberOfLines={1} style={{ color: c.textMuted, fontFamily: F.body, fontSize: 12 }}>{sub}</Text>
    </View>
  );
}

/** Liste için fotoğraflı merkez kartı (canlı zirve sıcaklığıyla). */
export function ResortPhotoCard({
  resort,
  weather,
  onPress,
  right,
  style,
}: {
  resort: Resort;
  weather: ResortWeather | null;
  onPress: () => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const photo = RESORT_PHOTOS[resort.id];
  const cur = weather?.summit.current;
  const depth = snowDepthOf(resort, weather);
  const pistes = pisteGroups(resort.map.pistes).length;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${resort.name} detayları`} onPress={onPress} style={({ pressed }) => [{ borderRadius: 12, overflow: 'hidden', opacity: pressed ? 0.88 : 1, borderWidth: 1, borderColor: c.border }, style]}>
      <ImageBackground source={photo?.source} resizeMode="cover" style={{ height: 150, backgroundColor: '#1B3549' }}>
        <Scrim id={`card-${resort.id}`} from={0.05} to={0.85} />
        <View style={{ flex: 1, flexDirection: 'row', padding: 12, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontFamily: F.display, fontSize: 36, lineHeight: 38, textTransform: 'uppercase' }} numberOfLines={1}>
              {resort.name}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontFamily: F.bodyMedium, fontSize: 13 }}>
              {resort.city} · {resort.summitAlt} m · {pistes} pist · {resort.map.lifts.length} lift
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', opacity: cur ? 1 : 0 }}>
            <Text style={{ color: '#fff', fontFamily: F.display, fontSize: 40, lineHeight: 42 }}>{cur ? `${Math.round(cur.temp)}°` : ''}</Text>
            <Text style={{ color: '#FFB27F', fontFamily: F.label, fontSize: 14 }}>{depth != null ? `❄ ${depth} cm` : cur ? weatherIcon(cur.code, cur.isDay) : ''}</Text>
          </View>
        </View>
        {right ? <View style={{ position: 'absolute', top: 6, right: 6 }}>{right}</View> : null}
      </ImageBackground>
    </Pressable>
  );
}
