import React from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import type { Lift, MapNode, Piste, Poi, Resort } from '../types';
import { formatClock, liftIsOpen, pisteIsOpen, poiOpen } from '../lib/hours';
import { difficultyLabel, FOOD_TYPES, poiMeta } from '../theme/colors';
import { useTheme } from '../state/AppContext';
import { Button, Row, StatusPill, T } from './ui';
import { nodeById } from '../lib/mapGeometry';

export const LIFT_TYPE: Record<Lift['type'], string> = { teleferik: 'Teleferik', gondol: 'Gondol', telesiyej: 'Telesiyej', teleski: 'Teleski' };

export function PisteDetail({ resort, piste, now }: { resort: Resort; piste: Piste; now: Date }) {
  const { diffColors } = useTheme();
  const open = pisteIsOpen(piste, resort, now);
  const from = nodeById(resort, piste.from);
  const to = nodeById(resort, piste.to);
  return (
    <View style={{ gap: 6 }}>
      <Row>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: diffColors[piste.difficulty] }} />
        <T bold size={22} style={{ flex: 1, textDecorationLine: open ? 'none' : 'line-through' }}>
          {piste.name}
        </T>
        <StatusPill state={open ? 'open' : 'closed'} />
      </Row>
      <T>
        {difficultyLabel[piste.difficulty]} · {(piste.lengthM / 1000).toFixed(1)} km · {from.alt - to.alt} m iniş
      </T>
      <T muted>
        {from.name} → {to.name}
      </T>
      {!open && <T style={{ color: '#C62828', fontWeight: '700' }}>{piste.closedReason ?? 'Çalışma saatleri dışında'}</T>}
      <T muted size={14}>Son güncelleme: {formatClock(piste.updatedAt)}</T>
    </View>
  );
}

export function LiftDetail({ resort, lift, now }: { resort: Resort; lift: Lift; now: Date }) {
  const open = liftIsOpen(lift, resort, now);
  const from = nodeById(resort, lift.from);
  const to = nodeById(resort, lift.to);
  return (
    <View style={{ gap: 6 }}>
      <Row>
        <T size={22}>🚡</T>
        <T bold size={22} style={{ flex: 1, textDecorationLine: open ? 'none' : 'line-through' }}>
          {lift.name}
        </T>
        <StatusPill state={open ? 'open' : 'closed'} />
      </Row>
      <T>
        {LIFT_TYPE[lift.type]} · {(lift.lengthM / 1000).toFixed(1)} km · {lift.rideMin} dk yolculuk
      </T>
      <T muted>
        {from.name} ({from.alt} m) → {to.name} ({to.alt} m)
      </T>
      {open ? (
        <T bold>{typeof lift.queueMin === 'number' ? `⏱️ Kuyruk: ${lift.queueMin} dk` : '⏱️ Kuyruk bilgisi yok'}</T>
      ) : (
        <T style={{ color: '#C62828', fontWeight: '700' }}>{lift.closedReason ?? `Çalışma saatleri: ${resort.liftOpen} – ${resort.liftClose}${resort.hoursEstimated ? ' (genel sezon saati)' : ''}`}</T>
      )}
      {lift.downhillRide && <T muted size={14}>Bu hatla aşağı da inilebilir.</T>}
      <T muted size={14}>Hat: OpenStreetMap{lift.osmId ? ` #${lift.osmId}` : ''}</T>
    </View>
  );
}

const CROWD: Record<NonNullable<Poi['crowd']>, { t: string; c: string }> = {
  sakin: { t: 'Şu an sakin', c: '#0E8A3E' },
  normal: { t: 'Normal yoğunluk', c: '#E06A00' },
  kalabalik: { t: 'Şu an kalabalık', c: '#C62828' },
};

