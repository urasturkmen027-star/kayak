import React from 'react';
import { TextInput, View } from 'react-native';
import type { Difficulty, Level, Resort, RouteStep, SavedRoute } from '../types';
import { allowedDifficulties, LEVEL_LABEL, LEVEL_MAX, stepLabel, type RouteResult, DIFFICULTY_ORDER } from '../lib/routing';
import { formatDuration, poiOpen } from '../lib/hours';
import { difficultyShort, poiMeta } from '../theme/colors';
import { useTheme } from '../state/AppContext';
import { Button, Chip, ChipRow, Row, T } from './ui';

export interface Place {
  key: string;
  label: string;
  nodeId: string;
  x: number;
  y: number;
  icon: string;
}

const LIMITS: { value: Difficulty; label: string }[] = [
  { value: 'green', label: 'Sadece yeşil' },
  { value: 'blue', label: 'Yeşil + mavi' },
  { value: 'red', label: 'Kırmızıya kadar' },
  { value: 'black', label: 'Hepsi' },
];

export function RouteSummary({ resort, result, now }: { resort: Resort; result: RouteResult; now: Date }) {
  const { c, diffColors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ flexWrap: 'wrap' }} gap={14}>
        <T bold size={18}>⏱️ {formatDuration(result.durationMin)}</T>
        <T bold size={18}>📏 {(result.distanceM / 1000).toFixed(1)} km</T>
        <T bold size={18}>⛷️ {result.runs} iniş</T>
        <T bold size={18}>🚡 {result.lifts.length} lift</T>
      </Row>
      <View style={{ gap: 4 }}>
        {result.steps.map((s, i) => {
          const p = s.kind === 'piste' ? resort.map.pistes.find((x) => x.id === s.id) : null;
          return (
            <Row key={i} gap={8}>
              <View style={{ width: 14, height: 14, borderRadius: s.kind === 'piste' ? 7 : 2, backgroundColor: p ? diffColors[p.difficulty] : c.text }} />
              <T size={15}>
                {i + 1}. {s.kind === 'piste' ? '⛷️' : '🚡'} {stepLabel(resort, s)}
                {p ? ` (${difficultyShort[p.difficulty]})` : ''}
              </T>
            </Row>
          );
        })}
      </View>
      {result.foodOnRoute.length > 0 && (
        <View style={{ gap: 2 }}>
          <T bold>🍽️ Yol üstündeki yemek yerleri</T>
          {result.foodOnRoute.map((f) => {
            const info = poiOpen(f, now);
            return (
              <T key={f.id} size={15}>
                {poiMeta[f.type].icon} {f.name} · {'₺'.repeat(f.priceLevel ?? 1)} ·{' '}
                <T size={15} style={{ color: info.state === 'open' ? c.success : c.warning, fontWeight: '800' }}>{info.label}</T>
              </T>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function RoutePlanner({
  resort,
  level,
  from,
  to,
  maxDiff,
  pick,
  result,
  noRoute,
  now,
  onPick,
  onChooseList,
  onUseMyLocation,
  onMaxDiff,
  onCompute,
  onSave,
  onClose,
}: {
  resort: Resort;
  level: Level;
  from: Place | null;
  to: Place | null;
  maxDiff: Difficulty;
  pick: 'from' | 'to' | null;
  result: RouteResult | null;
  noRoute: boolean;
  now: Date;
  onPick: (w: 'from' | 'to') => void;
  onChooseList: (w: 'from' | 'to') => void;
  onUseMyLocation: () => void;
  onMaxDiff: (d: Difficulty) => void;
  onCompute: () => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const { c } = useTheme();
  const levelMax = DIFFICULTY_ORDER.indexOf(LEVEL_MAX[level]);
  const allowed = allowedDifficulties(level, maxDiff);
  const placeRow = (w: 'from' | 'to', p: Place | null) => (
    <View style={{ gap: 6 }}>
      <T bold>{w === 'from' ? '🟢 Başlangıç' : '🏁 Bitiş'}: <T>{p ? `${p.icon} ${p.label}` : pick === w ? 'Haritada bir noktaya dokun…' : 'seçilmedi'}</T></T>
      <Row gap={8}>
        {w === 'from' && <Button small variant="secondary" icon="📍" title="Bulunduğum yer" onPress={onUseMyLocation} style={{ flex: 1 }} />}
        <Button small variant={pick === w ? 'primary' : 'secondary'} icon="👆" title="Haritadan" onPress={() => onPick(w)} style={{ flex: 1 }} />
        <Button small variant="secondary" icon="📋" title="Listeden" onPress={() => onChooseList(w)} style={{ flex: 1 }} />
      </Row>
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T bold size={20}>🧭 Rota öner</T>
        <Button small variant="ghost" title="Kapat" onPress={onClose} />
      </Row>
      {placeRow('from', from)}
      {placeRow('to', to)}
      <T bold>Zorluk sınırı</T>
      <ChipRow>
        {LIMITS.map((l, i) => (
          <Chip key={l.value} label={l.label} active={maxDiff === l.value} onPress={() => i <= levelMax && onMaxDiff(l.value)} color={i <= levelMax ? undefined : c.closed} />
        ))}
      </ChipRow>
      <T muted size={14}>
        Seviyen: {LEVEL_LABEL[level]} · Kullanılacak pistler: {allowed.map((d) => difficultyShort[d]).join(', ')}. Kapalı pist ve liftler rotaya dahil edilmez.
      </T>
      <Button icon="🔎" title="Rota bul" onPress={onCompute} disabled={!from || !to} />
      {noRoute && <T style={{ color: c.danger, fontWeight: '700' }}>Bu zorluk sınırıyla açık bir rota bulunamadı. Sınırı genişletmeyi veya başka bir başlangıç noktasını dene.</T>}
      {result && (
        <>
          <RouteSummary resort={resort} result={result} now={now} />
          <Button variant="secondary" icon="💾" title="Rotayı kaydet" onPress={onSave} />
        </>
      )}
    </View>
  );
}

export function RouteBuilder({
  resort,
  steps,
  name,
  warnings,
  onName,
  onUndo,
  onClear,
  onSave,
  onShare,
  onClose,
  hasGroup,
  result,
  now,
}: {
  resort: Resort;
  steps: RouteStep[];
  name: string;
  warnings: string[];
  onName: (s: string) => void;
  onUndo: () => void;
  onClear: () => void;
  onSave: () => void;
  onShare: () => void;
  onClose: () => void;
  hasGroup: boolean;
  result: RouteResult | null;
  now: Date;
}) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T bold size={20}>✏️ Kendi rotanı oluştur</T>
        <Button small variant="ghost" title="Kapat" onPress={onClose} />
      </Row>
      <T muted>Haritada pist ve liftlere sırayla dokun. Sadece bir öncekinin bittiği yerden başlayanlar eklenir.</T>
      {result && steps.length > 0 ? <RouteSummary resort={resort} result={result} now={now} /> : <T muted>Henüz adım yok.</T>}
      {warnings.map((w, i) => (
        <T key={i} style={{ color: c.warning, fontWeight: '700' }}>⚠️ {w}</T>
      ))}
      <TextInput
        value={name}
        onChangeText={onName}
        placeholder="Rota adı (ör. Sabah ısınma turu)"
        placeholderTextColor={c.textMuted}
        style={{ minHeight: 52, borderWidth: 1.5, borderColor: c.border, borderRadius: 14, paddingHorizontal: 14, fontSize: 17, color: c.text, backgroundColor: c.surface }}
      />
      <Row gap={8}>
        <Button small variant="secondary" icon="↩️" title="Geri al" onPress={onUndo} disabled={!steps.length} style={{ flex: 1 }} />
        <Button small variant="secondary" icon="🗑️" title="Temizle" onPress={onClear} disabled={!steps.length} style={{ flex: 1 }} />
      </Row>
      <Row gap={8}>
        <Button icon="💾" title="Kaydet" onPress={onSave} disabled={!steps.length} style={{ flex: 1 }} />
        <Button variant="success" icon="👥" title="Gruba paylaş" onPress={onShare} disabled={!steps.length || !hasGroup} style={{ flex: 1 }} />
      </Row>
      {!hasGroup && <T muted size={14}>Paylaşmak için önce Grup sekmesinden bir gruba katıl.</T>}
    </View>
  );
}

export function SavedRoutesList({ routes, resort, onShow, onDelete }: { routes: SavedRoute[]; resort: Resort; onShow: (r: SavedRoute) => void; onDelete: (id: string) => void }) {
  const list = routes.filter((r) => r.resortId === resort.id);
  if (!list.length) return <T muted>Bu merkez için kayıtlı rotan yok.</T>;
  return (
    <View style={{ gap: 8 }}>
      {list.map((r) => (
        <Row key={r.id} gap={8}>
          <View style={{ flex: 1 }}>
            <T bold>{r.name}</T>
            <T muted size={14}>{r.steps.length} adım{r.sharedWithGroup ? ' · gruba paylaşıldı' : ''}</T>
          </View>
          <Button small title="Göster" onPress={() => onShow(r)} />
          <Button small variant="secondary" title="Sil" onPress={() => onDelete(r.id)} />
        </Row>
      ))}
    </View>
  );
}
