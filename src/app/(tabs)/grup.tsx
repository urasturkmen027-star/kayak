import React, { useMemo, useState } from 'react';
import { Pressable, Share, TextInput, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useApp, useLevel, useTheme } from '../../state/AppContext';
import { QUICK_MESSAGES, useGroup } from '../../state/GroupContext';
import { getResort } from '../../data/resorts';
import { Button, Card, Chip, ChipRow, EmptyState, H1, H2, Row, Screen, T, Toggle } from '../../components/ui';
import { ResortMap } from '../../components/ResortMap';
import { SelectModal } from '../../components/SelectModal';
import { RouteSummary } from '../../components/RoutePanels';
import { useNow } from '../../hooks/useNow';
import { useUserLocation } from '../../hooks/useUserLocation';
import { membersOnMap, STALE_MS } from '../../lib/members';
import { findRoute, summarizeSteps } from '../../lib/routing';
import { nearestNode } from '../../lib/mapGeometry';
import { formatClock, poiOpen, timeAgo } from '../../lib/hours';
import { FOOD_TYPES, poiMeta } from '../../theme/colors';
import { askConfirm, showAlert } from '../../lib/dialog';
import { backend } from '../../services/backend';
import type { RouteStep } from '../../types';

export default function GrupScreen() {
  const { profile, settings, updateSettings } = useApp();
  const { c } = useTheme();
  const level = useLevel();
  const now = useNow(15000);
  const { width } = useWindowDimensions();
  const g = useGroup();
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [text, setText] = useState('');
  const [meetPicker, setMeetPicker] = useState(false);
  const [shownRoute, setShownRoute] = useState<RouteStep[] | null>(null);

  const resort = getResort(g.group?.resortId ?? settings.selectedResortId);
  const { pos } = useUserLocation(resort, !!g.group, settings.batterySaver);

  const meetingRoute = useMemo(() => {
    if (!g.group?.meeting || !pos) return null;
    const from = nearestNode(resort, pos.x, pos.y).id;
    return findRoute(resort, from, g.group.meeting.nodeId, { level, now });
  }, [g.group?.meeting, pos, resort, level, now]);

  if (!g.code || !g.group) {
    return (
      <Screen>
        <H1>Grup</H1>
        <T muted>Arkadaşlarınla grup kur, haritada birbirinizi canlı görün, hızlı mesajlaşın ve buluşma noktası belirleyin.</T>
        <Card>
          <H2>👥 Yeni grup kur</H2>
          <TextInput value={name} onChangeText={setName} placeholder="Grup adı (ör. Cumartesi Ekibi)" placeholderTextColor={c.textMuted} style={inputStyle(c)} />
          <Button
            icon="➕"
            title="Grup kur"
            onPress={async () => {
              const code = await g.create(name);
              showAlert('Grup kuruldu', `Davet kodu: ${code}\nBu kodu arkadaşlarınla paylaş.`);
            }}
          />
        </Card>
        <Card>
          <H2>🔑 Koda katıl</H2>
          <TextInput
            value={joinCode}
            onChangeText={(t) => setJoinCode(t.replace(/\D/g, '').slice(0, 6))}
            placeholder="6 haneli kod"
            placeholderTextColor={c.textMuted}
            keyboardType="number-pad"
            maxLength={6}
            style={[inputStyle(c), { fontSize: 30, letterSpacing: 10, textAlign: 'center', fontWeight: '900' }]}
          />
          <Button
            icon="🚪"
            title="Katıl"
            disabled={joinCode.length !== 6}
            onPress={async () => {
              const ok = await g.join(joinCode);
              if (!ok) showAlert('Grup bulunamadı', backend.mode === 'local' ? 'Kodu kontrol et. Başka telefonlardaki gruplara katılmak için uygulamada Firebase kurulu olmalı.' : 'Kodu kontrol et.');
            }}
          />
        </Card>
      </Screen>
    );
  }

  const group = g.group;
  const members = membersOnMap(resort, group.members, profile?.uid);
  const helpers = group.members.filter((m) => m.needsHelp && m.uid !== profile?.uid);
  const myHelp = g.me?.needsHelp;
  const meetingPlaces = [
    ...resort.map.pois.filter((p) => FOOD_TYPES.includes(p.type) || p.type === 'gise' || p.type === 'kiralama').map((p) => ({ key: p.id, label: p.name, icon: poiMeta[p.type].icon, sub: FOOD_TYPES.includes(p.type) ? poiOpen(p, now).label : poiMeta[p.type].label })),
    ...resort.map.nodes.filter((n) => n.kind !== 'junction').map((n) => ({ key: n.id, label: n.name, icon: n.kind === 'summit' ? '🏔️' : '🚉', sub: `${n.alt} m` })),
  ];

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <H1>{group.name}</H1>
          <T muted>{resort.name} · {group.members.length} üye</T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Davet kodu ${group.code}, paylaş`}
          onPress={() => Share.share({ message: `KarRota grubuma katıl! Kod: ${group.code}` })}
          style={{ backgroundColor: c.primary, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' }}
        >
          <T bold size={12} style={{ color: c.primaryText }}>DAVET KODU</T>
          <T bold size={24} style={{ color: c.primaryText, letterSpacing: 3 }}>{group.code}</T>
        </Pressable>
      </Row>

      {/* Acil durum */}
      {helpers.map((m) => (
        <View key={m.uid} style={{ backgroundColor: '#C62828', borderRadius: 18, padding: 16, gap: 4 }} accessibilityRole="alert">
          <T bold size={22} style={{ color: '#fff' }}>🆘 {m.name} yardım istiyor!</T>
          <T style={{ color: '#fff' }}>Konumu haritada kırmızıyla işaretli · {timeAgo(m.updatedAt)}</T>
          <T style={{ color: '#fff' }}>Acil durumda 112'yi ara. Kayak devriyesi orta istasyonda.</T>
        </View>
      ))}

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <ResortMap
          resort={resort}
          now={now}
          size={width - 35}
          members={members}
          userPos={pos}
          meeting={group.meeting ? { x: group.meeting.x, y: group.meeting.y, label: group.meeting.label } : null}
          highlight={shownRoute ?? meetingRoute?.steps}
          showLabels={false}
          poiFilter={new Set(['restoran', 'kafe', 'bufe'])}
        />
      </Card>

      {group.meeting && (
        <Card style={{ borderColor: '#E91E63', borderWidth: 2.5 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T bold size={18}>📍 Buluşma: {group.meeting.label}</T>
            <Button small variant="ghost" title="Kaldır" onPress={() => g.setMeeting(null)} />
          </Row>
          <T muted size={14}>{group.meeting.setBy} belirledi · {formatClock(group.meeting.createdAt)}</T>
          {meetingRoute ? <RouteSummary resort={resort} result={meetingRoute} now={now} /> : <T muted>Oraya seviyene uygun açık rota bulunamadı (zaten oradaysan sorun yok).</T>}
        </Card>
      )}

      {/* Üyeler */}
      <Card>
        <T bold>Üyeler</T>
        {group.members.map((m) => (
          <Row key={m.uid} style={{ minHeight: 48 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: m.needsHelp ? '#C62828' : m.color, alignItems: 'center', justifyContent: 'center' }}>
              <T bold style={{ color: '#fff' }}>{m.name.slice(0, 1)}</T>
            </View>
            <View style={{ flex: 1 }}>
              <T bold>{m.name}{m.uid === profile?.uid ? ' (sen)' : ''}{m.needsHelp ? ' · 🆘' : ''}</T>
              <T muted size={13}>
                {m.sharing ? `Son güncelleme ${formatClock(m.updatedAt)} (${timeAgo(m.updatedAt)})` : 'Konum paylaşımı kapalı'}
                {m.battery != null ? ` · 🔋 %${m.battery}` : ''}
                {m.sharing && Date.now() - m.updatedAt > STALE_MS ? ' · eski' : ''}
              </T>
            </View>
          </Row>
        ))}
      </Card>

      {/* Hızlı mesajlar */}
      <H2>Hızlı mesaj</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {QUICK_MESSAGES.filter((q) => q !== 'Yardım lazım').map((q) => (
          <Pressable key={q} accessibilityRole="button" onPress={() => g.send(q, true)} style={({ pressed }) => ({ minHeight: 58, flexGrow: 1, flexBasis: '45%', borderRadius: 16, backgroundColor: c.surfaceAlt, borderWidth: 1.5, borderColor: c.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <T bold>{q}</T>
          </Pressable>
        ))}
      </View>
      {myHelp ? (
        <Button variant="success" icon="✅" title="İyiyim, yardım isteğini kapat" onPress={g.cancelHelp} style={{ minHeight: 70 }} />
      ) : (
        <Button
          variant="danger"
          icon="🆘"
          title="Yardım lazım"
          style={{ minHeight: 70 }}
          onPress={async () => {
            if (await askConfirm('Yardım iste', 'Tüm gruba acil bildirim gidecek ve konumun kırmızıyla işaretlenecek.', 'Gönder', true)) g.askHelp();
          }}
        />
      )}

      <Card>
        <T bold>Mesajlar</T>
        <View style={{ gap: 6 }}>
          {group.messages.slice(-12).map((m) => {
            const mine = m.uid === profile?.uid;
            const sys = m.uid === 'system';
            return (
              <View key={m.id} style={{ alignSelf: sys ? 'center' : mine ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: m.help ? '#C62828' : sys ? 'transparent' : mine ? c.primary : c.surfaceAlt, borderRadius: 14, padding: sys ? 2 : 10 }}>
                {!sys && !mine && <T bold size={13} style={{ color: m.help ? '#fff' : c.textMuted }}>{m.name}</T>}
                <T size={sys ? 13 : 16} muted={sys} style={!sys ? { color: m.help || mine ? '#fff' : c.text, fontWeight: m.help ? '800' : '500' } : undefined}>{m.help ? '🆘 ' : ''}{m.text}</T>
                {!sys && <T size={11} style={{ color: m.help || mine ? '#ffffffcc' : c.textMuted }}>{formatClock(m.createdAt)}</T>}
              </View>
            );
          })}
        </View>
        <Row gap={8}>
          <TextInput value={text} onChangeText={setText} placeholder="Kısa mesaj yaz…" placeholderTextColor={c.textMuted} maxLength={140} style={[inputStyle(c), { flex: 1, minWidth: 0, width: 10 }]} onSubmitEditing={() => { g.send(text); setText(''); }} returnKeyType="send" />
          <Button small title="Gönder" style={{ minHeight: 56 }} onPress={() => { g.send(text); setText(''); }} disabled={!text.trim()} />
        </Row>
      </Card>

      {/* Buluşma noktası */}
      <Button icon="📍" title="Buluşma noktası seç" variant="secondary" onPress={() => setMeetPicker(true)} />
      <T muted size={14}>İpucu: Harita sekmesinde bir restorana dokunup “Burada buluşalım” da diyebilirsin.</T>

      {(group.sharedRoutes?.length ?? 0) > 0 && (
        <Card>
          <T bold>🧭 Paylaşılan rotalar</T>
          {group.sharedRoutes!.map((r) => {
            const sum = summarizeSteps(resort, r.steps, level, undefined, now);
            return (
              <Row key={r.id}>
                <View style={{ flex: 1 }}>
                  <T bold>{r.name}</T>
                  <T muted size={13}>{sum.runs} iniş · {(sum.distanceM / 1000).toFixed(1)} km · ~{sum.durationMin} dk</T>
                </View>
                <Button small title={shownRoute === r.steps ? 'Gizle' : 'Göster'} onPress={() => setShownRoute(shownRoute === r.steps ? null : r.steps)} />
              </Row>
            );
          })}
        </Card>
      )}

      <Card>
        <Toggle label="Konumumu paylaş" description="Kapalıyken grup seni haritada görmez." value={settings.locationSharing} onChange={g.setSharing} />
        <Toggle label="Pil tasarrufu modu" description="Konum 1 dakikada bir güncellenir, takip daha seyrek ölçer." value={settings.batterySaver} onChange={(v) => updateSettings({ batterySaver: v })} />
      </Card>
      <Row gap={8}>
        <Button variant="secondary" icon="🗺️" title="Haritada aç" onPress={() => { updateSettings({ selectedResortId: resort.id }); router.navigate('/harita'); }} style={{ flex: 1 }} />
        <Button
          variant="secondary"
          icon="🚪"
          title="Gruptan çık"
          onPress={async () => {
            if (await askConfirm('Gruptan çık', 'Gruptan ayrılmak istediğine emin misin?', 'Çık', true)) g.leave();
          }}
          style={{ flex: 1 }}
        />
      </Row>

      <SelectModal
        visible={meetPicker}
        title="Buluşma noktası"
        items={meetingPlaces}
        onClose={() => setMeetPicker(false)}
        onSelect={(key) => {
          const poi = resort.map.pois.find((p) => p.id === key);
          const node = resort.map.nodes.find((n) => n.id === key);
          if (poi) g.setMeeting({ x: poi.x, y: poi.y, nodeId: poi.nodeId, label: poi.name });
          else if (node) g.setMeeting({ x: node.x, y: node.y, nodeId: node.id, label: node.name });
        }}
      />
      {g.group.members.length <= 1 && <EmptyState icon="📨" title="Arkadaşlarını davet et" text={`Kodu paylaş: ${group.code}`} />}
      <ChipRow>
        <Chip label={`Kod: ${group.code}`} icon="📋" onPress={() => Share.share({ message: `KarRota grubuma katıl! Kod: ${group.code}` })} />
      </ChipRow>
    </Screen>
  );
}

const inputStyle = (c: { border: string; text: string; surface: string }) => ({ minHeight: 56, borderWidth: 1.5, borderColor: c.border, borderRadius: 14, paddingHorizontal: 14, fontSize: 18, color: c.text, backgroundColor: c.surface });