export function PoiDetail({ poi, now, onRoute, onMeet }: { poi: Poi; now: Date; onRoute?: () => void; onMeet?: () => void }) {
  const { c } = useTheme();
  const meta = poiMeta[poi.type];
  const info = poiOpen(poi, now);
  const isFood = FOOD_TYPES.includes(poi.type);
  return (
    <View style={{ gap: 8 }}>
      <Row>
        <T size={26}>{meta.icon}</T>
        <View style={{ flex: 1 }}>
          <T bold size={22}>{poi.name}</T>
          <T muted size={14}>
            {meta.label}
            {poi.priceLevel ? ' · ' + '₺'.repeat(poi.priceLevel) : ''}
            {poi.rating ? ` · ⭐ ${poi.rating.toFixed(1)}` : ''}
          </T>
        </View>
        {poi.hours && <StatusPill state={info.state} label={info.state === 'closing_soon' ? 'Yakında kapanıyor' : info.state === 'open' ? 'Açık' : 'Kapalı'} />}
      </Row>
      {poi.hours ? (
        <T>
          🕘 Bugün: {info.todayHours ?? 'kapalı'} {info.state !== 'open' ? `· ${info.label}` : ''}
        </T>
      ) : (
        isFood && <T muted>🕘 Çalışma saati bilgisi yok (OpenStreetMap'te girilmemiş)</T>
      )}
      {poi.crowd && isFood && <T style={{ color: CROWD[poi.crowd].c, fontWeight: '800' }}>👥 {CROWD[poi.crowd].t}</T>}
      {poi.photos && poi.photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {poi.photos.map((u) => (
            <Image key={u} source={{ uri: u }} style={{ width: 180, height: 110, borderRadius: 12, backgroundColor: c.surfaceAlt }} accessibilityLabel={`${poi.name} fotoğrafı`} />
          ))}
        </ScrollView>
      )}
      {poi.menu && (
        <View style={{ gap: 2 }}>
          <T bold>Menüden örnekler</T>
          {poi.menu.map((m) => (
            <Row key={m.name} style={{ justifyContent: 'space-between' }}>
              <T>{m.name}</T>
              <T bold>{m.price} ₺</T>
            </Row>
          ))}
        </View>
      )}
      {poi.reviews && (
        <View style={{ gap: 6 }}>
          <T bold>Yorumlar</T>
          {poi.reviews.map((r, i) => (
            <View key={i} style={{ backgroundColor: c.surfaceAlt, borderRadius: 12, padding: 10 }}>
              <T bold size={14}>
                {r.user} · {'⭐'.repeat(r.rating)}
              </T>
              <T size={15}>{r.text}</T>
            </View>
          ))}
        </View>
      )}
      {poi.website && <Button small variant="secondary" icon="🌐" title="Web sitesi" onPress={() => Linking.openURL(poi.website!.startsWith('http') ? poi.website! : `https://${poi.website}`)} />}
      {poi.phone && <Button small variant="danger" icon="📞" title={`Ara: ${poi.phone}`} onPress={() => Linking.openURL(`tel:${poi.phone}`)} />}
      <Row>
        {onRoute && <Button small icon="🧭" title="Buraya rota" onPress={onRoute} style={{ flex: 1 }} />}
        {onMeet && <Button small variant="secondary" icon="📍" title="Burada buluşalım" onPress={onMeet} style={{ flex: 1 }} />}
      </Row>
    </View>
  );
}

export function NodeDetail({ node, onRoute, onMeet }: { node: MapNode; onRoute?: () => void; onMeet?: () => void }) {
  const kind = { base: 'Etek istasyonu', station: 'İstasyon', summit: 'Zirve', junction: 'Kavşak' }[node.kind];
  return (
    <View style={{ gap: 6 }}>
      <Row>
        <T size={24}>{node.kind === 'summit' ? '🏔️' : '🚉'}</T>
        <T bold size={22} style={{ flex: 1 }}>{node.name}</T>
      </Row>
      <T>
        {kind} · {node.alt} m
      </T>
      <Row>
        {onRoute && <Button small icon="🧭" title="Buraya rota" onPress={onRoute} style={{ flex: 1 }} />}
        {onMeet && <Button small variant="secondary" icon="📍" title="Burada buluşalım" onPress={onMeet} style={{ flex: 1 }} />}
      </Row>
    </View>
  );
}
