import React, { useRef, useState } from 'react';
import { Platform, useWindowDimensions, View, type HostInstance } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort } from '../../data/resorts';
import { Button, Card, EmptyState, H2, Row, Screen, Stat, T } from '../../components/ui';
import { ResortMap } from '../../components/ResortMap';
import { dayTracks } from '../../lib/dayTotals';
import { formatClock, formatDuration } from '../../lib/hours';
import { difficultyShort } from '../../theme/colors';
import { askConfirm, showAlert } from '../../lib/dialog';

export default function GunOzeti() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { skiDays, deleteSkiDay, profile } = useApp();
  const { c, diffColors } = useTheme();
  const { width } = useWindowDimensions();
  const shotRef = useRef<HostInstance>(null);
  const [sharing, setSharing] = useState(false);
  const day = skiDays.find((d) => d.id === id);
  if (!day)
    return (
      <Screen edges={[]}>
        <EmptyState icon="🤷" title="Gün bulunamadı" />
      </Screen>
    );
  const resort = getResort(day.resortId);
  const dateLabel = new Date(day.startedAt).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const runs = day.segments.filter((s) => s.kind === 'run');
  const lifts = day.segments.filter((s) => s.kind === 'lift');
  const mapSize = width - 32;

  const share = async () => {
    if (Platform.OS === 'web') return showAlert('Paylaşım', 'Özet görseli paylaşımı telefonda çalışır.');
    setSharing(true);
    try {
      const uri = await captureRef(shotRef as unknown as Parameters<typeof captureRef>[0], { format: 'png', quality: 0.95 });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Kayak günümü paylaş' });
    } catch (e) {
      showAlert('Paylaşılamadı', (e as Error).message);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: 'Gün Özeti' }} />
      {/* Paylaşılabilir özet görseli */}
      <View ref={shotRef} collapsable={false} style={{ backgroundColor: c.bg, gap: 12, padding: 2 }}>
        <View>
          <T bold size={24}>⛷️ {resort.name}</T>
          <T muted>{dateLabel} · {formatClock(day.startedAt)}–{formatClock(day.endedAt)}{profile ? ` · ${profile.name}` : ''}</T>
        </View>
        <View style={{ borderRadius: 18, overflow: 'hidden', borderWidth: 1.5, borderColor: c.border }}>
          <ResortMap resort={resort} now={new Date(new Date(day.startedAt).setHours(12, 0, 0, 0))} size={mapSize} tracks={dayTracks(resort, day)} showLabels={false} />
        </View>
        <Row gap={16}>
          <Row gap={6}><View style={{ width: 26, height: 6, borderRadius: 3, backgroundColor: '#1E88E5' }} /><T size={14}>İniş</T></Row>
          <Row gap={6}><View style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: '#8A9AA6' }} /><T size={14}>Lift</T></Row>
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat icon="📏" label="Mesafe" value={day.distanceKm.toFixed(1)} unit="km" />
          <Stat icon="🚀" label="En yüksek hız" value={day.maxSpeedKmh} unit="km/sa" />
          <Stat icon="⛷️" label="İniş" value={day.runs} />
          <Stat icon="📉" label="İrtifa kaybı" value={day.verticalDropM.toLocaleString('tr-TR')} unit="m" />
          <Stat icon="⏱️" label="Süre" value={formatDuration(day.durationMin)} />
          <Stat icon="〰️" label="Ort. iniş hızı" value={day.avgSpeedKmh} unit="km/sa" />
        </View>
        <T bold muted size={13} style={{ textAlign: 'right' }}>KarRota 🏔️</T>
      </View>

      <Button icon="📤" title="Özeti paylaş" onPress={share} loading={sharing} />

      <H2>İnişler ({runs.length}) · Lift ({lifts.length})</H2>
      <Card>
        {day.segments.map((s, i) => (
          <Row key={i} style={{ minHeight: 40 }}>
            <View style={{ width: 16, height: 16, borderRadius: s.kind === 'run' ? 8 : 3, backgroundColor: s.kind === 'run' ? (s.difficulty ? diffColors[s.difficulty] : '#1E88E5') : c.closed }} />
            <View style={{ flex: 1 }}>
              <T bold>{s.kind === 'run' ? '⛷️' : '🚡'} {s.pisteName ?? (s.kind === 'run' ? 'İniş' : 'Lift')}</T>
              <T muted size={14}>
                {s.kind === 'run' ? `${Math.abs(s.altChange)} m iniş · ${(s.distanceM / 1000).toFixed(2)} km · maks ${Math.round(s.maxSpeedKmh)} km/sa` : `${s.altChange} m çıkış`}
                {s.difficulty ? ` · ${difficultyShort[s.difficulty]}` : ''}
              </T>
            </View>
          </Row>
        ))}
      </Card>
      <Button
        variant="secondary"
        icon="🗑️"
        title="Bu günü sil"
        onPress={async () => {
          if (!(await askConfirm('Silinsin mi?', 'Bu kayak günü kalıcı olarak silinecek.', 'Sil', true))) return;
          deleteSkiDay(day.id);
          router.back();
        }}
      />
    </Screen>
  );
}
