import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Difficulty, Lift, MapNode, Piste, Poi, PoiType, RouteStep } from '../../types';
import { useApp, useLevel, useTheme } from '../../state/AppContext';
import { getResort } from '../../data/resorts';
import { ResortMap } from '../../components/ResortMap';
import { MapboxResortMap, isMapboxAvailable } from '../../components/MapboxResortMap';
import { LiftDetail, NodeDetail, PisteDetail, PoiDetail } from '../../components/DetailSheets';
import { ResortPickerModal, SelectModal } from '../../components/SelectModal';
import { RouteBuilder, RoutePlanner, SavedRoutesList, type Place } from '../../components/RoutePanels';
import { Button, Chip, ChipRow, Row, T } from '../../components/ui';
import { useNow } from '../../hooks/useNow';
import { useLiveStatus } from '../../hooks/useLiveStatus';

import { useUserLocation } from '../../hooks/useUserLocation';
import { liftIsOpen, poiOpen } from '../../lib/hours';
import { findRoute, LEVEL_MAX, nextStepOptions, stepWarnings, summarizeSteps, type RouteResult } from '../../lib/routing';
import { nearestNode, nodeById } from '../../lib/mapGeometry';
import { poiMeta, FOOD_TYPES } from '../../theme/colors';
import { downloadResortOffline } from '../../services/offlineMap';
import { showAlert } from '../../lib/dialog';
import { useGroup } from '../../state/GroupContext';
import { membersOnMap } from '../../lib/members';

type Selection = { kind: 'piste' | 'lift' | 'poi' | 'node'; id: string } | null;
type Mode = 'browse' | 'route' | 'build' | 'saved';

const FILTERS: PoiType[] = ['restoran', 'kafe', 'bufe', 'otel', 'kiralama', 'tuvalet', 'ilkyardim', 'otopark', 'okul', 'gise'];

