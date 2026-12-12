// OpenStreetMap → KarRota harita verisi dönüştürücüsü.
//
// Kullanım:
//   NODE_USE_ENV_PROXY=1 node scripts/osm-import.mjs            # OSM'den indirir
//   node scripts/osm-import.mjs --cache <klasör>                 # <klasör>/<id>.osm dosyalarını kullanır
//
// Çıktı: src/data/osm/generated.ts
//  - Pist ve lift çizgileri OSM'deki gerçek yollardır (veri © OpenStreetMap katkıcıları, ODbL).
//  - Rakımlar AWS "Terrain Tiles" (terrarium) yükseklik karolarından okunur.
//  - Pistler birbirleriyle / liftlerle buluştukları noktalarda bölünür ve rotalama grafiği kurulur.
//  - Restoran, kafe, otel, tuvalet, otopark, ilk yardım, kiralama vb. OSM etiketlerinden alınır.
//    OSM'de olmayan bilgiler (menü, fiyat, puan, yorum, kuyruk) üretilmez.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/data/osm/generated.ts');

const RESORTS = [
  { id: 'uludag', lat: 40.1035, lon: 29.1305 },
  { id: 'palandoken', lat: 39.8565, lon: 41.2875 },
  { id: 'erciyes', lat: 38.5375, lon: 35.515 },
  { id: 'kartalkaya', lat: 40.611, lon: 31.7625 },
  { id: 'sarikamis', lat: 40.3275, lon: 42.5585 },
  { id: 'davraz', lat: 37.76, lon: 30.748 },
  { id: 'ilgaz', lat: 41.073, lon: 33.727 },
];

const args = process.argv.slice(2);
const cacheDir = args.includes('--cache') ? args[args.indexOf('--cache') + 1] : null;

