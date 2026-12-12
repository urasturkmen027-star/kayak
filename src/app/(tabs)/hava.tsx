import React from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useApp, useTheme } from '../../state/AppContext';
import { getResort, RESORTS } from '../../data/resorts';
import { Card, Chip, ChipRow, H1, H2, Row, Screen, T } from '../../components/ui';
import { ScoreBadge, WarningCard } from '../../components/WeatherParts';
import { useResortWeather } from '../../hooks/useResortWeather';
import { clothingAdvice, weatherIcon, weatherText, type AltitudeWeather } from '../../lib/weather';
import { windDirectionLabel } from '../../lib/geo';
import { formatClock, formatDuration, minutesUntilPistesClose } from '../../lib/hours';
import { useNow } from '../../hooks/useNow';
import { ResortHero } from '../../components/ResortHero';

const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export default function HavaScreen() {
  const { settings, updateSettings } = useApp();
  const { c } = useTheme();
  const now = useNow();
  const resort = getResort(settings.selectedResortId);
  const { data, loading, refresh } = useResortWeather(resort);
  const isFav = settings.favoriteResortId === resort.id;

  const today = data?.summit.daily[0];
  const closeMin = minutesUntilPistesClose(resort, now);
  const uvMax = Math.max(today?.uvMax ?? 0, ...(data?.summit.hourly.map((h) => h.uv) ?? [0]));
  const cur = data?.summit.current;
  const snowingNow = cur ? (cur.code >= 71 && cur.code <= 86) : false;

  return (
    <Screen refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Dağ Havası</H1>
        <Chip icon={isFav ? '⭐' : '☆'} label={isFav ? 'Favori' : 'Favori yap'} active={isFav} onPress={() => updateSettings({ favoriteResortId: resort.id })} color="#F9A825" />
      </Row>
      <ChipRow>
        {RESORTS.map((r) => (
          <Chip key={r.id} label={r.name} active={r.id === resort.id} onPress={() => updateSettings({ selectedResortId: r.id })} />
        ))}
      </ChipRow>

      <ResortHero resort={resort} weather={data} kicker="Canlı dağ havası" />

      {data?.sample && (
        <Card style={{ borderColor: c.warning }}>
          <T bold style={{ color: c.warning }}>📴 İnternet yok: örnek hava verisi gösteriliyor</T>
          <T muted size={14}>Bağlantı gelince Open-Meteo'dan güncel veri çekilir. Aşağı çekerek yenile.</T>
        </Card>
      )}

      {data?.warnings.map((w) => <WarningCard key={w.kind} w={w} />)}

      {data && (
        <>
          <Row gap={10} style={{ alignItems: 'stretch' }}>
            <AltitudeCard title="Zirve" w={data.summit} />
            <AltitudeCard title="Etek" w={data.base} />
          </Row>

          <Card>
            <H2>Şu an (zirve)</H2>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
              <Detail label="Hissedilen" value={`${Math.round(data.summit.current.feels)}°C`} />
              <Detail label="Rüzgâr" value={`${Math.round(data.summit.current.wind)} km/sa ${windDirectionLabel(data.summit.current.windDir)}`} />
              <Detail label="Hamle" value={`${Math.round(data.summit.current.gusts)} km/sa`} />
              <Detail label="Nem" value={`%${Math.round(data.summit.current.humidity)}`} />
              <Detail label="Görüş" value={data.summit.current.visibility >= 10000 ? '10+ km' : `${(data.summit.current.visibility / 1000).toFixed(1)} km`} />
              <Detail label="Bulut" value={`%${Math.round(data.summit.current.cloud)}`} />
            </View>
            <T muted size={13}>Kaynak: Open-Meteo · {formatClock(data.fetchedAt)} (10 dk'da bir otomatik yenilenir) · Zirve {resort.summitAlt} m, etek {resort.baseAlt} m</T>
          </Card>

          {today && (
            <Card style={{ borderColor: '#0E8A3E' }}>
              <Row>
                <ScoreBadge score={today.score} size={70} />
                <View style={{ flex: 1 }}>
                  <T bold size={18}>Bugünün kayak günü puanı</T>
                  <T size={17}>{today.comment}</T>
                </View>
              </Row>
              {data.overnightSnowCm > 0 && <T bold style={{ color: c.primary }}>❄️ Gece {Math.round(data.overnightSnowCm)} cm taze kar yağdı (son 24 saat: {Math.round(data.last24hSnowCm)} cm)</T>}
            </Card>
          )}

          <Row gap={10}>
            <Card style={{ flex: 1 }}>
              <T bold>🌅 Gün doğumu</T>
              <T size={22} bold>{today ? today.sunrise.slice(11, 16) : '--'}</T>
              <T bold>🌇 Gün batımı</T>
              <T size={22} bold>{today ? today.sunset.slice(11, 16) : '--'}</T>
            </Card>
            <Card style={{ flex: 1 }}>
              <T bold>⏳ Pistlerin kapanmasına</T>
              <T size={26} bold style={{ color: closeMin > 60 ? c.success : closeMin > 0 ? c.warning : c.danger }}>{closeMin > 0 ? formatDuration(closeMin) : 'Kapandı'}</T>
              <T muted size={14}>Liftler {resort.liftOpen} – {resort.liftClose}</T>
            </Card>
          </Row>

          {uvMax >= 6 && (
            <Card style={{ borderColor: '#F9A825', backgroundColor: '#FFF8E1' }}>
              <T bold size={18} style={{ color: '#5D4037' }}>😎 UV indeksi yüksek ({Math.round(uvMax)})</T>
              <T style={{ color: '#5D4037' }}>Güneş gözlüğü ve güneş kremi kullan. Kar, güneş ışığını neredeyse iki kat yansıtır.</T>
            </Card>
          )}

          <H2>Saatlik (24 saat)</H2>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {data.summit.hourly.map((h) => {
              const snow = h.snowCm > 0;
              return (
                <View key={h.time} style={{ width: 78, padding: 10, borderRadius: 16, alignItems: 'center', gap: 2, backgroundColor: snow ? c.primary : c.surface, borderWidth: 1.5, borderColor: snow ? c.primary : c.border }}>
                  <T bold size={14} style={{ color: snow ? c.primaryText : c.textMuted }}>{h.time.slice(11, 16)}</T>
                  <T size={26}>{weatherIcon(h.code)}</T>
                  <T bold size={18} style={{ color: snow ? c.primaryText : c.text }}>{Math.round(h.temp)}°</T>
                  {snow ? <T bold size={14} style={{ color: c.primaryText }}>❄️ {h.snowCm.toFixed(1)} cm</T> : <T size={13} muted>💨 {Math.round(h.wind)}</T>}
                </View>
              );
            })}
          </ScrollView>

          <H2>7 günlük tahmin</H2>
          <View style={{ gap: 8 }}>
            {data.summit.daily.map((d, i) => {
              const date = new Date(d.date + 'T12:00:00');
              return (
                <Card key={d.date} style={{ paddingVertical: 12, borderColor: d.snowCm >= 5 ? c.primary : c.border, borderWidth: d.snowCm >= 5 ? 2.5 : 1.5 }}>
                  <Row>
                    <View style={{ width: 54 }}>
                      <T bold>{i === 0 ? 'Bugün' : DAYS[date.getDay()]}</T>
                      <T muted size={13}>{d.date.slice(8, 10)}.{d.date.slice(5, 7)}</T>
                    </View>
                    <T size={30}>{weatherIcon(d.code)}</T>
                    <View style={{ flex: 1 }}>
                      <T bold>{Math.round(d.tMax)}° / {Math.round(d.tMin)}°</T>
                      <T size={14} muted>💨 {Math.round(d.windMax)} km/sa (hamle {Math.round(d.gustMax)})</T>
                      {d.snowCm > 0 && <T bold size={15} style={{ color: c.primary }}>❄️ {Math.round(d.snowCm)} cm kar</T>}
                    </View>
                    <ScoreBadge score={d.score} />
                  </Row>
                  <T size={14}>{d.comment}</T>
                </Card>
              );
            })}
          </View>

          {cur && (
            <Card>
              <H2>👕 Ne giymeliyim?</H2>
              <T muted size={14}>Zirvede hissedilen {Math.round(cur.feels)}°C, rüzgâr {Math.round(cur.wind)} km/sa</T>
              {clothingAdvice(cur.feels, cur.wind, snowingNow).map((x) => (
                <View key={x.layer} style={{ gap: 2 }}>
                  <T bold>{x.layer}</T>
                  <T>{x.items}</T>
                </View>
              ))}
            </Card>
          )}

          <Card>
            <T bold>📱 Ana ekran widget'ı</T>
            <T muted size={14}>Favori merkezin ({getResort(settings.favoriteResortId).name}) sıcaklık, taze kar ve kayak puanı ana ekran widget'ında gösterilir. iPhone'da ana ekrana uzun bas → “+” → KarRota.</T>
          </Card>
        </>
      )}
    </Screen>
  );
}

function AltitudeCard({ title, w }: { title: string; w: AltitudeWeather }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center' }}>
      <T bold muted>{title} · {Math.round(w.elevation)} m</T>
      <T size={40}>{weatherIcon(w.current.code, w.current.isDay)}</T>
      <T bold size={36}>{Math.round(w.current.temp)}°</T>
      <T size={14} style={{ textAlign: 'center' }}>{weatherText(w.current.code)}</T>
      <T muted size={14}>Hissedilen {Math.round(w.current.feels)}°</T>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: '50%' }}>
      <T muted size={14} bold>{label}</T>
      <T bold size={18}>{value}</T>
    </View>
  );
}
