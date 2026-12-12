import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort } from '../../data/resorts';
import { Button, Card, EmptyState, H1, H2, Row, Screen, Segmented, Stat, T } from '../../components/ui';
import { ResortMap } from '../../components/ResortMap';
import { useTracking } from '../../hooks/useTracking';
import { useNow } from '../../hooks/useNow';
import { dayTracks, seasonLabel, startOfSeason, startOfWeek, totals } from '../../lib/dayTotals';
import { formatDuration } from '../../lib/hours';
import { backend, type LeaderEntry } from '../../services/backend';
import { difficultyShort } from '../../theme/colors';
import { askConfirm, showAlert } from '../../lib/dialog';

type Board = 'speed' | 'km' | 'runs';

export default function TakipScreen() {
  const { settings, skiDays, addSkiDay, profile } = useApp();
  const { c, diffColors } = useTheme();
  const { width } = useWindowDimensions();
  const now = useNow();
  const resort = getResort(settings.selectedResortId);
  const { active, points, segments, stats, start, finish } = useTracking(settings.batterySaver);
  const [busy, setBusy] = useState(false);
  const [board, setBoard] = useState<Board>('km');
  const [leaders, setLeaders] = useState<LeaderEntry[]>([]);

  const season = skiDays.filter((d) => d.startedAt >= startOfSeason(now));
  const week = skiDays.filter((d) => d.startedAt >= startOfWeek(now));
  const tSeason = totals(season);
  const tWeek = totals(week);

  useEffect(() => {
    if (!profile) return;
    backend.publishStats(profile, { maxSpeedKmh: tSeason.maxSpeedKmh, distanceKm: tSeason.distanceKm, runs: tSeason.runs }).then(() => backend.getLeaderboard(profile).then(setLeaders));
  }, [profile, tSeason.maxSpeedKmh, tSeason.distanceKm, tSeason.runs]);

  const onStart = async (demo = false) => {
    setBusy(true);
    try {
      await start(resort.id, demo);
    } catch (e) {
      showAlert('Kayıt başlatılamadı', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onFinish = async () => {
    if (!(await askConfirm('Günü bitir', 'Kaydı durdurup gün özetini oluşturalım mı?', 'Bitir', true))) return;
    setBusy(true);
    const day = await finish();
    setBusy(false);
    if (!day) return showAlert('Kayıt kısa', 'Gün özeti için yeterli konum kaydı yok.');
    addSkiDay(day);
    router.push(`/gun/${day.id}`);
  };

  const activeResort = active ? getResort(active.resortId) : resort;
  const lastSeg = segments[segments.length - 1];
  const sorted = [...leaders].sort((a, b) => (board === 'speed' ? b.maxSpeedKmh - a.maxSpeedKmh : board === 'km' ? b.distanceKm - a.distanceKm : b.runs - a.runs));

  return (
    <Screen>
      <H1>Kayak Takibi</H1>
      {!active ? (
        <>
          <Card>
            <T muted>Merkez: <T bold>{resort.name}</T> (Harita sekmesinden değiştir)</T>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kaydı başlat"
              disabled={busy}
              onPress={() => onStart(false)}
              style={({ pressed }) => ({ height: 130, borderRadius: 28, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center', opacity: pressed || busy ? 0.75 : 1 })}
            >
              <T bold size={44} style={{ color: '#fff' }}>▶ Başlat</T>
              <T bold style={{ color: '#fff' }}>GPS ile günü kaydet</T>
            </Pressable>
            <T muted size={14}>Kayıt arka planda devam eder; ekranı kilitleyebilirsin. {settings.batterySaver ? 'Pil tasarrufu modu açık: konum daha seyrek alınır.' : ''}</T>
            <Button variant="secondary" icon="🧪" title="Demo kayıt (merkezde değilsen)" onPress={() => onStart(true)} disabled={busy} />
          </Card>
        </>
      ) : (
        <>
          <Card style={{ borderColor: c.success, borderWidth: 2.5 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold style={{ color: c.success }}>● KAYIT · {activeResort.name}{active.mode === 'demo' ? ' (demo)' : active.mode === 'foreground' ? ' (ön planda)' : ''}</T>
              <T bold>{formatDuration(stats?.durationMin ?? 0)}</T>
            </Row>
            <View style={{ alignItems: 'center', paddingVertical: 6 }}>
              <T bold muted>Anlık hız</T>
              <T bold size={84} style={{ lineHeight: 92 }}>{stats?.currentSpeedKmh ?? 0}</T>
              <T bold muted size={18}>km/sa</T>
              <T bold size={18} style={{ marginTop: 6 }}>
                {stats?.state === 'lift' ? `🚡 Liftte${lastSeg?.pisteName ? ': ' + lastSeg.pisteName : ''}` : stats?.state === 'run' ? `⛷️ İnişte${lastSeg?.pisteName ? ': ' + lastSeg.pisteName : ''}` : '⏸️ Duraklama'}
              </T>
            </View>
          </Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Stat icon="📏" label="Mesafe" value={(stats?.distanceKm ?? 0).toFixed(1)} unit="km" />
            <Stat icon="🚀" label="En yüksek hız" value={stats?.maxSpeedKmh ?? 0} unit="km/sa" />
            <Stat icon="⛷️" label="İniş sayısı" value={stats?.runs ?? 0} />
            <Stat icon="📉" label="İrtifa kaybı" value={stats?.verticalDropM ?? 0} unit="m" />
          </View>
          {points.length > 2 && (
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <ResortMap resort={activeResort} now={now} size={width - 35} tracks={dayTracks(activeResort, { points, segments })} showLabels={false} />
            </Card>
          )}
          <Button variant="danger" icon="⏹" title="Bitir" onPress={onFinish} loading={busy} style={{ minHeight: 76 }} />
        </>
      )}

      <H2>Toplamlar</H2>
      <Row gap={10} style={{ alignItems: 'stretch' }}>
        <TotalsCard title="Bu hafta" t={tWeek} />
        <TotalsCard title={seasonLabel(now)} t={tSeason} />
      </Row>

      <H2>Geçmiş günler</H2>
      {skiDays.length === 0 ? (
        <EmptyState icon="🎿" title="Henüz kayıtlı gün yok" text="Başlat'a bas ya da demo kaydı deneyerek ilk gün özetini oluştur." />
      ) : (
        skiDays.slice(0, 20).map((d) => {
          const r = getResort(d.resortId);
          const best = d.segments.filter((s) => s.kind === 'run' && s.difficulty);
          return (
            <Card key={d.id} onPress={() => router.push(`/gun/${d.id}`)} accessibilityLabel={`${r.name} günü`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T bold size={17}>{new Date(d.startedAt).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</T>
                <T muted>{r.name}</T>
              </Row>
              <T>📏 {d.distanceKm.toFixed(1)} km · ⛷️ {d.runs} iniş · 🚀 {d.maxSpeedKmh} km/sa · 📉 {d.verticalDropM} m</T>
              <Row gap={4} style={{ flexWrap: 'wrap' }}>
                {best.slice(0, 8).map((s, i) => (
                  <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: diffColors[s.difficulty!] }} accessibilityLabel={difficultyShort[s.difficulty!]} />
                ))}
              </Row>
            </Card>
          );
        })
      )}

      <H2>🏆 Arkadaş sıralaması</H2>
      <Segmented<Board>
        value={board}
        onChange={setBoard}
        options={[
          { value: 'speed', label: 'En hızlı' },
          { value: 'km', label: 'En çok km' },
          { value: 'runs', label: 'En çok iniş' },
        ]}
      />
      <Card>
        {sorted.map((e, i) => (
          <Row key={e.uid} style={{ minHeight: 44, backgroundColor: e.isMe ? c.surfaceAlt : 'transparent', borderRadius: 10, paddingHorizontal: 6 }}>
            <T bold size={20} style={{ width: 36 }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</T>
            <T bold={e.isMe} style={{ flex: 1 }}>{e.name}</T>
            <T bold size={18}>{board === 'speed' ? `${Math.round(e.maxSpeedKmh)} km/sa` : board === 'km' ? `${e.distanceKm.toFixed(1)} km` : `${e.runs} iniş`}</T>
          </Row>
        ))}
        <T muted size={13}>{seasonLabel(now)} toplamları{backend.mode === 'local' ? ' · arkadaşlarla sıralama için Firebase gerekli' : ''}</T>
      </Card>
    </Screen>
  );
}

function TotalsCard({ title, t }: { title: string; t: ReturnType<typeof totals> }) {
  return (
    <Card style={{ flex: 1 }}>
      <T bold muted>{title}</T>
      <T bold size={26}>{t.distanceKm.toFixed(1)} km</T>
      <T>{t.days} gün · {t.runs} iniş</T>
      <T>📉 {t.verticalDropM.toLocaleString('tr-TR')} m</T>
      <T>🚀 {t.maxSpeedKmh} km/sa</T>
    </Card>
  );
}
