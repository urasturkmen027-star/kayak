/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RESORTS, getResort } from '../src/data/resorts';
import { openInfo, pisteIsOpen, liftIsOpen } from '../src/lib/hours';
import { findRoute, allowedDifficulties, nextStepOptions, summarizeSteps } from '../src/lib/routing';
import { skiScore, buildWarnings, sampleWeather } from '../src/lib/weather';

// Gerçek (OSM) veride düğüm kimlikleri merkezden merkeze değişir; yalnızca 'base' sabittir.
const summitOf = (r: ReturnType<typeof getResort>) => [...r.map.nodes].sort((a, b) => b.alt - a.alt)[0].id;
const liftFromBase = (r: ReturnType<typeof getResort>) => r.map.lifts.find((l) => l.from === 'base' && !l.closedManually)!;

const at = (h: number, m = 0, day = 3) => {
  const d = new Date(2026, 11, 9 + (day - 3), h, m); // 9 Aralık 2026 Çarşamba
  return d;
};

test('7 kayak merkezi tanımlı', () => {
  assert.deepEqual(RESORTS.map((r) => r.id), ['uludag', 'palandoken', 'erciyes', 'kartalkaya', 'sarikamis', 'davraz', 'ilgaz']);
  for (const r of RESORTS) {
    assert.ok(r.summitAlt > r.baseAlt);
    for (const p of r.map.pistes) {
      const from = r.map.nodes.find((n) => n.id === p.from)!;
      const to = r.map.nodes.find((n) => n.id === p.to)!;
      // DEM çözünürlüğü nedeniyle düz bağlantı yollarında birkaç metrelik tolerans
      assert.ok(from.alt >= to.alt - 15, `${r.id}/${p.name} yokuş aşağı olmalı (${from.alt} → ${to.alt})`);
      assert.ok(p.path && p.path.length >= 2, `${r.id}/${p.name} gerçek çizgi`);
    }
    assert.ok(r.map.nodes.some((n) => n.id === 'base'), `${r.id}: etek düğümü`);
    assert.ok(r.map.lifts.length > 0 && r.map.pistes.length > 0);
    // OSM'de olmayan bilgiler uydurulmaz
    for (const poi of r.map.pois) assert.ok(!poi.menu && !poi.rating && !poi.reviews && !poi.photos);
    for (const l of r.map.lifts) assert.equal(l.queueMin, undefined);
  }
});

test('çalışma saatine göre açık / yakında kapanıyor / kapalı', () => {
  const hours = [{ days: [0, 1, 2, 3, 4, 5, 6], open: '09:00', close: '17:00' }];
  assert.equal(openInfo(hours, at(8, 30)).state, 'closed');
  assert.equal(openInfo(hours, at(12)).state, 'open');
  assert.equal(openInfo(hours, at(16, 30)).state, 'closing_soon');
  assert.equal(openInfo(hours, at(17, 0)).state, 'closed');
  assert.equal(openInfo([{ days: [0, 6], open: '09:00', close: '17:00' }], at(12)).state, 'closed');
});

test('liftler gece kapalı', () => {
  const r = getResort('uludag');
  const l = r.map.lifts.find((x) => !x.closedManually)!;
  assert.equal(liftIsOpen(l, r, at(12)), true);
  assert.equal(liftIsOpen(l, r, at(22)), false);
  const p = r.map.pistes.find((x) => !x.closedManually)!;
  assert.equal(pisteIsOpen(p, r, at(23)), false);
});

test('başlangıç seviyesine siyah pist önerilmez', () => {
  assert.deepEqual(allowedDifficulties('baslangic'), ['green', 'blue']);
  assert.deepEqual(allowedDifficulties('ileri', 'blue'), ['green', 'blue']);
  for (const r of RESORTS) {
    const route = findRoute(r, summitOf(r), 'base', { level: 'baslangic', now: at(11) });
    if (route) for (const p of route.pistes) assert.ok(p.difficulty === 'green' || p.difficulty === 'blue', `${r.id}: ${p.name} ${p.difficulty}`);
  }
});

test('kapalı pist ve liftler rotaya girmez', () => {
  for (const r of RESORTS) {
    const route = findRoute(r, 'base', summitOf(r), { level: 'ileri', now: at(11) });
    if (!route) continue;
    for (const p of route.pistes) assert.ok(!p.closedManually);
    for (const l of route.lifts) assert.ok(!l.closedManually);
  }
});