export default function HaritaScreen() {
  const { settings, updateSettings, savedRoutes, saveRoute, deleteRoute, profile } = useApp();
  const group = useGroup();
  const { c } = useTheme();
  const level = useLevel();
  const now = useNow();
  const { width } = useWindowDimensions();
  const resort = getResort(settings.selectedResortId);
  const { pos } = useUserLocation(resort, true, settings.batterySaver);
  useLiveStatus(resort);

  const [zoom, setZoom] = useState(1.6);
  const [filter, setFilter] = useState<Set<PoiType>>(new Set());
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<Mode>('browse');
  const [pick, setPick] = useState<'from' | 'to' | null>(null);
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [maxDiff, setMaxDiff] = useState<Difficulty>(LEVEL_MAX[level]);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [noRoute, setNoRoute] = useState(false);
  const [buildSteps, setBuildSteps] = useState<RouteStep[]>([]);
  const [routeName, setRouteName] = useState('');
  const [resortPicker, setResortPicker] = useState(false);
  const [listPick, setListPick] = useState<'from' | 'to' | null>(null);
  const [useMapbox, setUseMapbox] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);
  const scrollV = useRef<ScrollViewInstance>(null);
  const scrollH = useRef<ScrollViewInstance>(null);

  const size = width * zoom;
  const mapboxReady = isMapboxAvailable();

  const myPlace = useCallback((): Place | null => {
    if (!pos) return null;
    const n = nearestNode(resort, pos.x, pos.y);
    return { key: '__me', label: 'Bulunduğum yer', nodeId: n.id, x: pos.x, y: pos.y, icon: '📍' };
  }, [pos, resort]);

  const places: Place[] = useMemo(
    () => [
      ...resort.map.nodes.filter((n) => n.kind !== 'junction').map((n) => ({ key: n.id, label: n.name, nodeId: n.id, x: n.x, y: n.y, icon: n.kind === 'summit' ? '🏔️' : '🚉' })),
      ...resort.map.pois.map((p) => ({ key: p.id, label: p.name, nodeId: p.nodeId, x: p.x, y: p.y, icon: poiMeta[p.type].icon })),
    ],
    [resort],
  );

  const highlight = mode === 'build' ? buildSteps : result?.steps;
  const buildResult = useMemo(() => (buildSteps.length ? summarizeSteps(resort, buildSteps, level, undefined, now) : null), [buildSteps, resort, level, now]);

  const centerOn = (x: number, y: number) => {
    const s = size / 1000;
    scrollH.current?.scrollTo({ x: Math.max(0, x * s - width / 2), animated: true });
    scrollV.current?.scrollTo({ y: Math.max(0, y * s - 220), animated: true });
  };

  // İlk açılışta ve merkez değişince konuma odaklan
  const centeredFor = useRef<string | null>(null);
  useEffect(() => {
    if (!pos || centeredFor.current === resort.id) return;
    centeredFor.current = resort.id;
    const t = setTimeout(() => centerOn(pos.x, pos.y - 250), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, resort.id]);

  const computeRoute = (f = from, t = to, md = maxDiff) => {
    if (!f || !t) return;
    const r = findRoute(resort, f.nodeId, t.nodeId, { level, maxDifficulty: md, now });
    setResult(r);
    setNoRoute(!r);
  };

  const routeTo = (p: Place) => {
    const me = myPlace();
    setMode('route');
    setFrom(me);
    setTo(p);
    setSelection(null);
    computeRoute(me, p);
  };

  // ---- Harita dokunuşları ----
  const handlePiste = (p: Piste) => {
    if (mode === 'build') return appendStep({ kind: 'piste', id: p.id });
    setSelection({ kind: 'piste', id: p.id });
  };
  const handleLift = (l: Lift) => {
    if (mode === 'build') {
      const opts = nextStepOptions(resort, buildSteps);
      const opt = opts.find((o) => o.id === l.id);
      return appendStep(opt ?? { kind: 'lift', id: l.id });
    }
    setSelection({ kind: 'lift', id: l.id });
  };
  const handlePlace = (place: Place, sel: Selection) => {
    if (mode === 'route' && pick) {
      if (pick === 'from') setFrom(place);
      else setTo(place);
      setPick(null);
      setResult(null);
      return;
    }
    setSelection(sel);
  };
  const handlePoi = (p: Poi) => handlePlace({ key: p.id, label: p.name, nodeId: p.nodeId, x: p.x, y: p.y, icon: poiMeta[p.type].icon }, { kind: 'poi', id: p.id });
  const handleNode = (n: MapNode) => handlePlace({ key: n.id, label: n.name, nodeId: n.id, x: n.x, y: n.y, icon: n.kind === 'summit' ? '🏔️' : '🚉' }, { kind: 'node', id: n.id });

  const appendStep = (s: RouteStep) => {
    const opts = nextStepOptions(resort, buildSteps);
    if (!opts.some((o) => o.id === s.id && o.kind === s.kind)) {
      showAlert('Bağlantı yok', 'Bu pist/lift bir önceki adımın bittiği noktadan başlamıyor. Bitiş noktasından başlayan bir pist veya lift seç.');
      return;
    }
    setBuildSteps((prev) => [...prev, s]);
  };

  // ---- Kısayollar ----
  const nearest = (kind: 'food' | 'wc' | 'lift') => {
    if (!pos) return;
    const d = (x: number, y: number) => Math.hypot(x - pos.x, y - pos.y);
    if (kind === 'lift') {
      const open = resort.map.lifts.filter((l) => liftIsOpen(l, resort, now));
      if (!open.length) return showAlert('Açık lift yok', `Liftler ${resort.liftOpen} – ${resort.liftClose} arası çalışır.`);
      const best = open.map((l) => ({ l, n: nodeById(resort, l.from) })).sort((a, b) => d(a.n.x, a.n.y) - d(b.n.x, b.n.y))[0];
      setSelection({ kind: 'lift', id: best.l.id });
      centerOn(best.n.x, best.n.y);
      routeTo({ key: best.n.id, label: best.l.name, nodeId: best.n.id, x: best.n.x, y: best.n.y, icon: '🚡' });
      setSelection({ kind: 'lift', id: best.l.id });
      return;
    }
    const cands = resort.map.pois.filter((p) => (kind === 'wc' ? p.type === 'tuvalet' : (p.type === 'restoran' || p.type === 'kafe' || p.type === 'bufe') && poiOpen(p, now).state !== 'closed'));
    if (!cands.length) return showAlert('Bulunamadı', kind === 'food' ? 'Şu an açık restoran yok.' : 'Tuvalet bulunamadı.');
    const best = cands.sort((a, b) => d(a.x, a.y) - d(b.x, b.y))[0];
    centerOn(best.x, best.y);
    routeTo({ key: best.id, label: best.name, nodeId: best.nodeId, x: best.x, y: best.y, icon: poiMeta[best.type].icon });
    setSelection({ kind: 'poi', id: best.id });
  };

  const download = async () => {
    setDownloading(0);
    try {
      const r = await downloadResortOffline(resort, (p) => setDownloading(p.percent));
      updateSettings({ offlineMaps: Array.from(new Set([...settings.offlineMaps, resort.id])) });
      showAlert('Çevrimdışı hazır', `${resort.name} haritası, mekân bilgileri ve hava özeti cihaza kaydedildi.${r.mapbox ? ' Arazi haritası da indirildi.' : ''}`);
    } finally {
      setDownloading(null);
    }
  };

  const saveCurrentRoute = (steps: RouteStep[], name: string, share = false) => {
    const r = {
      id: 'r' + Date.now(),
      name: name.trim() || `${resort.name} rotası ${new Date().toLocaleDateString('tr-TR')}`,
      resortId: resort.id,
      steps,
      createdAt: Date.now(),
      sharedWithGroup: share,
    };
    saveRoute(r);
    return r;
  };

  const sel = selection;
  const selPiste = sel?.kind === 'piste' ? resort.map.pistes.find((p) => p.id === sel.id) : undefined;
  const selLift = sel?.kind === 'lift' ? resort.map.lifts.find((l) => l.id === sel.id) : undefined;
  const selPoi = sel?.kind === 'poi' ? resort.map.pois.find((p) => p.id === sel.id) : undefined;
  const selNode = sel?.kind === 'node' ? resort.map.nodes.find((n) => n.id === sel.id) : undefined;
  const placeOfSel = (): Place | null => {
    if (selPoi) return { key: selPoi.id, label: selPoi.name, nodeId: selPoi.nodeId, x: selPoi.x, y: selPoi.y, icon: poiMeta[selPoi.type].icon };
    if (selNode) return { key: selNode.id, label: selNode.name, nodeId: selNode.id, x: selNode.x, y: selNode.y, icon: '🚉' };
    return null;
  };

  const meetHere = async () => {
    const p = placeOfSel();
    if (!p || !group.group) return;
    if (group.group.resortId !== resort.id) return showAlert('Farklı merkez', `Grubun ${getResort(group.group.resortId).name} merkezinde.`);
    await group.setMeeting({ x: p.x, y: p.y, nodeId: p.nodeId, label: p.label });
    showAlert('Buluşma noktası paylaşıldı', `Gruba "${p.label}" gönderildi. Herkes oraya giden rotayı Grup sekmesinde görecek.`);
  };

  const panelOpen = mode !== 'browse' || !!sel;
  const isOffline = settings.offlineMaps.includes(resort.id);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Üst bar */}
      <View style={{ paddingHorizontal: 12, paddingTop: 6, gap: 8 }}>
        <Row gap={8}>
          <Pressable accessibilityRole="button" onPress={() => setResortPicker(true)} style={{ flex: 1, minHeight: 52, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.border, paddingHorizontal: 14, justifyContent: 'center' }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '900' }}>🏔️ {resort.name} ▾</Text>
            <Text style={{ color: c.textMuted, fontSize: 13, fontWeight: '600' }}>{pos?.simulated ? 'Simüle konum (merkezde değilsin)' : 'Canlı konum'}{isOffline ? ' · Çevrimdışı hazır ✓' : ''}</Text>
          </Pressable>
          <Button small variant="secondary" icon={isOffline ? '✅' : '⬇️'} title={downloading !== null ? `%${downloading}` : 'İndir'} onPress={download} loading={downloading !== null} accessibilityLabel="Haritayı çevrimdışı indir" />
          {mapboxReady && <Button small variant="secondary" icon={useMapbox ? '🗺️' : '🛰️'} title={useMapbox ? 'Şema' : 'Arazi'} onPress={() => setUseMapbox((v) => !v)} />}
        </Row>
        <ChipRow>
          <Chip label="Sadece açık olanlar" icon="🟢" active={onlyOpen} onPress={() => setOnlyOpen((v) => !v)} color={c.success} />
          <Chip label="Tümü" active={filter.size === 0} onPress={() => setFilter(new Set())} />
          {FILTERS.map((f) => (
            <Chip
              key={f}
              icon={poiMeta[f].icon}
              label={poiMeta[f].label}
              active={filter.has(f)}
              onPress={() =>
                setFilter((prev) => {
                  const n = new Set(prev);
                  if (n.has(f)) n.delete(f);
                  else n.add(f);
                  return n;
                })
              }
            />
          ))}
        </ChipRow>
      </View>

      {/* Harita */}
      <View style={{ flex: 1, marginTop: 8 }}>
        {useMapbox && mapboxReady ? (
          <MapboxResortMap resort={resort} now={now} highlight={highlight} onPressPiste={handlePiste} onPressLift={handleLift} onPressPoi={handlePoi} />
        ) : (
          <ScrollView ref={scrollV} contentContainerStyle={{ minHeight: size }} showsVerticalScrollIndicator={false}>
            <ScrollView ref={scrollH} horizontal contentContainerStyle={{ minWidth: size }} showsHorizontalScrollIndicator={false}>
              <ResortMap
                resort={resort}
                now={now}
                size={size}
                poiFilter={filter}
                onlyOpenFood={onlyOpen}
                selectedId={sel?.id}
                highlight={highlight}
                userPos={pos}
                members={group.group && group.group.resortId === resort.id ? membersOnMap(resort, group.group.members, profile?.uid) : undefined}
                meeting={group.group?.resortId === resort.id && group.group.meeting ? group.group.meeting : null}
                pickMode={mode === 'route' && !!pick}
                showLabels={zoom >= 1.3}
                onPressPiste={handlePiste}
                onPressLift={handleLift}
                onPressPoi={handlePoi}
                onPressNode={handleNode}
              />
            </ScrollView>
          </ScrollView>
        )}

        {/* Yüzen butonlar */}
        {!useMapbox && (
          <View style={{ position: 'absolute', right: 12, top: 12, gap: 10 }}>
            <RoundBtn label="+" onPress={() => setZoom((z) => Math.min(3.5, z + 0.5))} a11y="Yakınlaştır" />
            <RoundBtn label="−" onPress={() => setZoom((z) => Math.max(1, z - 0.5))} a11y="Uzaklaştır" />
            <RoundBtn label="◎" onPress={() => pos && centerOn(pos.x, pos.y)} a11y="Konumuma git" />
          </View>
        )}

        {mode === 'build' && (
          <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: c.primary, borderRadius: 14, padding: 10 }}>
            <Text style={{ color: c.primaryText, fontWeight: '900', fontSize: 16 }}>✏️ Rota çizim modu · {buildSteps.length} adım</Text>
          </View>
        )}
      </View>

      {/* Alt panel */}
      {panelOpen ? (
        <View style={{ maxHeight: '58%', backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1.5, borderColor: c.border }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
            {mode === 'route' && (
              <RoutePlanner
                resort={resort}
                level={level}
                from={from}
                to={to}
                maxDiff={maxDiff}
                pick={pick}
                result={result}
                noRoute={noRoute}
                now={now}
                onPick={(w) => setPick(pick === w ? null : w)}
                onChooseList={(w) => setListPick(w)}
                onUseMyLocation={() => {
                  setFrom(myPlace());
                  setResult(null);
                }}
                onMaxDiff={(d) => {
                  setMaxDiff(d);
                  if (from && to) computeRoute(from, to, d);
                }}
                onCompute={() => computeRoute()}
                onSave={() => {
                  if (!result) return;
                  const r = saveCurrentRoute(result.steps, `${from?.label ?? ''} → ${to?.label ?? ''}`);
                  showAlert('Kaydedildi', `"${r.name}" kayıtlı rotalarına eklendi.`);
                }}
                onClose={() => {
                  setMode('browse');
                  setPick(null);
                  setResult(null);
                  setNoRoute(false);
                }}
              />
            )}
            {mode === 'build' && (
              <RouteBuilder
                resort={resort}
                steps={buildSteps}
                name={routeName}
                warnings={stepWarnings(resort, buildSteps, level, now)}
                onName={setRouteName}
                onUndo={() => setBuildSteps((s) => s.slice(0, -1))}
                onClear={() => setBuildSteps([])}
                onSave={() => {
                  const r = saveCurrentRoute(buildSteps, routeName);
                  showAlert('Kaydedildi', `"${r.name}" kayıtlı rotalarına eklendi.`);
                }}
                onShare={async () => {
                  const r = saveCurrentRoute(buildSteps, routeName, true);
                  await group.shareRoute(r);
                  showAlert('Paylaşıldı', `"${r.name}" grubuna gönderildi.`);
                }}
                onClose={() => setMode('browse')}
                hasGroup={!!group.group}
                result={buildResult}
                now={now}
              />
            )}
            {mode === 'saved' && (
              <View style={{ gap: 10 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T bold size={20}>💾 Kayıtlı rotalarım</T>
                  <Button small variant="ghost" title="Kapat" onPress={() => setMode('browse')} />
                </Row>
                <SavedRoutesList
                  routes={savedRoutes}
                  resort={resort}
                  onShow={(r) => {
                    setResult(summarizeSteps(resort, r.steps, level, undefined, now));
                    setMode('route');
                  }}
                  onDelete={deleteRoute}
                />
              </View>
            )}
            {mode === 'browse' && sel && (
              <View style={{ gap: 10 }}>
                {selPiste && <PisteDetail resort={resort} piste={selPiste} now={now} />}
                {selLift && <LiftDetail resort={resort} lift={selLift} now={now} />}
                {selPoi && <PoiDetail poi={selPoi} now={now} onRoute={() => routeTo(placeOfSel()!)} onMeet={group.group ? meetHere : undefined} />}
                {selNode && <NodeDetail node={selNode} onRoute={() => routeTo(placeOfSel()!)} onMeet={group.group ? meetHere : undefined} />}
                <Button small variant="secondary" title="Kapat" onPress={() => setSelection(null)} />
              </View>
            )}
          </ScrollView>
        </View>
      ) : (
        <View style={{ padding: 10, gap: 8, backgroundColor: c.surface, borderTopWidth: 1.5, borderColor: c.border }}>
          <ChipRow>
            <Chip icon="🍽️" label="En yakın açık restoran" onPress={() => nearest('food')} />
            <Chip icon="🚻" label="En yakın tuvalet" onPress={() => nearest('wc')} />
            <Chip icon="🚡" label="En yakın lift" onPress={() => nearest('lift')} />
          </ChipRow>
          <Row gap={8}>
            <Button icon="🧭" title="Rota" onPress={() => { setMode('route'); setFrom(myPlace()); setMaxDiff(LEVEL_MAX[level]); }} style={{ flex: 1 }} />
            <Button variant="secondary" icon="✏️" title="Kendi rotam" onPress={() => { setMode('build'); setBuildSteps([]); setRouteName(''); }} style={{ flex: 1 }} />
            <Button variant="secondary" icon="💾" title="" onPress={() => setMode('saved')} accessibilityLabel="Kayıtlı rotalar" />
          </Row>
        </View>
      )}

      <ResortPickerModal
        visible={resortPicker}
        favoriteId={settings.favoriteResortId}
        onClose={() => setResortPicker(false)}
        onSelect={(id) => {
          updateSettings({ selectedResortId: id });
          setSelection(null);
          setResult(null);
          setBuildSteps([]);
          setFrom(null);
          setTo(null);
        }}
      />
      <SelectModal
        visible={!!listPick}
        title={listPick === 'from' ? 'Başlangıç noktası' : 'Bitiş noktası'}
        items={[...(listPick === 'from' ? [{ key: '__me', label: 'Bulunduğum yer', icon: '📍' }] : []), ...places.map((p) => ({ key: p.key, label: p.label, icon: p.icon, sub: FOOD_TYPES.some((t) => resort.map.pois.find((x) => x.id === p.key)?.type === t) ? poiOpen(resort.map.pois.find((x) => x.id === p.key)!, now).label : undefined }))]}
        onClose={() => setListPick(null)}
        onSelect={(key) => {
          const p = key === '__me' ? myPlace() : places.find((x) => x.key === key) ?? null;
          if (listPick === 'from') setFrom(p);
          else setTo(p);
          setResult(null);
        }}
      />
    </SafeAreaView>
  );
}

function RoundBtn({ label, onPress, a11y }: { label: string; onPress: () => void; a11y: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, backgroundColor: c.surface, borderWidth: 2, borderColor: c.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1, elevation: 3 })}>
      <Text style={{ fontSize: 28, fontWeight: '900', color: c.text }}>{label}</Text>
    </Pressable>
  );
}