// ---------- yardımcılar ----------
const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
function hav(aLat, aLon, bLat, bLon) {
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const unescapeXml = (s) =>
  s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function parseOsm(xml) {
  const nodes = new Map();
  const ways = [];
  const relations = [];
  const tagRe = /<tag k="([^"]*)" v="([^"]*)"\s*\/>/g;
  const readTags = (body) => {
    const t = {};
    for (const m of body.matchAll(tagRe)) t[unescapeXml(m[1])] = unescapeXml(m[2]);
    return t;
  };
  for (const m of xml.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"[^>]*?(\/>|>([\s\S]*?)<\/node>)/g)) {
    nodes.set(m[1], { id: m[1], lat: +m[2], lon: +m[3], tags: m[5] ? readTags(m[5]) : {} });
  }
  for (const m of xml.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
    const refs = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map((x) => x[1]);
    ways.push({ id: m[1], refs, tags: readTags(m[2]) });
  }
  for (const m of xml.matchAll(/<relation id="(\d+)"[^>]*>([\s\S]*?)<\/relation>/g)) {
    const members = [...m[2].matchAll(/<member type="(\w+)" ref="(\d+)" role="([^"]*)"/g)].map((x) => ({ type: x[1], ref: x[2], role: x[3] }));
    relations.push({ id: m[1], members, tags: readTags(m[2]) });
  }
  return { nodes, ways, relations };
}

// ---------- rakım (terrarium karoları) ----------
const Z = 13;
const tileCache = new Map();
async function loadTile(x, y) {
  const key = `${x}/${y}`;
  if (tileCache.has(key)) return tileCache.get(key);
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;
  let buf;
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      buf = Buffer.from(await res.arrayBuffer());
      break;
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  const png = PNG.sync.read(buf);
  tileCache.set(key, png);
  return png;
}
async function elevation(lat, lon) {
  const n = 2 ** Z;
  const xf = ((lon + 180) / 360) * n;
  const yf = ((1 - Math.log(Math.tan(rad(lat)) + 1 / Math.cos(rad(lat))) / Math.PI) / 2) * n;
  const tx = Math.floor(xf);
  const ty = Math.floor(yf);
  const png = await loadTile(tx, ty);
  const px = Math.min(255, Math.floor((xf - tx) * 256));
  const py = Math.min(255, Math.floor((yf - ty) * 256));
  const i = (py * 256 + px) * 4;
  const [r, g, b] = [png.data[i], png.data[i + 1], png.data[i + 2]];
  return Math.round(r * 256 + g + b / 256 - 32768);
}

// ---------- sınıflandırma ----------
const DIFF = { novice: 'green', easy: 'blue', intermediate: 'red', advanced: 'black', expert: 'black', freeride: 'black', extreme: 'black' };
const LIFT = {
  cable_car: 'teleferik',
  gondola: 'gondol',
  mixed_lift: 'gondol',
  chair_lift: 'telesiyej',
  't-bar': 'teleski',
  'j-bar': 'teleski',
  platter: 'teleski',
  drag_lift: 'teleski',
  rope_tow: 'teleski',
  magic_carpet: 'teleski',
};
const LIFT_SPEED = { gondol: 5, teleferik: 8, telesiyej: 3.5, teleski: 2.5 };
const LIFT_LABEL = { gondol: 'Gondol', teleferik: 'Teleferik', telesiyej: 'Telesiyej', teleski: 'Teleski' };
const DIFF_LABEL = { green: 'Yeşil', blue: 'Mavi', red: 'Kırmızı', black: 'Siyah' };

function poiType(t) {
  if (t.amenity === 'restaurant') return 'restoran';
  if (t.amenity === 'cafe' || t.amenity === 'bar' || t.amenity === 'pub') return 'kafe';
  if (t.amenity === 'fast_food' || t.amenity === 'food_court') return 'bufe';
  if (t.amenity === 'toilets') return 'tuvalet';
  if (t.amenity === 'parking') return 'otopark';
  if (t.amenity === 'first_aid' || t.emergency === 'first_aid' || t.amenity === 'clinic' || t.amenity === 'doctors' || t.emergency === 'ambulance_station') return 'ilkyardim';
  if (t.amenity === 'ski_school' || t.sport === 'skiing' && t.amenity === 'school') return 'okul';
  if (t.shop === 'ski' || t.amenity === 'ski_rental' || t.rental === 'ski' || /ski|kayak/i.test(t['shop'] ?? '') ) return 'kiralama';
  if (t.shop === 'ticket' || t.amenity === 'ticket_validator' || t.vending === 'tickets') return 'gise';
  if (['hotel', 'chalet', 'guest_house', 'hostel', 'apartment', 'motel'].includes(t.tourism)) return 'otel';
  return null;
}

// "Mo-Su 09:00-17:00; Sa 10:00-16:00" gibi basit opening_hours ifadelerini çözer.
const DAY = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
function parseHours(s) {
  if (!s) return undefined;
  if (s.trim() === '24/7') return [{ days: [0, 1, 2, 3, 4, 5, 6], open: '00:00', close: '23:59' }];
  const out = [];
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const m = part.match(/^((?:[A-Z][a-z](?:-[A-Z][a-z])?,?)+)?\s*(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/);
    if (!m) return undefined;
    let days = [0, 1, 2, 3, 4, 5, 6];
    if (m[1]) {
      days = [];
      for (const d of m[1].split(',').filter(Boolean)) {
        const [a, b] = d.split('-');
        if (!(a in DAY) || (b && !(b in DAY))) return undefined;
        if (!b) days.push(DAY[a]);
        else for (let i = DAY[a]; ; i = (i + 1) % 7) {
          days.push(i);
          if (i === DAY[b]) break;
        }
      }
    }
    const pad = (t) => t.padStart(5, '0');
    out.push({ days, open: pad(m[2]), close: pad(m[3] === '24:00' ? '23:59' : m[3]) });
  }
  return out.length ? out : undefined;
}

// Douglas–Peucker (metre cinsinden düzlem koordinatları)
function simplify(pts, tol) {
  if (pts.length <= 2) return pts;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1;
    let bd = tol;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i], pts[a], pts[b]);
      if (d > bd) {
        bd = d;
        best = i;
      }
    }
    if (best >= 0) {
      keep[best] = true;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
function segDist(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
// p'nin çizgi üzerindeki konumu: { d: uzaklık, s: baştan itibaren yay uzunluğu, i: parça indeksi, t }
function projectOnLine(p, line) {
  let best = { d: Infinity, s: 0, i: 0, t: 0 };
  let acc = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const len = Math.sqrt(l2);
    let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    if (d < best.d) best = { d, s: acc + t * len, i, t };
    acc += len;
  }
  return best;
}
function lineLength(line) {
  let s = 0;
  for (let i = 0; i < line.length - 1; i++) s += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
  return s;
}
// line'ı yay uzunluğu s1..s2 arasında keser
function sliceLine(line, s1, s2) {
  const out = [];
  let acc = 0;
  const at = (i, t) => [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
  for (let i = 0; i < line.length - 1; i++) {
    const len = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    const a = acc;
    const b = acc + len;
    if (b >= s1 && a <= s2 && len > 0) {
      if (!out.length) out.push(at(i, Math.max(0, (s1 - a) / len)));
      if (b <= s2) out.push(line[i + 1]);
      else {
        out.push(at(i, (s2 - a) / len));
        break;
      }
    }
    acc = b;
  }
  return out;
}

// ---------- ana dönüşüm ----------
async function convert(meta, xml) {
  const { nodes, ways, relations } = parseOsm(xml);
  const wayById = new Map(ways.map((w) => [w.id, w]));

  // Pist ilişkilerinden (route=piste) ad/zorluk devral
  const inherit = new Map();
  for (const r of relations) {
    if (r.tags['piste:type'] !== 'downhill' && r.tags.route !== 'piste') continue;
    for (const m of r.members) if (m.type === 'way') inherit.set(m.ref, r.tags);
  }

  const lat0 = meta.lat;
  const kx = (Math.PI / 180) * R * Math.cos(rad(lat0));
  const ky = (Math.PI / 180) * R;
  const toXY = (n) => [(n.lon - meta.lon) * kx, (meta.lat - n.lat) * ky]; // metre, y güneye

  const coords = (w) => w.refs.map((r) => nodes.get(r)).filter(Boolean);

  // Pistler
  const rawPistes = [];
  for (const w of ways) {
    const rt = inherit.get(w.id) ?? {};
    const pt = w.tags['piste:type'] ?? rt['piste:type'];
    if (pt !== 'downhill') continue;
    if (w.tags.area === 'yes' || w.tags.landuse) continue;
    const c = coords(w);
    if (c.length < 2) continue;
    if (w.refs[0] === w.refs[w.refs.length - 1]) continue; // kapalı alan
    const diffTag = w.tags['piste:difficulty'] ?? rt['piste:difficulty'];
    const name = w.tags['piste:name'] ?? w.tags.name ?? rt['piste:name'] ?? rt.name ?? w.tags['piste:ref'] ?? w.tags.ref ?? rt.ref;
    rawPistes.push({ osm: w.id, line: c.map(toXY), geo: c, difficulty: DIFF[diffTag] ?? 'blue', diffKnown: !!DIFF[diffTag], name, closedTag: w.tags['piste:status'] === 'closed' || w.tags.disused === 'yes' });
  }

  // Liftler
  const rawLifts = [];
  for (const w of ways) {
    const type = LIFT[w.tags.aerialway];
    if (!type) continue;
    if (w.tags.disused === 'yes' || w.tags['disused:aerialway'] || w.tags.abandoned === 'yes') continue;
    const c = coords(w);
    if (c.length < 2) continue;
    rawLifts.push({ osm: w.id, line: c.map(toXY), geo: c, type, name: w.tags.name ?? w.tags.ref, duration: w.tags.duration });
  }

  // Merkez dışında kalan (uzak) öğeleri ayıkla: en büyük kümeyi al
  const all = [...rawPistes.map((p) => p.line), ...rawLifts.map((l) => l.line)];
  if (!all.length) throw new Error(`${meta.id}: OSM'de pist/lift bulunamadı`);

  // Rakımlar
  for (const it of [...rawPistes, ...rawLifts]) {
    it.alts = [];
    for (const g of it.geo) it.alts.push(await elevation(g.lat, g.lon));
  }
  // Pistler yokuş aşağı, liftler yukarı çizilmeli
  for (const p of rawPistes) {
    if (p.alts[0] < p.alts[p.alts.length - 1] - 5) {
      p.line.reverse();
      p.geo.reverse();
      p.alts.reverse();
    }
  }
  for (const l of rawLifts) {
    if (l.alts[0] > l.alts[l.alts.length - 1]) {
      l.line.reverse();
      l.geo.reverse();
      l.alts.reverse();
    }
  }

  // Pistlerin çok altından başlayan ulaşım liftlerini (ör. Bursa–Uludağ teleferiği) çıkar
  const lowestPiste = Math.min(...rawPistes.map((p) => p.alts[p.alts.length - 1]));
  for (let i = rawLifts.length - 1; i >= 0; i--) {
    if (rawLifts[i].alts[0] < lowestPiste - 150) {
      console.log(`  ${meta.id}: kayak alanı dışı lift çıkarıldı: ${rawLifts[i].name ?? rawLifts[i].osm} (${rawLifts[i].alts[0]} m)`);
      rawLifts.splice(i, 1);
    }
  }

  // Düğümler: önce lift uçları (50 m içinde birleşir); pist uçları yakındaki lift
  // istasyonuna (120 m) ya da başka bir uca (50 m) yapışır. OSM'de pist çizgileri liftlere
  // çoğu zaman tam değmez; bu yapışma olmadan rota grafiği kopuk kalır.
  const clusters = [];
  const mk = (p, alt, tag) => {
    const c = { x: p[0], y: p[1], pts: [p], alts: [alt], tags: [tag], lift: !!(tag.liftTop || tag.liftBottom) };
    clusters.push(c);
    return c;
  };
  const join = (c, p, alt, tag, move) => {
    c.pts.push(p);
    c.alts.push(alt);
    c.tags.push(tag);
    if (move) {
      c.x = c.pts.reduce((s, q) => s + q[0], 0) / c.pts.length;
      c.y = c.pts.reduce((s, q) => s + q[1], 0) / c.pts.length;
    }
    return c;
  };
  const nearestCluster = (p, maxD, pred = () => true) => {
    let best = null;
    let bd = maxD;
    for (const c of clusters) {
      if (!pred(c)) continue;
      const d = Math.hypot(c.x - p[0], c.y - p[1]);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  };
  const addLiftPoint = (p, alt, tag) => {
    const c = nearestCluster(p, 50, (c) => c.lift);
    return c ? join(c, p, alt, tag, true) : mk(p, alt, tag);
  };
  for (const l of rawLifts) {
    l.a = addLiftPoint(l.line[0], l.alts[0], { liftBottom: l });
    l.b = addLiftPoint(l.line[l.line.length - 1], l.alts[l.alts.length - 1], { liftTop: l });
  }
  const addPistePoint = (p, alt, tag) => {
    const c = nearestCluster(p, 120, (c) => c.lift) ?? nearestCluster(p, 50);
    return c ? join(c, p, alt, tag, !c.lift) : mk(p, alt, tag);
  };
  for (const p of rawPistes) {
    p.top = addPistePoint(p.line[0], p.alts[0], { pisteTop: p });
    p.bottom = addPistePoint(p.line[p.line.length - 1], p.alts[p.alts.length - 1], { pisteBottom: p });
  }

  // Pistleri, üzerinden geçtikleri düğümlerde böl
  const SNAP = 60;
  const pisteSegs = [];
  for (const p of rawPistes) {
    const total = lineLength(p.line);
    const hits = [{ c: p.top, s: 0 }, { c: p.bottom, s: total }];
    for (const c of clusters) {
      if (c === p.top || c === p.bottom) continue;
      const pr = projectOnLine([c.x, c.y], p.line);
      if (pr.d < SNAP && pr.s > 20 && pr.s < total - 20) hits.push({ c, s: pr.s });
    }
    hits.sort((a, b) => a.s - b.s);
    // aynı düğüm birden çok kez gelirse ilkini tut
    const seen = new Set();
    const uniq = hits.filter((h) => (seen.has(h.c) ? false : (seen.add(h.c), true)));
    for (let i = 0; i < uniq.length - 1; i++) {
      const A = uniq[i];
      const B = uniq[i + 1];
      if (B.s - A.s < 25) continue;
      let seg = sliceLine(p.line, A.s, B.s);
      if (seg.length < 2) seg = [[A.c.x, A.c.y], [B.c.x, B.c.y]];
      seg[0] = [A.c.x, A.c.y];
      seg[seg.length - 1] = [B.c.x, B.c.y];
      pisteSegs.push({ p, from: A.c, to: B.c, line: seg, lenM: B.s - A.s, part: i, parts: uniq.length - 1 });
    }
    if (uniq.length < 2) {
      // uçlar düğüme yapışmadı (olmamalı) – atla
      void total;
    }
  }

  // Kullanılan düğümler
  const used = new Set();
  for (const s of pisteSegs) used.add(s.from).add(s.to);
  for (const l of rawLifts) used.add(l.a).add(l.b);
  const nodeList = clusters.filter((c) => used.has(c));
  for (const c of nodeList) c.alt = Math.round(c.alts.reduce((a, b) => a + b, 0) / c.alts.length);
  // rakımı DEM'den düğüm merkezinde yeniden oku
  for (const c of nodeList) {
    const lat = meta.lat - c.y / ky;
    const lon = meta.lon + c.x / kx;
    c.alt = await elevation(lat, lon);
  }

  // Aynı uç düğümler arasında birebir aynı kalan kopyaları ayıkla
  const segKey = new Map();
  const segs = [];
  for (const s of pisteSegs) {
    if (s.from === s.to) continue;
    const k = `${s.p.osm}|${nodeList.indexOf(s.from)}|${nodeList.indexOf(s.to)}`;
    if (segKey.has(k)) continue;
    segKey.set(k, true);
    segs.push(s);
  }

  // Harita çerçevesi: tüm çizgileri kapsayan kare (metre) + %6 pay
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const line of [...segs.map((s) => s.line), ...rawLifts.map((l) => l.line)]) for (const [x, y] of line) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const size = Math.max(maxX - minX, maxY - minY) * 1.12 + 200;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const x0 = cx - size / 2;
  const y0 = cy - size / 2;
  const unit = size / 1000; // 1 harita birimi kaç metre
  const toMap = ([x, y]) => [Math.round(((x - x0) / unit) * 10) / 10, Math.round(((y - y0) / unit) * 10) / 10];
  const bbox = {
    north: +(meta.lat - y0 / ky).toFixed(6),
    south: +(meta.lat - (y0 + size) / ky).toFixed(6),
    west: +(meta.lon + x0 / kx).toFixed(6),
    east: +(meta.lon + (x0 + size) / kx).toFixed(6),
  };

  // Düğüm türleri ve adları
  const stations = [...nodes.values()].filter((n) => n.tags.aerialway === 'station' || n.tags.public_transport === 'station' && n.tags.aerialway);
  const stationWays = ways.filter((w) => w.tags.aerialway === 'station' && w.tags.name);
  const namedStations = [
    ...stations.filter((n) => n.tags.name).map((n) => ({ name: n.tags.name, xy: toXY(n) })),
    ...stationWays.map((w) => {
      const c = coords(w);
      const xy = c.map(toXY).reduce((a, b) => [a[0] + b[0] / c.length, a[1] + b[1] / c.length], [0, 0]);
      return { name: w.tags.name, xy };
    }),
  ];
  const liftStarts = new Set(rawLifts.map((l) => l.a));
  const liftEnds = new Set(rawLifts.map((l) => l.b));
  const maxAlt = Math.max(...nodeList.map((c) => c.alt));
  const minAlt = Math.min(...nodeList.map((c) => c.alt));

  // Ana etek: lift başlangıçları arasında yukarı çıkılıp geri dönülebilen düğümü en çok olan
  const adj = new Map(nodeList.map((c) => [c, []]));
  const radj = new Map(nodeList.map((c) => [c, []]));
  const edge = (a, b) => {
    adj.get(a)?.push(b);
    radj.get(b)?.push(a);
  };
  for (const sg of segs) edge(sg.from, sg.to);
  for (const l of rawLifts) {
    if (l.a === l.b) continue;
    edge(l.a, l.b);
    if (l.type === 'gondol' || l.type === 'teleferik') edge(l.b, l.a);
  }
  const reach = (start, g) => {
    const seen = new Set([start]);
    const q = [start];
    while (q.length) for (const n of g.get(q.shift()) ?? []) if (!seen.has(n)) (seen.add(n), q.push(n));
    return seen;
  };
  const baseScore = (c) => {
    const up = reach(c, adj);
    const down = reach(c, radj);
    let both = 0;
    for (const n of up) if (down.has(n)) both++;
    return both * 1000 + up.size * 10 - (c.alt - minAlt) / 10;
  };
  const base = [...liftStarts].filter((c) => nodeList.includes(c)).sort((a, b) => baseScore(b) - baseScore(a))[0] ?? nodeList[0];

  const ids = new Map();
  let jn = 0;
  for (const c of nodeList) {
    const st = namedStations
      .map((s) => ({ s, d: Math.hypot(s.xy[0] - c.x, s.xy[1] - c.y) }))
      .filter((x) => x.d < 90)
      .sort((a, b) => a.d - b.d)[0];
    const topOf = rawLifts.find((l) => l.b === c);
    const botOf = rawLifts.find((l) => l.a === c);
    let kind = 'junction';
    if (c === base) kind = 'base';
    else if (liftEnds.has(c) && c.alt >= maxAlt - (maxAlt - minAlt) * 0.15) kind = 'summit';
    else if (liftEnds.has(c) || liftStarts.has(c)) kind = 'station';
    let name;
    if (st) name = st.s.name;
    else if (topOf?.name) name = `${topOf.name} üst`;
    else if (botOf?.name) name = `${botOf.name} alt`;
    else if (topOf) name = `${LIFT_LABEL[topOf.type]} üst istasyonu`;
    else if (botOf) name = `${LIFT_LABEL[botOf.type]} alt istasyonu`;
    else name = `Kavşak ${++jn}`;
    if (c === base && !st) name = 'Ana etek';
    c.id = c === base ? 'base' : `n${ids.size}`;
    ids.set(c, c.id);
    c.name = name;
    c.kind = kind;
  }
  // Yinelenen düğüm adlarını ayırt et
  const nameCount = {};
  for (const c of nodeList) nameCount[c.name] = (nameCount[c.name] ?? 0) + 1;
  const nameSeen = {};
  for (const c of nodeList) if (nameCount[c.name] > 1) {
    nameSeen[c.name] = (nameSeen[c.name] ?? 0) + 1;
    c.name = `${c.name} (${c.alt} m)`;
  }

  const mapNodes = nodeList.map((c) => {
    const [x, y] = toMap([c.x, c.y]);
    return { id: c.id, name: c.name, x, y, alt: c.alt, kind: c.kind };
  });

  // Pist adları
  let anon = 0;
  const anonName = new Map();
  const pistes = segs.map((s, i) => {
    let name = s.p.name;
    if (!name) {
      if (!anonName.has(s.p)) anonName.set(s.p, `${DIFF_LABEL[s.p.difficulty]} pist ${++anon}`);
      name = anonName.get(s.p);
    }
    if (s.parts > 1) name = `${name} (${s.part + 1}/${s.parts})`;
    const simp = simplify(s.line, 6).map(toMap);
    const altDrop = Math.max(0, s.from.alt - s.to.alt);
    return {
      id: `p${i + 1}`,
      name,
      from: s.from.id,
      to: s.to.id,
      difficulty: s.p.difficulty,
      lengthM: Math.round(Math.hypot(s.lenM, altDrop)),
      path: simp,
      osmId: +s.p.osm,
      closedManually: s.p.closedTag || undefined,
      closedReason: s.p.closedTag ? 'OSM: kapalı' : undefined,
    };
  });

  let anonL = 0;
  const lifts = rawLifts
    .filter((l) => l.a !== l.b)
    .map((l, i) => {
      const len = Math.round(Math.hypot(lineLength(l.line), l.b.alt - l.a.alt));
      const dur = l.duration ? parseDuration(l.duration) : null;
      return {
        id: `l${i + 1}`,
        name: l.name ?? `${LIFT_LABEL[l.type]} ${++anonL}`,
        from: l.a.id,
        to: l.b.id,
        type: l.type,
        lengthM: len,
        rideMin: dur ?? Math.max(1, Math.round(len / LIFT_SPEED[l.type] / 60)),
        path: simplify(l.line, 6).map(toMap),
        osmId: +l.osm,
        downhillRide: l.type === 'gondol' || l.type === 'teleferik',
      };
    });

  // POI'ler: çerçeve içindekiler
  const inFrame = ([x, y]) => x >= x0 && x <= x0 + size && y >= y0 && y <= y0 + size;
  const pois = [];
  const poiSeen = new Set();
  const pushPoi = (t, xy, osmRef) => {
    const type = poiType(t);
    if (!type || !inFrame(xy)) return;
    const named = t.name ?? t['name:tr'];
    if (!named && ['restoran', 'kafe', 'bufe', 'otel', 'kiralama', 'okul'].includes(type)) return;
    const k = `${type}|${named ?? ''}|${Math.round(xy[0] / 30)}|${Math.round(xy[1] / 30)}`;
    if (poiSeen.has(k)) return;
    poiSeen.add(k);
    const generic = { tuvalet: 'Tuvalet', otopark: 'Otopark', ilkyardim: 'İlk yardım', gise: 'Bilet gişesi' };
    let nearest = nodeList[0];
    let nd = Infinity;
    for (const c of nodeList) {
      const d = Math.hypot(c.x - xy[0], c.y - xy[1]);
      if (d < nd) { nd = d; nearest = c; }
    }
    const [x, y] = toMap(xy);
    pois.push({
      id: `o${pois.length + 1}`,
      name: named ?? generic[type] ?? type,
      type,
      x,
      y,
      nodeId: nearest.id,
      hours: parseHours(t.opening_hours),
      phone: t.phone ?? t['contact:phone'],
      website: t.website ?? t['contact:website'],
      osmRef,
    });
  };
  for (const n of nodes.values()) if (Object.keys(n.tags).length) pushPoi(n.tags, toXY(n), `node/${n.id}`);
  for (const w of ways) {
    if (!poiType(w.tags)) continue;
    const c = coords(w);
    if (!c.length) continue;
    const xy = c.map(toXY).reduce((a, b) => [a[0] + b[0] / c.length, a[1] + b[1] / c.length], [0, 0]);
    pushPoi(w.tags, xy, `way/${w.id}`);
  }

  const center = { lat: +((bbox.north + bbox.south) / 2).toFixed(5), lon: +((bbox.west + bbox.east) / 2).toFixed(5) };
  return {
    id: meta.id,
    lat: center.lat,
    lon: center.lon,
    baseAlt: base.alt,
    summitAlt: maxAlt,
    bbox,
    metersPerUnit: +unit.toFixed(3),
    map: { nodes: mapNodes, pistes, lifts, pois },
  };
  void wayById;
}

function parseDuration(s) {
  const m = s.match(/^(?:(\d+):)?(\d+)(?::(\d+))?$/);
  if (!m) return null;
  // OSM: "mm" ya da "hh:mm" ya da "hh:mm:ss"
  if (m[3]) return Math.max(1, Math.round(+m[1] * 60 + +m[2] + +m[3] / 60));
  if (m[1]) return Math.max(1, Math.round(+m[1] * 60 + +m[2]));
  return Math.max(1, +m[2]);
}

async function fetchOsm(meta) {
  const b = [meta.lon - 0.06, meta.lat - 0.045, meta.lon + 0.06, meta.lat + 0.045].map((v) => v.toFixed(4)).join(',');
  const res = await fetch(`https://api.openstreetmap.org/api/0.6/map?bbox=${b}`, { headers: { 'User-Agent': 'KarRota-import/1.0' } });
  if (!res.ok) throw new Error(`${meta.id}: OSM HTTP ${res.status}`);
  return res.text();
}

const out = [];
for (const meta of RESORTS) {
  const xml = cacheDir ? fs.readFileSync(path.join(cacheDir, `${meta.id}.osm`), 'utf8') : await fetchOsm(meta);
  const r = await convert(meta, xml);
  console.log(
    `${meta.id}: ${r.map.nodes.length} düğüm, ${r.map.pistes.length} pist parçası, ${r.map.lifts.length} lift, ${r.map.pois.length} mekân, ` +
      `rakım ${r.baseAlt}–${r.summitAlt} m, 1 birim = ${r.metersPerUnit} m`,
  );
  out.push(r);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const header = `// BU DOSYA OTOMATİK ÜRETİLDİ: node scripts/osm-import.mjs\n// Veri © OpenStreetMap katkıcıları (ODbL) – https://www.openstreetmap.org/copyright\n// Rakımlar: AWS Terrain Tiles (Mapzen terrarium).\n// Üretim tarihi: ${new Date().toISOString().slice(0, 10)}\n/* eslint-disable */\nimport type { OsmResortData } from './types';\n\n`;
fs.writeFileSync(OUT, header + `export const OSM_RESORTS: OsmResortData[] = ${JSON.stringify(out)};\n`);
console.log('yazıldı:', path.relative(ROOT, OUT), (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
