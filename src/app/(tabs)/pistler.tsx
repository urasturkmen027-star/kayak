import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort, RESORTS } from '../../data/resorts';
import { Button, H2, Row, Screen, T } from '../../components/ui';
import { ResortHero, ResortPhotoCard } from '../../components/ResortHero';
import { useResortWeather, WEATHER_REFRESH_MS } from '../../hooks/useResortWeather';
import { getResortWeather, type ResortWeather } from '../../lib/weather';
import { F } from '../../theme/fonts';
import type { Resort } from '../../types';

export default function PistlerScreen() {
  const { settings, updateSettings, profile } = useApp();
  const { c } = useTheme();
  const fav = getResort(settings.favoriteResortId);
  const { data } = useResortWeather(fav);
  const others = RESORTS.filter((r) => r.id !== fav.id);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.textMuted, fontFamily: F.label, fontSize: 16, letterSpacing: 1.4, textTransform: 'uppercase' }}>
            {profile?.name ? `Merhaba ${profile.name}` : 'Türkiye kayak merkezleri'}
          </Text>
          <Text style={{ color: c.text, fontFamily: F.display, fontSize: 44, lineHeight: 46, textTransform: 'uppercase' }}>Bugün dağda</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => router.push('/profil')} style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border }}>
          <T size={26}>👤</T>
        </Pressable>
      </Row>

      <Pressable accessibilityRole="button" accessibilityLabel={`${fav.name} detayları`} onPress={() => router.push(`/merkez/${fav.id}`)}>
        <ResortHero resort={fav} weather={data} kicker="★ Favori merkezin" />
      </Pressable>
      <Row gap={8}>
        <Button icon="📡" title="Canlı durum" onPress={() => router.push(`/merkez/${fav.id}`)} style={{ flex: 1 }} />
        <Button
          variant="secondary"
          icon="🗺️"
          title="Harita"
          onPress={() => {
            updateSettings({ selectedResortId: fav.id });
            router.navigate('/harita');
          }}
          style={{ flex: 1 }}
        />
      </Row>

      <H2>Diğer merkezler</H2>
      <T muted size={14}>Sıcaklık ve kar kalınlığı Open-Meteo modelinden canlı gelir; açık pist ve lift sayısı için merkez sayfasındaki resmî durum rozetine bak.</T>
      {others.map((r) => (
        <OtherResort key={r.id} resort={r} onFav={() => updateSettings({ favoriteResortId: r.id })} />
      ))}
    </Screen>
  );
}

/** Liste kartı: önbellekli hafif hava sorgusu (bildirim üretmez), 10 dk'da bir tazelenir */
function OtherResort({ resort, onFav }: { resort: Resort; onFav: () => void }) {
  const [w, setW] = useState<ResortWeather | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getResortWeather(resort)
        .then((x) => alive && setW(x))
        .catch(() => {});
    load();
    const t = setInterval(load, WEATHER_REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [resort]);
  return (
    <ResortPhotoCard
      resort={resort}
      weather={w}
      onPress={() => router.push(`/merkez/${resort.id}`)}
      right={
        <Pressable accessibilityRole="button" accessibilityLabel={`${resort.name} favori yap`} onPress={onFav} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: 'rgba(8,24,34,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 22 }}>☆</Text>
        </Pressable>
      }
    />
  );
}
