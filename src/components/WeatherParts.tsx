import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { Resort } from '../types';
import { weatherIcon, weatherText, type ResortWeather, type WeatherWarning } from '../lib/weather';
import { useApp, useTheme } from '../state/AppContext';
import { Card, Row, T } from './ui';

export function scoreColor(s: number): string {
  if (s >= 8) return '#0E8A3E';
  if (s >= 6) return '#1565C0';
  if (s >= 4) return '#E06A00';
  return '#C62828';
}

export function ScoreBadge({ score, size = 44 }: { score: number; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: scoreColor(score), alignItems: 'center', justifyContent: 'center' }}>
      <T bold size={size * 0.38} style={{ color: '#fff' }}>{score % 1 === 0 ? score : score.toFixed(1)}</T>
    </View>
  );
}

const WARN_COLORS = { sari: '#F9A825', turuncu: '#E06A00', kirmizi: '#C62828' };
const WARN_ICONS = { ruzgar: '💨', sis: '🌫️', tipi: '🌨️', soguk: '🥶', cig: '⚠️', uv: '😎' };

export function WarningCard({ w }: { w: WeatherWarning }) {
  return (
    <View style={{ backgroundColor: WARN_COLORS[w.level], borderRadius: 16, padding: 14, gap: 4 }} accessibilityRole="alert">
      <T bold size={18} style={{ color: '#fff' }}>
        {WARN_ICONS[w.kind]} {w.title}
      </T>
      <T size={15} style={{ color: '#fff', fontWeight: '600' }}>{w.text}</T>
    </View>
  );
}

/** Ana ekrandaki küçük favori merkez hava kartı */
export function WeatherMiniCard({ resort, weather }: { resort: Resort; weather: ResortWeather | null }) {
  const { c } = useTheme();
  const { settings, updateSettings } = useApp();
  const fav = settings.favoriteResortId === resort.id;
  if (!weather)
    return (
      <Card>
        <T muted>Hava yükleniyor…</T>
      </Card>
    );
  const cur = weather.summit.current;
  const today = weather.summit.daily[0];
  return (
    <Card onPress={() => {
        updateSettings({ selectedResortId: resort.id });
        router.navigate('/hava');
      }} accessibilityLabel={`${resort.name} hava özeti`} style={{ backgroundColor: c.surfaceAlt }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T bold size={14} muted>{fav ? '⭐ ' : ''}{resort.name} · Zirve{weather.sample ? ' · ÖRNEK VERİ (bağlantı yok)' : ''}</T>
          <Row gap={8}>
            <T bold size={40}>{Math.round(cur.temp)}°</T>
            <T size={34}>{weatherIcon(cur.code, cur.isDay)}</T>
          </Row>
          <T>{weatherText(cur.code)} · 💨 {Math.round(cur.wind)} km/sa</T>
          {weather.overnightSnowCm > 0 && <T bold style={{ color: c.primary }}>❄️ Gece {Math.round(weather.overnightSnowCm)} cm taze kar</T>}
        </View>
        {today && (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <ScoreBadge score={today.score} size={56} />
            <T size={12} muted bold>Kayak puanı</T>
          </View>
        )}
      </Row>
      {weather.warnings.filter((w) => w.kind !== 'uv').slice(0, 1).map((w) => (
        <T key={w.kind} bold style={{ color: WARN_COLORS[w.level] }}>⚠️ {w.title}</T>
      ))}
    </Card>
  );
}
