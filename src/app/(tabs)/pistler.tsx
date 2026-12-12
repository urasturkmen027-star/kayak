import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort, RESORTS } from '../../data/resorts';
import { Button, Card, H1, H2, Row, Screen, T } from '../../components/ui';
import { WeatherMiniCard } from '../../components/WeatherParts';
import { useResortWeather } from '../../hooks/useResortWeather';
import { useNow } from '../../hooks/useNow';
import { resortStatus } from '../../lib/resortStatus';
import type { Resort } from '../../types';

export default function PistlerScreen() {
  const { settings, updateSettings, profile } = useApp();
  const { c } = useTheme();
  const now = useNow();
  const fav = getResort(settings.favoriteResortId);
  const { data } = useResortWeather(fav);
  const others = RESORTS.filter((r) => r.id !== fav.id);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T muted bold>Merhaba {profile?.name ?? ''} 👋</T>
          <H1>Pistler</H1>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => router.push('/profil')} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.border }}>
          <T size={28}>👤</T>
        </Pressable>
      </Row>

      {/* Favori merkez öne çıkar */}
      <H2>⭐ Favori merkezin</H2>
      <WeatherMiniCard resort={fav} weather={data} />
      <ResortCard resort={fav} now={now} favorite onFav={() => {}} highlight />

      <H2>Tüm kayak merkezleri</H2>
      {others.map((r) => (
        <ResortCard key={r.id} resort={r} now={now} onFav={() => updateSettings({ favoriteResortId: r.id })} />
      ))}
      <Button variant="secondary" icon="🗺️" title={`${getResort(settings.selectedResortId).name} haritasını aç`} onPress={() => router.navigate('/harita')} />
    </Screen>
  );
}

function ResortCard({ resort, now, favorite, onFav, highlight }: { resort: Resort; now: Date; favorite?: boolean; onFav: () => void; highlight?: boolean }) {
  const { c, diffColors } = useTheme();
  const st = resortStatus(resort, now);
  const total = st.allPistes.length;
  return (
    <Card onPress={() => router.push(`/merkez/${resort.id}`)} accessibilityLabel={`${resort.name} detayları`} style={highlight ? { borderColor: c.primary, borderWidth: 2.5 } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T bold size={22}>🏔️ {resort.name}</T>
          <T muted size={14}>{resort.city} · {resort.baseAlt}–{resort.summitAlt} m</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={favorite ? 'Favori' : 'Favori yap'} onPress={onFav} hitSlop={12} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <T size={30}>{favorite ? '⭐' : '☆'}</T>
        </Pressable>
      </Row>
      <Row style={{ flexWrap: 'wrap' }} gap={14}>
        {typeof resort.snowDepthCm === 'number' && <T bold>❄️ {resort.snowDepthCm} cm kar</T>}
        <T bold style={{ color: st.openPistes.length ? c.success : c.danger }}>⛷️ {st.openPistes.length}/{total} pist açık</T>
        <T bold>🚡 {st.openLifts.length}/{resort.map.lifts.length} lift</T>
        <T bold>🍽️ {st.openFood.length} açık</T>
      </Row>
      <Row gap={6}>
        {(['green', 'blue', 'red', 'black'] as const).map((d) => {
          const all = st.allPistes.filter((p) => p.difficulty === d);
          const open = st.openPistes.filter((p) => p.difficulty === d);
          if (!all.length) return null;
          return (
            <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.surfaceAlt, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: diffColors[d] }} />
              <T bold size={14}>{open.length}/{all.length}</T>
            </View>
          );
        })}
      </Row>
    </Card>
  );
}
