// ÖRNEK VERİ: Koordinat ve rakımlar yaklaşık değerlerdir; pist/lift/mekân adları ve
// yerleşimleri örnek amaçlıdır. Gerçek veriler bağlandığında `services/dataSource.ts`
// içindeki `getResorts()` uzak kaynaktan aynı `Resort` tipinde veri döndürmelidir.
import type { Difficulty, Lift, LiftType, MapNode, Piste, Poi, Resort } from '../types';

interface ResortSeed {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  baseAlt: number;
  summitAlt: number;
  snowDepthCm: number;
  description: string;
  names: {
    summit: string;
    summit2: string;
    mid: string;
    eastMid: string;
    westMid: string;
    base: string;
    westBase: string;
    pistes: string[]; // 16 isim
    lifts: string[]; // 6 isim
    restaurants: string[]; // [zirve kafe, orta restoran, doğu büfe, etek restoran, otel kafe]
    hotel: string;
  };
  /** Bazı pistlerin zorluk farkı (merkez karakteri) */
  harder?: boolean;
}

const SEEDS: ResortSeed[] = [
  {
    id: 'uludag',
    name: 'Uludağ',
    city: 'Bursa',
    lat: 40.1035,
    lon: 29.1305,
    baseAlt: 1750,
    summitAlt: 2320,
    snowDepthCm: 85,
    description: "İstanbul'a en yakın büyük merkez; oteller bölgesi ve geniş pist ağı.",
    names: {
      summit: 'Zirve',
      summit2: 'Kuşaklıkaya',
      mid: 'Sarıalan İstasyonu',
      eastMid: 'Bakacak',
      westMid: 'Çobankaya',
      base: 'Oteller Bölgesi',
      westBase: 'Kirazlıyayla',
      pistes: ['Zirve İnişi', 'Kartal Kanadı', 'Çobankaya Turu', 'Kuşaklı Duvar', 'Kuşaklı Vadi', 'Sırt Geçişi', 'Sarıalan', 'Çam Yolu', 'Çam Yolu Alt', 'Kiraz Dik', 'Orman Yolu', 'Bakacak Kırmızı', 'Bakacak Gezi', 'Acemi Bahçesi', 'Yayla Bağlantı', 'Gölcük'],
      lifts: ['Sarıalan Gondol', 'Zirve Telesiyej', 'Bakacak Telesiyej', 'Kuşaklıkaya Telesiyej', 'Çobankaya Telesiyej', 'Acemi Teleskisi'],
      restaurants: ['Zirve Kafe', 'Sarıalan Restoran', 'Bakacak Büfe', 'Oteller Lokantası', 'Kayakçı Kahvesi'],
      hotel: 'Uludağ Kar Otel',
    },
  },
  {
    id: 'palandoken',
    name: 'Palandöken',
    city: 'Erzurum',
    lat: 39.8565,
    lon: 41.2875,
    baseAlt: 2200,
    summitAlt: 3176,
    snowDepthCm: 140,
    description: 'Uzun ve dik pistleri, kuru toz karıyla ünlü yüksek irtifa merkezi.',
    harder: true,
    names: {
      summit: 'Ejder Zirvesi',
      summit2: 'Konaklı Sırtı',
      mid: 'Ejder İstasyonu',
      eastMid: 'Kapıkaya',
      westMid: 'Gölet',
      base: 'Palandöken Etek',
      westBase: 'Otel Bölgesi',
      pistes: ['Ejder', 'Kartal', 'Gölet Turu', 'Konaklı Duvarı', 'Konaklı Vadi', 'Sırt Yolu', 'Ejder Alt', 'Çamlık', 'Çamlık Alt', 'Gölet Dik', 'Rüzgâr Yolu', 'Kapıkaya Kırmızı', 'Kapıkaya Gezi', 'Çocuk Parkı', 'Otel Bağlantı', 'Dadaş'],
      lifts: ['Ejder Gondol', 'Zirve Telesiyej', 'Kapıkaya Telesiyej', 'Konaklı Telesiyej', 'Gölet Telesiyej', 'Bebek Teleskisi'],
      restaurants: ['Ejder Zirve Kafe', 'Ejder Restoran', 'Kapıkaya Büfe', 'Dadaş Sofrası', 'Kar Kahvesi'],
      hotel: 'Palandöken Dağ Oteli',
    },
  },
  {
    id: 'erciyes',
    name: 'Erciyes',
    city: 'Kayseri',
    lat: 38.5375,
    lon: 35.5150,
    baseAlt: 2150,
    summitAlt: 3400,
    snowDepthCm: 120,
    description: "Türkiye'nin en geniş pist ağlarından biri; Tekir, Hacılar ve Develi kapıları.",
    names: {
      summit: 'Zirve',
      summit2: 'Hacılar Sırtı',
      mid: 'Tekir Kapı',
      eastMid: 'Hacılar Kapı',
      westMid: 'Develi',
      base: 'Tekir Etek',
      westBase: 'Hisarcık',
      pistes: ['Zirve Hattı', 'Volkan', 'Develi Turu', 'Hacılar Duvar', 'Hacılar Vadi', 'Krater Geçişi', 'Tekir', 'Kartal Yolu', 'Kartal Alt', 'Hisarcık Dik', 'Lav Yolu', 'Hacılar Kırmızı', 'Hacılar Gezi', 'Kayakçı Okulu', 'Hisarcık Bağlantı', 'Sultan'],
      lifts: ['Tekir Gondol', 'Zirve Teleferik', 'Hacılar Telesiyej', 'Sırt Telesiyej', 'Develi Telesiyej', 'Okul Teleskisi'],
      restaurants: ['Zirve Kafe', 'Tekir Restoran', 'Hacılar Büfe', 'Kayseri Mantı Evi', 'Dağ Kahvesi'],
      hotel: 'Erciyes Kayak Oteli',
    },
  },
  {
    id: 'kartalkaya',
    name: 'Kartalkaya',
    city: 'Bolu',
    lat: 40.6110,
    lon: 31.7625,
    baseAlt: 1850,
    summitAlt: 2221,
    snowDepthCm: 95,
    description: 'Çam ormanları arasında, kar kalitesi yüksek otel merkezli kayak alanı.',
    names: {
      summit: 'Kartal Tepe',
      summit2: 'Doruk',
      mid: 'Orta İstasyon',
      eastMid: 'Köroğlu',
      westMid: 'Sarıçam',
      base: 'Kartalkaya Etek',
      westBase: 'Orman Evleri',
      pistes: ['Kartal Tepe', 'Şahin', 'Sarıçam Turu', 'Doruk Duvar', 'Doruk Vadi', 'Sırt', 'Orta İniş', 'Köknar', 'Köknar Alt', 'Sarıçam Dik', 'Orman', 'Köroğlu Kırmızı', 'Köroğlu Gezi', 'Bebek Pisti', 'Evler Bağlantı', 'Abant'],
      lifts: ['Orta Gondol', 'Kartal Telesiyej', 'Köroğlu Telesiyej', 'Doruk Telesiyej', 'Sarıçam Telesiyej', 'Acemi Teleskisi'],
      restaurants: ['Doruk Kafe', 'Orta İstasyon Restoran', 'Köroğlu Büfe', 'Bolu Sofrası', 'Şömine Kafe'],
      hotel: 'Kartalkaya Çam Otel',
    },
  },
  {
    id: 'sarikamis',
    name: 'Sarıkamış',
    city: 'Kars',
    lat: 40.3275,
    lon: 42.5585,
    baseAlt: 2200,
    summitAlt: 2634,
    snowDepthCm: 110,
    description: 'Sarıçam ormanları içinde, kristal kar olarak bilinen kuru kar.',
    names: {
      summit: 'Cıbıltepe',
      summit2: 'Kristal Sırt',
      mid: 'Cıbıl İstasyonu',
      eastMid: 'Sarıçam',
      westMid: 'Kristal',
      base: 'Sarıkamış Etek',
      westBase: 'Orman Kapı',
      pistes: ['Cıbıltepe', 'Kristal Yol', 'Kristal Tur', 'Sırt Duvarı', 'Sırt Vadi', 'Tepe Geçişi', 'Cıbıl İniş', 'Ladin', 'Ladin Alt', 'Kapı Dik', 'Orman Yolu', 'Sarıçam Kırmızı', 'Sarıçam Gezi', 'Minikler', 'Kapı Bağlantı', 'Allahuekber'],
      lifts: ['Cıbıl Gondol', 'Zirve Telesiyej', 'Sarıçam Telesiyej', 'Sırt Telesiyej', 'Kristal Telesiyej', 'Minik Teleski'],
      restaurants: ['Cıbıltepe Kafe', 'Cıbıl Restoran', 'Sarıçam Büfe', 'Kars Kaz Evi', 'Orman Kahvesi'],
      hotel: 'Sarıkamış Kristal Otel',
    },
  },
  {
    id: 'davraz',
    name: 'Davraz',
    city: 'Isparta',
    lat: 37.7680,
    lon: 30.7380,
    baseAlt: 1650,
    summitAlt: 2257,
    snowDepthCm: 60,
    description: 'Eğirdir Gölü manzaralı, Akdeniz bölgesinin kayak merkezi.',
    names: {
      summit: 'Davraz Zirve',
      summit2: 'Göl Sırtı',
      mid: 'Orta İstasyon',
      eastMid: 'Gül Tepe',
      westMid: 'Kuzey Yamaç',
      base: 'Davraz Etek',
      westBase: 'Yayla',
      pistes: ['Zirve', 'Göl Manzara', 'Kuzey Turu', 'Sırt Duvarı', 'Sırt Vadi', 'Göl Geçişi', 'Orta İniş', 'Ardıç', 'Ardıç Alt', 'Yamaç Dik', 'Lavanta', 'Gül Kırmızı', 'Gül Gezi', 'Acemi Alanı', 'Yayla Bağlantı', 'Eğirdir'],
      lifts: ['Orta Telesiyej', 'Zirve Telesiyej', 'Gül Tepe Telesiyej', 'Sırt Teleskisi', 'Kuzey Telesiyej', 'Acemi Teleskisi'],
      restaurants: ['Zirve Kafe', 'Orta Restoran', 'Gül Büfe', 'Isparta Kebap', 'Lavanta Kafe'],
      hotel: 'Davraz Dağ Evi',
    },
  },
  {
    id: 'ilgaz',
    name: 'Ilgaz',
    city: 'Kastamonu',
    lat: 41.0730,
    lon: 33.7270,
    baseAlt: 1850,
    summitAlt: 2120,
    snowDepthCm: 70,
    description: 'Karadeniz ormanlarıyla çevrili, aileler için sakin bir merkez.',
    names: {
      summit: 'Yıldıztepe',
      summit2: 'Doruk Sırtı',
      mid: 'Orta İstasyon',
      eastMid: 'Göknar',
      westMid: 'Karaçam',
      base: 'Ilgaz Etek',
      westBase: 'Kadınçayı',
      pistes: ['Yıldıztepe', 'Kartal', 'Karaçam Turu', 'Doruk Duvar', 'Doruk Vadi', 'Sırt', 'Orta İniş', 'Göknar Yolu', 'Göknar Alt', 'Karaçam Dik', 'Orman', 'Göknar Kırmızı', 'Göknar Gezi', 'Çocuk Alanı', 'Çayı Bağlantı', 'Ilgaz'],
      lifts: ['Orta Telesiyej', 'Yıldız Telesiyej', 'Göknar Telesiyej', 'Doruk Teleskisi', 'Karaçam Telesiyej', 'Acemi Teleskisi'],
      restaurants: ['Yıldız Kafe', 'Orta Restoran', 'Göknar Büfe', 'Kastamonu Sofrası', 'Ormancı Kahvesi'],
      hotel: 'Ilgaz Orman Otel',
    },
  },
];

