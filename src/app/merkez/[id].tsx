import React from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort } from '../../data/resorts';
import { Button, Card, H2, Row, Screen, Stat, StatusPill, T } from '../../components/ui';
import { WeatherMiniCard } from '../../components/WeatherParts';
import { ResortHero } from '../../components/ResortHero';
import { LivePanel } from '../../components/LivePanel';
import { LIFT_TYPE as LIFT_LABEL } from '../../components/DetailSheets';
import { useResortWeather } from '../../hooks/useResortWeather';
import { REPORT_FADE_MS, REPORT_META, useReports } from '../../hooks/useReports';
import { useNow } from '../../hooks/useNow';
import { useLiveStatus } from '../../hooks/useLiveStatus';

import { resortStatus } from '../../lib/resortStatus';
import { formatClock, poiOpen, timeAgo } from '../../lib/hours';
import { difficultyShort, FOOD_TYPES, poiMeta } from '../../theme/colors';
import { DIFFICULTY_ORDER } from '../../lib/routing';
import type { ReportKind } from '../../types';

export default function MerkezScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const resort = getResort(id);
  const { settings, updateSettings } = useApp();
  const { c, diffColors } = useTheme();
  const now = useNow(30000);
  const { data } = useResortWeather(resort);
  useLiveStatus(resort);
  const { reports, add, confirm } = useReports(resort.id);
  const st = resortStatus(resort, now);
  const isFav = settings.favoriteResortId === resort.id;

  const pistes = [...st.allPistes].sort((a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty));
  const food = resort.map.pois.filter((p) => FOOD_TYPES.includes(p.type));
  const totalKm = pistes.reduce((a, p) => a + p.lengthM, 0) / 1000;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: resort.name }} />
      <ResortHero resort={resort} weather={data} kicker="Kayak merkezi" />
      <T>{resort.description}</T>
      <Row gap={8}>
        <Button
          icon="🗺️"
          title="Haritada göster"
          onPress={() => {
            updateSettings({ selectedResortId: resort.id });
            router.navigate('/harita');
          }}
          style={{ flex: 1 }}
        />
        <Button variant={isFav ? 'success' : 'secondary'} icon={isFav ? '★' : '☆'} title={isFav ? 'Favori' : 'Favori yap'} onPress={() => updateSettings({ favoriteResortId: resort.id })} />
      </Row>

      <H2>📡 Canlı durum</H2>
      <LivePanel resort={resort} />

      <WeatherMiniCard resort={resort} weather={data} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat icon="⛷️" label="Pist (OSM)" value={pistes.length} unit={`${totalKm.toFixed(1)} km`} />
        <Stat icon="🚡" label="Lift (OSM)" value={resort.map.lifts.length} />
        <Stat icon="⏳" label="Kuyruk" value={st.avgQueue ?? '—'} unit={st.avgQueue != null ? 'dk' : 'bildirim yok'} />
        <Stat icon="🍽️" label="Yemek yeri" value={food.length} />
      </View>

      {/* Tek dokunuşla durum bildirimi */}
      <H2>📣 Durum bildir</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(REPORT_META) as ReportKind[]).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityLabel={`Bildir: ${REPORT_META[k].label}`}
            onPress={() => add(k)}
            style={({ pressed }) => ({ minHeight: 60, flexGrow: 1, flexBasis: '45%', borderRadius: 16, backgroundColor: REPORT_META[k].color, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: pressed ? 0.75 : 1, paddingHorizontal: 8 })}
          >
            <T size={22}>{REPORT_META[k].icon}</T>
            <T bold style={{ color: '#fff' }}>{REPORT_META[k].label}</T>
          </Pressable>
        ))}
      </View>
      <Card>
        <T bold>Son bildirimler</T>
        {reports.length === 0 && <T muted>Henüz bildirim yok. İlk bildiren sen ol!</T>}
        {reports.map((r) => {
          const old = Date.now() - r.createdAt > REPORT_FADE_MS;
          return (
            <Row key={r.id} style={{ opacity: old ? 0.4 : 1, minHeight: 56 }}>
              <T size={24}>{REPORT_META[r.kind].icon}</T>
              <View style={{ flex: 1 }}>
                <T bold>{REPORT_META[r.kind].label}</T>
                <T muted size={14}>
                  {formatClock(r.createdAt)} ({timeAgo(r.createdAt)}) · {r.userName} · 👍 {r.confirmations} kişi onayladı
                  {old ? ' · eski' : ''}
                </T>
              </View>
              <Button small variant={r.confirmedByMe ? 'success' : 'secondary'} title={r.confirmedByMe ? '✓' : 'Onayla'} onPress={() => confirm(r.id)} disabled={r.confirmedByMe} />
            </Row>
          );
        })}
      </Card>

      <H2>⛷️ Pistler</H2>
      <T muted size={14}>Liste OpenStreetMap'ten. Açık/kapalı durumu için yukarıdaki resmî rozete bak; burada yalnızca kayakçıların bildirdiği kapanmalar işaretlenir.</T>
      <Card>
        {pistes.map((p) => {
          const open = !p.closedReason;
          return (
            <Row key={p.id} style={{ minHeight: 48 }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: open ? diffColors[p.difficulty] : c.closed }} />
              <View style={{ flex: 1 }}>
                <T bold style={{ textDecorationLine: open ? 'none' : 'line-through', color: open ? c.text : c.closed }}>{p.name}</T>
                <T muted size={13}>{difficultyShort[p.difficulty]} · {(p.lengthM / 1000).toFixed(1)} km{!open && p.closedReason ? ` · ${p.closedReason}` : ''}</T>
              </View>
              {!open && <StatusPill state="closed" label="Kapalı bildirildi" />}
            </Row>
          );
        })}
      </Card>

      <H2>🚡 Liftler</H2>
      <Card>
        {resort.map.lifts.map((l) => {
          const open = !l.closedReason;
          return (
            <Row key={l.id} style={{ minHeight: 48 }}>
              <View style={{ flex: 1 }}>
                <T bold style={{ textDecorationLine: open ? 'none' : 'line-through', color: open ? c.text : c.closed }}>{l.name}</T>
                <T muted size={13}>{open ? `${LIFT_LABEL[l.type]} · ~${l.rideMin} dk yolculuk` : l.closedReason}</T>
              </View>
              {open && typeof l.queueMin === 'number' && (
                <T bold size={18} style={{ color: l.queueMin > 10 ? c.danger : l.queueMin > 5 ? c.warning : c.success }}>{l.queueMin} dk</T>
              )}
              {!open && <StatusPill state="closed" label="Kapalı bildirildi" />}
            </Row>
          );
        })}
      </Card>

      <H2>🍽️ Yemek yerleri</H2>
      <Card>
        {food.map((f) => {
          const info = poiOpen(f, now);
          return (
            <Row key={f.id} style={{ minHeight: 48 }}>
              <T size={22}>{poiMeta[f.type].icon}</T>
              <View style={{ flex: 1 }}>
                <T bold>{f.name}</T>
                <T muted size={13}>{poiMeta[f.type].label} · {info.unknown ? 'saat bilgisi yok' : info.todayHours ?? 'bugün kapalı'}</T>
              </View>
              {!info.unknown && <StatusPill state={info.state} />}
            </Row>
          );
        })}
        {food.length === 0 && <T muted>OpenStreetMap'te bu merkez için kayıtlı yemek yeri yok.</T>}
      </Card>

      <T muted size={13}>
        Pist, lift ve mekân verisi © OpenStreetMap katkıcıları (ODbL). Hava ve kar kalınlığı Open-Meteo (canlı, 10 dk'da bir). Açık pist/lift sayısı resmî rozetten gelir; kuyruk ve kapanma bilgisi kullanıcı bildirimidir.
      </T>
    </Screen>
  );
}