test('rota özeti: süre, mesafe, iniş ve lift sayısı', () => {
  const r = getResort('erciyes');
  const route = findRoute(r, 'base', 'base', { level: 'orta', now: at(11) });
  assert.ok(route);
  const up = findRoute(r, 'base', liftFromBase(r).to, { level: 'orta', now: at(11) })!;
  assert.ok(up.lifts.length >= 1);
  assert.ok(up.durationMin > 0 && up.distanceM > 0);
});

test('gece hiçbir rota bulunmaz', () => {
  const r = getResort('kartalkaya');
  assert.equal(findRoute(r, 'base', summitOf(r), { level: 'ileri', now: at(23) }), null);
});

test('kendi rotanı oluştur: sadece bağlı adımlar önerilir', () => {
  const r = getResort('uludag');
  const lift = r.map.lifts.find((l) => l.from === 'base' && r.map.pistes.some((p) => p.from === l.to))!;
  const opts = nextStepOptions(r, [{ kind: 'lift', id: lift.id }]);
  assert.ok(opts.length > 0);
  for (const o of opts) {
    if (o.kind === 'piste') assert.equal(r.map.pistes.find((p) => p.id === o.id)!.from, lift.to);
  }
  const piste = r.map.pistes.find((p) => p.from === lift.to)!;
  const sum = summarizeSteps(r, [{ kind: 'lift', id: lift.id }, { kind: 'piste', id: piste.id }], 'orta');
  assert.equal(sum.runs, 1);
  assert.equal(sum.lifts.length, 1);
});

test('kayak puanı: toz kar + güneş harika, sert rüzgâr kötü', () => {
  const good = skiScore({ date: '', tMax: -3, tMin: -10, snowCm: 22, windMax: 10, gustMax: 20, uvMax: 4, sunrise: '', sunset: '', code: 1 });
  assert.ok(good.score >= 9, String(good.score));
  assert.match(good.comment, /harika/);
  const bad = skiScore({ date: '', tMax: -3, tMin: -10, snowCm: 0, windMax: 50, gustMax: 85, uvMax: 2, sunrise: '', sunset: '', code: 3 });
  assert.ok(bad.score <= 3, String(bad.score));
  assert.match(bad.comment, /liftler kapanabilir/);
});

test('uyarılar: kuvvetli rüzgâr ve çığ riski', () => {
  const w = sampleWeather(getResort('palandoken'));
  w.summit.current.gusts = 75;
  const warns = buildWarnings(w.summit, 40);
  assert.ok(warns.some((x) => x.kind === 'ruzgar'));
  assert.ok(warns.some((x) => x.kind === 'cig'));
});

import { simulateTrack, buildSkiDay, segmentTrack } from '../src/lib/tracking';

test('takip: inişler ve liftler otomatik algılanır, pistler eşleşir', () => {
  const r = getResort('uludag');
  const pts = simulateTrack(r, 4, Date.UTC(2026, 11, 9, 8));
  const segs = segmentTrack(pts);
  const runs = segs.filter((s) => s.kind === 'run').length;
  const lifts = segs.filter((s) => s.kind === 'lift').length;
  assert.ok(runs >= 4, `iniş sayısı ${runs}`);
  assert.ok(lifts >= 3, `lift sayısı ${lifts}`);
  const day = buildSkiDay(r, pts, pts[0].t, pts[pts.length - 1].t);
  assert.ok(day.distanceKm > 1, String(day.distanceKm));
  assert.ok(day.verticalDropM > 300, String(day.verticalDropM));
  assert.ok(day.maxSpeedKmh > 20 && day.maxSpeedKmh < 140);
  const matched = day.segments.filter((s) => s.kind === 'run' && s.pisteId);
  assert.ok(matched.length >= 3, 'pist eşleşmesi');
});

import { earnedBadgeIds } from '../src/lib/badges';

test('rozetler: dersler ve takip istatistiklerinden', () => {
  const r = getResort('uludag');
  const pts = simulateTrack(r, 5, Date.now() - 4 * 3600000);
  const day = buildSkiDay(r, pts, pts[0].t, pts[pts.length - 1].t);
  const b = earnedBadgeIds(['kar-sapani', 'ekipman', 'dusme-kalkma', 'durma', 'ilk-donus'], [day]);
  assert.ok(b.has('ilk-kar-sapani'));
  assert.ok(b.has('baslangic-mezunu'));
  assert.ok(b.has('ilk-gun'));
  assert.ok(b.has('bin-metre'), 'demo günü 1000 m+ iniş içermeli');
  assert.ok(!b.has('100-km'));
});