// Deterministik sözde rastgele (merkezler arasında küçük farklar için)
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const today = new Date();
function updatedMinutesAgo(min: number) {
  return new Date(today.getTime() - min * 60000).toISOString();
}

function buildResort(s: ResortSeed): Resort {
  const r = rng(s.id);
  const j = (v: number, amt = 30) => Math.round(v + (r() - 0.5) * amt);
  const span = s.summitAlt - s.baseAlt;
  const alt = (f: number) => Math.round(s.baseAlt + span * f);

  const nodes: MapNode[] = [
    { id: 'summit', name: s.names.summit, x: j(450), y: j(120), alt: s.summitAlt, kind: 'summit' },
    { id: 'summit2', name: s.names.summit2, x: j(810), y: j(210), alt: alt(0.84), kind: 'summit' },
    { id: 'mid', name: s.names.mid, x: j(470), y: j(500), alt: alt(0.5), kind: 'station' },
    { id: 'eastMid', name: s.names.eastMid, x: j(790), y: j(560), alt: alt(0.4), kind: 'station' },
    { id: 'westMid', name: s.names.westMid, x: j(190), y: j(430), alt: alt(0.58), kind: 'station' },
    { id: 'junction', name: 'Kavşak', x: j(350), y: j(710), alt: alt(0.22), kind: 'junction' },
    { id: 'westBase', name: s.names.westBase, x: j(190), y: j(820), alt: alt(0.08), kind: 'station' },
    { id: 'beginnerTop', name: 'Acemi Tepesi', x: j(700, 16), y: j(770, 16), alt: alt(0.08), kind: 'junction' },
    { id: 'base', name: s.names.base, x: j(520, 16), y: j(905, 10), alt: s.baseAlt, kind: 'base' },
  ];
  const n = (id: string) => nodes.find((x) => x.id === id)!;
  const dist = (a: string, b: string) => {
    const A = n(a);
    const B = n(b);
    // Harita birimi ≈ 4 m (yaklaşık 4 km genişlik), irtifa farkı eklenir
    const horiz = Math.hypot(A.x - B.x, A.y - B.y) * 4;
    return Math.round(Math.hypot(horiz, A.alt - B.alt) * 1.15);
  };

  const P = s.names.pistes;
  const hard = (d: Difficulty): Difficulty => (s.harder && d === 'red' ? 'black' : d);
  const pisteDefs: [string, string, Difficulty, number][] = [
    ['summit', 'mid', hard('red'), 0.25],
    ['summit', 'mid', 'black', -0.15],
    ['summit', 'westMid', 'blue', 0.2],
    ['summit2', 'eastMid', 'black', -0.2],
    ['summit2', 'eastMid', 'blue', 0.3],
    ['summit', 'summit2', 'blue', -0.2],
    ['mid', 'base', 'blue', 0.15],
    ['mid', 'junction', 'green', -0.2],
    ['junction', 'base', 'green', 0.2],
    ['westMid', 'westBase', hard('red'), -0.15],
    ['westMid', 'junction', 'blue', 0.25],
    ['eastMid', 'base', 'red', -0.2],
    ['eastMid', 'beginnerTop', 'green', 0.2],
    ['beginnerTop', 'base', 'green', -0.3],
    ['westBase', 'base', 'green', 0.15],
    ['mid', 'eastMid', 'blue', -0.15],
  ];
  // Bazı pistler örnek olarak elle kapalı
  const closedIdx = new Set([Math.floor(r() * 6), 9 + Math.floor(r() * 3)]);
  const reasons = ['Kuvvetli rüzgâr', 'Pist bakımı', 'Çığ önlemi', 'Yetersiz kar'];
  const pistes: Piste[] = pisteDefs.map(([from, to, difficulty, bend], i) => ({
    id: `p${i + 1}`,
    name: P[i],
    from,
    to,
    difficulty,
    lengthM: dist(from, to),
    bend,
    closedManually: closedIdx.has(i),
    closedReason: closedIdx.has(i) ? reasons[i % reasons.length] : undefined,
    updatedAt: updatedMinutesAgo(Math.round(r() * 90) + 5),
  }));

  const L = s.names.lifts;
  const liftTypes: LiftType[] = [
    'gondol',
    L[1].toLowerCase().includes('teleferik') ? 'teleferik' : 'telesiyej',
    'telesiyej',
    L[3].toLowerCase().includes('teleski') ? 'teleski' : 'telesiyej',
    'telesiyej',
    'teleski',
  ];
  const liftDefs: [string, string][] = [
    ['base', 'mid'],
    ['mid', 'summit'],
    ['base', 'eastMid'],
    ['eastMid', 'summit2'],
    ['westBase', 'westMid'],
    ['base', 'beginnerTop'],
  ];
  const closedLift = 2 + Math.floor(r() * 3);
  const speeds: Record<LiftType, number> = { gondol: 5, teleferik: 8, telesiyej: 3.5, teleski: 2.5 };
  const lifts: Lift[] = liftDefs.map(([from, to], i) => {
    const len = dist(from, to);
    const type = liftTypes[i];
    return {
      id: `l${i + 1}`,
      name: L[i],
      from,
      to,
      type,
      lengthM: len,
      rideMin: Math.max(2, Math.round(len / speeds[type] / 60)),
      queueMin: Math.round(r() * 14) + (i === 0 ? 6 : 1),
      closedManually: i === closedLift,
      closedReason: i === closedLift ? 'Kuvvetli rüzgâr' : undefined,
      updatedAt: updatedMinutesAgo(Math.round(r() * 60) + 3),
      downhillRide: type === 'gondol' || type === 'teleferik',
    };
  });

  const R = s.names.restaurants;
  const allWeek = [0, 1, 2, 3, 4, 5, 6];
  const pois: Poi[] = [
    {
      id: 'f1', name: R[0], type: 'kafe', x: n('summit').x + 28, y: n('summit').y + 14, nodeId: 'summit',
      hours: [{ days: allWeek, open: '09:30', close: '16:00' }], priceLevel: 2, rating: 4.5, crowd: 'kalabalik',
      menu: [{ name: 'Sıcak çikolata', price: 140 }, { name: 'Salep', price: 120 }, { name: 'Tost', price: 180 }, { name: 'Gözleme', price: 210 }],
      photos: ['https://picsum.photos/seed/' + s.id + 'cafe1/400/260', 'https://picsum.photos/seed/' + s.id + 'cafe2/400/260'],
      reviews: [
        { user: 'Elif K.', rating: 5, text: 'Manzara inanılmaz, salep çok iyi.', date: '2026-12-08' },
        { user: 'Mert A.', rating: 4, text: 'Öğlen çok kalabalık oluyor ama değer.', date: '2026-12-05' },
      ],
    },
    {
      id: 'f2', name: R[1], type: 'restoran', x: n('mid').x - 40, y: n('mid').y + 10, nodeId: 'mid',
      hours: [{ days: allWeek, open: '11:00', close: '17:30' }], priceLevel: 3, rating: 4.2, crowd: 'normal',
      menu: [{ name: 'Izgara köfte', price: 420 }, { name: 'Mercimek çorbası', price: 160 }, { name: 'Kuru fasulye pilav', price: 330 }, { name: 'Sütlaç', price: 150 }],
      photos: ['https://picsum.photos/seed/' + s.id + 'rest1/400/260'],
      reviews: [
        { user: 'Can T.', rating: 4, text: 'Çorbası tam kayak sonrası ilaç gibi.', date: '2026-12-09' },
        { user: 'Zeynep S.', rating: 4, text: 'Fiyatlar biraz yüksek, porsiyonlar doyurucu.', date: '2026-12-02' },
      ],
    },
    {
      id: 'f3', name: R[2], type: 'bufe', x: n('eastMid').x + 26, y: n('eastMid').y - 18, nodeId: 'eastMid',
      hours: [{ days: [1, 2, 3, 4, 5], open: '10:00', close: '15:30' }, { days: [0, 6], open: '09:00', close: '16:30' }], priceLevel: 1, rating: 3.9, crowd: 'sakin',
      menu: [{ name: 'Simit', price: 40 }, { name: 'Çay', price: 30 }, { name: 'Sandviç', price: 140 }],
      photos: ['https://picsum.photos/seed/' + s.id + 'bufe/400/260'],
      reviews: [{ user: 'Okan Y.', rating: 4, text: 'Hızlı ve ucuz, çayı taze.', date: '2026-12-10' }],
    },
    {
      id: 'f4', name: R[3], type: 'restoran', x: n('base').x - 70, y: n('base').y - 26, nodeId: 'base',
      hours: [{ days: allWeek, open: '08:00', close: '22:00' }], priceLevel: 2, rating: 4.6, crowd: 'normal',
      menu: [{ name: 'Yöresel tabak', price: 380 }, { name: 'Pide', price: 260 }, { name: 'Ayran', price: 50 }, { name: 'Künefe', price: 220 }],
      photos: ['https://picsum.photos/seed/' + s.id + 'rest2/400/260', 'https://picsum.photos/seed/' + s.id + 'rest3/400/260'],
      reviews: [
        { user: 'Ayşe D.', rating: 5, text: 'Akşam yemeği için en iyisi.', date: '2026-12-07' },
        { user: 'Burak E.', rating: 4, text: 'Servis biraz yavaş ama lezzetli.', date: '2026-12-01' },
      ],
    },
    {
      id: 'f5', name: R[4], type: 'kafe', x: n('westBase').x + 30, y: n('westBase').y + 16, nodeId: 'westBase',
      hours: [{ days: allWeek, open: '08:30', close: '14:00' }], priceLevel: 1, rating: 4.1, crowd: 'sakin',
      menu: [{ name: 'Filtre kahve', price: 90 }, { name: 'Kurabiye', price: 60 }],
      photos: ['https://picsum.photos/seed/' + s.id + 'cafe3/400/260'],
      reviews: [{ user: 'Deniz U.', rating: 4, text: 'Sakin ve sıcak bir mola yeri.', date: '2026-12-06' }],
    },
    { id: 'h1', name: s.names.hotel, type: 'otel', x: n('base').x + 95, y: n('base').y + 30, nodeId: 'base', hours: [{ days: allWeek, open: '00:00', close: '23:59' }] },
    { id: 'k1', name: 'Kayak Kiralama', type: 'kiralama', x: n('base').x + 40, y: n('base').y - 30, nodeId: 'base', hours: [{ days: allWeek, open: '08:00', close: '18:00' }] },
    { id: 'k2', name: 'Orta Kiralama', type: 'kiralama', x: n('mid').x + 34, y: n('mid').y + 34, nodeId: 'mid', hours: [{ days: allWeek, open: '09:00', close: '16:00' }] },
    { id: 't1', name: 'Tuvalet (Etek)', type: 'tuvalet', x: n('base').x - 30, y: n('base').y + 30, nodeId: 'base' },
    { id: 't2', name: 'Tuvalet (Orta)', type: 'tuvalet', x: n('mid').x + 40, y: n('mid').y - 24, nodeId: 'mid' },
    { id: 't3', name: 'Tuvalet (Zirve)', type: 'tuvalet', x: n('summit').x - 34, y: n('summit').y + 20, nodeId: 'summit' },
    { id: 't4', name: 'Tuvalet (Doğu)', type: 'tuvalet', x: n('eastMid').x - 32, y: n('eastMid').y + 24, nodeId: 'eastMid' },
    { id: 'a1', name: 'İlk Yardım Merkezi', type: 'ilkyardim', x: n('base').x + 10, y: n('base').y + 40, nodeId: 'base', phone: '112' },
    { id: 'a2', name: 'Kayak Devriyesi', type: 'ilkyardim', x: n('mid').x - 10, y: n('mid').y - 38, nodeId: 'mid', phone: '112' },
    { id: 'o1', name: 'Ana Otopark', type: 'otopark', x: n('base').x - 120, y: n('base').y + 40, nodeId: 'base' },
    { id: 's1', name: 'Kayak Okulu', type: 'okul', x: n('beginnerTop').x + 40, y: n('beginnerTop').y + 40, nodeId: 'beginnerTop', hours: [{ days: allWeek, open: '09:00', close: '16:00' }] },
    { id: 'g1', name: 'Bilet Gişesi', type: 'gise', x: n('base').x + 60, y: n('base').y + 4, nodeId: 'base', hours: [{ days: allWeek, open: '08:00', close: '16:00' }] },
  ];

  // Harita ~4 km x 4 km; 1000 birim ≈ 0.036° enlem
  const latSpan = 0.036;
  const lonSpan = 0.036 / Math.cos((s.lat * Math.PI) / 180);
  return {
    id: s.id,
    name: s.name,
    city: s.city,
    lat: s.lat,
    lon: s.lon,
    baseAlt: s.baseAlt,
    summitAlt: s.summitAlt,
    bbox: { north: s.lat + latSpan / 2, south: s.lat - latSpan / 2, west: s.lon - lonSpan / 2, east: s.lon + lonSpan / 2 },
    liftOpen: '09:00',
    liftClose: '16:30',
    snowDepthCm: s.snowDepthCm,
    description: s.description,
    map: { nodes, pistes, lifts, pois },
  };
}

export const RESORTS: Resort[] = SEEDS.map(buildResort);

export function getResort(id: string | undefined | null): Resort {
  return RESORTS.find((r) => r.id === id) ?? RESORTS[0];
}
