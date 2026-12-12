// Dağ hava durumu: Open-Meteo (https://open-meteo.com) – API anahtarı gerektirmez.
// Zirve ve etek için aynı koordinatta farklı `elevation` değerleriyle tek istekte iki tahmin alınır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Resort } from '../types';

export interface CurrentWeather {
  temp: number;
  feels: number;
  wind: number; // km/sa
  windDir: number;
  gusts: number;
  humidity: number;
  visibility: number; // m
  cloud: number; // %
  code: number;
  isDay: boolean;
}

export interface HourForecast {
  time: string;
  temp: number;
  snowCm: number;
  code: number;
  wind: number;
  gusts: number;
  visibility: number;
  precipProb: number;
  uv: number;
}

export interface DayForecast {
  date: string;
  tMax: number;
  tMin: number;
  snowCm: number;
  windMax: number;
  gustMax: number;
  uvMax: number;
  sunrise: string;
  sunset: string;
  code: number;
  score: number;
  comment: string;
}

export interface AltitudeWeather {
  elevation: number;
  current: CurrentWeather;
  hourly: HourForecast[]; // şu andan itibaren 24 saat
  daily: DayForecast[]; // 7 gün
  /** Open-Meteo model kar kalınlığı (cm); örnek veride yok */
  snowDepthCm?: number;
}

export type WarningKind = 'ruzgar' | 'sis' | 'tipi' | 'soguk' | 'cig' | 'uv';

export interface WeatherWarning {
  kind: WarningKind;
  level: 'sari' | 'turuncu' | 'kirmizi';
  title: string;
  text: string;
}

export interface ResortWeather {
  resortId: string;
  fetchedAt: number;
  sample: boolean; // çevrimdışı örnek veri mi
  summit: AltitudeWeather;
  base: AltitudeWeather;
  overnightSnowCm: number;
  last24hSnowCm: number;
  warnings: WeatherWarning[];
}

// ---- WMO hava kodları ----
export function weatherText(code: number): string {
  if (code === 0) return 'Açık';
  if (code === 1) return 'Çoğunlukla açık';
  if (code === 2) return 'Parçalı bulutlu';
  if (code === 3) return 'Kapalı';
  if (code === 45 || code === 48) return 'Sisli';
  if (code >= 51 && code <= 57) return 'Çisenti';
  if (code >= 61 && code <= 67) return 'Yağmurlu';
  if (code === 71) return 'Hafif kar';
  if (code === 73) return 'Kar yağışlı';
  if (code === 75) return 'Yoğun kar';
  if (code === 77) return 'Kar taneleri';
  if (code === 80 || code === 81 || code === 82) return 'Sağanak';
  if (code === 85) return 'Kar sağanağı';
  if (code === 86) return 'Yoğun kar sağanağı';
  if (code >= 95) return 'Fırtına';
  return 'Bilinmiyor';
}

export function weatherIcon(code: number, isDay = true): string {
  if (code === 0) return isDay ? '☀️' : '🌙';
  if (code <= 2) return isDay ? '🌤️' : '☁️';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 67) return '🌧️';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '🌨️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}

const isSnowCode = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isFog = (c: number) => c === 45 || c === 48;

// ---- Kayak günü puanı ----
export function skiScore(d: Omit<DayForecast, 'score' | 'comment'>, prevNightSnow = 0): { score: number; comment: string } {
  let s = 6;
  const fresh = d.snowCm + prevNightSnow;
  const factors: { w: number; text: string }[] = [];
  if (fresh >= 20) { s += 3; factors.push({ w: 3, text: 'Bol taze toz kar' }); }
  else if (fresh >= 10) { s += 2; factors.push({ w: 2, text: 'Taze kar' }); }
  else if (fresh >= 3) { s += 1; factors.push({ w: 1, text: 'Biraz taze kar' }); }

  if (d.code <= 1) { s += 1.5; factors.push({ w: 1.5, text: 'güneş' }); }
  else if (d.code === 2) { s += 0.8; factors.push({ w: 0.8, text: 'parçalı güneş' }); }
  if (isFog(d.code)) { s -= 2; factors.push({ w: -2, text: 'Sis: görüş düşük' }); }
  if (d.code === 75 || d.code === 86) { s -= 1; factors.push({ w: -1, text: 'Yoğun kar: görüş azalır' }); }
  if (d.code >= 61 && d.code <= 67) { s -= 2.5; factors.push({ w: -2.5, text: 'Yağmur: ıslak kar' }); }

  if (d.gustMax > 70) { s -= 4; factors.push({ w: -4, text: 'Sert rüzgâr: liftler kapanabilir' }); }
  else if (d.gustMax > 50) { s -= 2.5; factors.push({ w: -2.5, text: 'Kuvvetli rüzgâr: üst liftler riskli' }); }
  else if (d.gustMax > 35) { s -= 1; factors.push({ w: -1, text: 'Rüzgârlı' }); }

  if (d.tMax > 5) { s -= 1.5; factors.push({ w: -1.5, text: 'Ilık hava: öğleden sonra kar ağırlaşır' }); }
  if (d.tMin < -20) { s -= 1.5; factors.push({ w: -1.5, text: 'Dondurucu soğuk' }); }

  const score = Math.max(1, Math.min(10, Math.round(s * 2) / 2));
  const pos = factors.filter((f) => f.w > 0).sort((a, b) => b.w - a.w);
  const neg = factors.filter((f) => f.w < 0).sort((a, b) => a.w - b.w);
  let comment: string;
  if (neg.length && neg[0].w <= -2.5) comment = neg[0].text + (score >= 6 ? ', yine de kayılabilir.' : '.');
  else if (pos.length >= 2 && score >= 8) comment = `${capital(pos[0].text)} + ${pos[1].text}: harika gün!`;
  else if (score >= 8) comment = `${capital(pos[0]?.text ?? 'Güzel koşullar')}: harika gün!`;
  else if (score >= 6) comment = neg[0] ? `İyi gün; ${neg[0].text.toLowerCase()}.` : 'Keyifli bir kayak günü.';
  else if (score >= 4) comment = neg[0]?.text ? `${neg[0].text}. Dikkatli ol.` : 'Vasat koşullar.';
  else comment = 'Kayak için zor bir gün, alternatif plan yap.';
  return { score, comment };
}

function capital(t: string) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// ---- Uyarılar ----
export function buildWarnings(summit: AltitudeWeather, last48hSnow: number): WeatherWarning[] {
  const w: WeatherWarning[] = [];
  const next = summit.hourly.slice(0, 24);
  const maxGust = Math.max(summit.current.gusts, ...next.map((h) => h.gusts));
  const maxWind = Math.max(summit.current.wind, ...next.map((h) => h.wind));
  const minVis = Math.min(summit.current.visibility, ...next.slice(0, 12).map((h) => h.visibility));
  const next24Snow = next.reduce((a, h) => a + h.snowCm, 0);
  const minFeels = Math.min(summit.current.feels, ...next.map((h) => h.temp));
  const uv = Math.max(...next.map((h) => h.uv), 0);

  if (maxGust >= 60 || maxWind >= 45) {
    w.push({ kind: 'ruzgar', level: maxGust >= 80 ? 'kirmizi' : 'turuncu', title: 'Kuvvetli rüzgâr', text: `Hamlelerde ${Math.round(maxGust)} km/sa. Üst liftler ve teleferik kapanabilir.` });
  } else if (maxGust >= 45) {
    w.push({ kind: 'ruzgar', level: 'sari', title: 'Rüzgârlı', text: `Hamlelerde ${Math.round(maxGust)} km/sa. Telesiyejlerde sallantı olabilir.` });
  }
  if (minVis < 1000) {
    w.push({ kind: 'sis', level: minVis < 300 ? 'kirmizi' : 'turuncu', title: 'Sis / düşük görüş', text: `Görüş ${Math.round(minVis)} metreye kadar düşebilir. Bilmediğin pistlere girme, gözlüğünü kontrastlı camla değiştir.` });
  }
  const snowyWindy = next.some((h) => h.snowCm > 0.3 && h.wind >= 35);
  if (snowyWindy) {
    w.push({ kind: 'tipi', level: 'turuncu', title: 'Tipi', text: 'Rüzgârla birlikte kar savruluyor; görüş aniden sıfıra yakın olabilir.' });
  }
  if (minFeels <= -20) {
    w.push({ kind: 'soguk', level: minFeels <= -28 ? 'kirmizi' : 'turuncu', title: 'Aşırı soğuk', text: `Hissedilen ${Math.round(minFeels)}°C. Donma riskine karşı yüzünü kapat, sık mola ver.` });
  }
  const avalancheSnow = last48hSnow + next24Snow;
  const warming = summit.daily[0] && summit.daily[0].tMax > 0;
  if (avalancheSnow >= 30 || (avalancheSnow >= 20 && (warming || maxWind >= 40))) {
    w.push({ kind: 'cig', level: avalancheSnow >= 50 ? 'kirmizi' : 'turuncu', title: 'Çığ riski', text: `Son 48 saatte ve önümüzdeki 24 saatte toplam ~${Math.round(avalancheSnow)} cm kar. Pist dışına çıkma, işaretli alanlarda kal.` });
  }
  if (uv >= 6) {
    w.push({ kind: 'uv', level: uv >= 8 ? 'turuncu' : 'sari', title: 'UV yüksek', text: `UV indeksi ${Math.round(uv)}. Güneş gözlüğü ve güneş kremi kullan; kar ışığı iki kat yansıtır.` });
  }
  return w;
}

// ---- Ne giymeliyim? ----
export function clothingAdvice(feels: number, wind: number, snowing: boolean): { layer: string; items: string }[] {
  const out: { layer: string; items: string }[] = [];
  if (feels <= -15) out.push({ layer: '1. kat (iç)', items: 'Kalın termal içlik (merinos yün), uzun termal tayt' });
  else if (feels <= 0) out.push({ layer: '1. kat (iç)', items: 'Termal içlik ve tayt (pamuk değil, ter atan kumaş)' });
  else out.push({ layer: '1. kat (iç)', items: 'İnce, ter atan sentetik/merinos içlik' });

  if (feels <= -10) out.push({ layer: '2. kat (ara)', items: 'Polar + ince şişme yelek' });
  else if (feels <= 2) out.push({ layer: '2. kat (ara)', items: 'Polar veya yünlü ara katman' });
  else out.push({ layer: '2. kat (ara)', items: 'İnce polar (sıcakta çıkarılabilir)' });

  out.push({ layer: '3. kat (dış)', items: snowing ? 'Su geçirmez, kapüşonlu kayak montu ve pantolonu' : wind > 30 ? 'Rüzgâr geçirmez kayak montu ve pantolonu' : 'Kayak montu ve pantolonu (havalandırma fermuarları açık)' });

  const acc: string[] = ['kask', 'kayak gözlüğü'];
  if (feels <= -10 || wind > 35) acc.push('boyunluk/balaklava');
  acc.push(feels <= -8 ? 'kalın eldiven veya lobster eldiven' : 'su geçirmez eldiven');
  if (feels <= -15) acc.push('el ısıtıcı');
  out.push({ layer: 'Aksesuar', items: acc.join(', ') });
  return out;
}

// ---- Open-Meteo ----
const API = 'https://api.open-meteo.com/v1/forecast';

interface OMResponse {
  elevation: number;
  current: Record<string, number | string>;
  hourly: Record<string, (number | string)[]>;
  daily: Record<string, (number | string)[]>;
}

export function buildUrl(resort: Resort): string {
  const params = new URLSearchParams({
    latitude: `${resort.lat},${resort.lat}`,
    longitude: `${resort.lon},${resort.lon}`,
    elevation: `${resort.summitAlt},${resort.baseAlt}`,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,visibility,weather_code,is_day',
    hourly: 'temperature_2m,snowfall,snow_depth,weather_code,wind_speed_10m,wind_gusts_10m,visibility,precipitation_probability,uv_index',
    daily: 'temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max,sunrise,sunset,weather_code',
    timezone: 'Europe/Istanbul',
    forecast_days: '7',
    past_days: '2',
  });
  return `${API}?${params.toString()}`;
}

function num(v: unknown, d = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : d;
}

export function parseAltitude(r: OMResponse, now = new Date()): { alt: AltitudeWeather; past: { overnight: number; last24: number; last48: number } } {
  const c = r.current;
  const H = r.hourly;
  const times = H.time as string[];
  const nowKey = localHourKey(now);
  let idx = times.findIndex((t) => t >= nowKey);
  if (idx < 0) idx = 0;
  const hourAt = (i: number): HourForecast => ({
    time: times[i],
    temp: num(H.temperature_2m[i]),
    snowCm: num(H.snowfall[i]),
    code: num(H.weather_code[i]),
    wind: num(H.wind_speed_10m[i]),
    gusts: num(H.wind_gusts_10m[i]),
    visibility: num(H.visibility[i], 10000),
    precipProb: num(H.precipitation_probability[i]),
    uv: num(H.uv_index[i]),
  });
  const hourly = Array.from({ length: Math.min(24, times.length - idx) }, (_, k) => hourAt(idx + k));

  // Geçmiş kar: dün 22:00 → bugün 08:00, son 24/48 saat
  let overnight = 0, last24 = 0, last48 = 0;
  const today = nowKey.slice(0, 10);
  const yesterday = localHourKey(new Date(now.getTime() - 86400000)).slice(0, 10);
  for (let i = 0; i < idx; i++) {
    const t = times[i];
    const s = num(H.snowfall[i]);
    if (idx - i <= 24) last24 += s;
    if (idx - i <= 48) last48 += s;
    const hh = Number(t.slice(11, 13));
    if ((t.startsWith(yesterday) && hh >= 22) || (t.startsWith(today) && hh < 8)) overnight += s;
  }

  const D = r.daily;
  const dTimes = D.time as string[];
  const startDay = Math.max(0, dTimes.indexOf(today));
  const daily: DayForecast[] = [];
  for (let i = startDay; i < Math.min(dTimes.length, startDay + 7); i++) {
    const base = {
      date: dTimes[i],
      tMax: num(D.temperature_2m_max[i]),
      tMin: num(D.temperature_2m_min[i]),
      snowCm: num(D.snowfall_sum[i]),
      windMax: num(D.wind_speed_10m_max[i]),
      gustMax: num(D.wind_gusts_10m_max[i]),
      uvMax: num(D.uv_index_max[i]),
      sunrise: String(D.sunrise[i]),
      sunset: String(D.sunset[i]),
      code: num(D.weather_code[i]),
    };
    const prevSnow = i > 0 ? num(D.snowfall_sum[i - 1]) * 0.4 : 0;
    daily.push({ ...base, ...skiScore(base, prevSnow) });
  }

  return {
    alt: {
      elevation: r.elevation,
      current: {
        temp: num(c.temperature_2m),
        feels: num(c.apparent_temperature),
        wind: num(c.wind_speed_10m),
        windDir: num(c.wind_direction_10m),
        gusts: num(c.wind_gusts_10m),
        humidity: num(c.relative_humidity_2m),
        visibility: num(c.visibility, 10000),
        cloud: num(c.cloud_cover),
        code: num(c.weather_code),
        isDay: num(c.is_day, 1) === 1,
      },
      hourly,
      daily,
      snowDepthCm: Array.isArray(H.snow_depth) && typeof H.snow_depth[idx] === 'number' ? Math.round((H.snow_depth[idx] as number) * 100) : undefined,
    },
    past: { overnight, last24, last48 },
  };
}

function localHourKey(d: Date): string {
  // Open-Meteo saatleri Europe/Istanbul (UTC+3, yaz saati yok)
  const t = new Date(d.getTime() + 3 * 3600000);
  return t.toISOString().slice(0, 13) + ':00';
}

const CACHE_KEY = (id: string) => `weather:${id}`;
const CACHE_MS = 10 * 60 * 1000; // Open-Meteo verisi 15 dk aralıkla güncellenir; 10 dk önbellek yeterli

export async function getResortWeather(resort: Resort, opts: { force?: boolean } = {}): Promise<ResortWeather> {
  const cachedRaw = await AsyncStorage.getItem(CACHE_KEY(resort.id)).catch(() => null);
  const cached: ResortWeather | null = cachedRaw ? JSON.parse(cachedRaw) : null;
  if (cached && !cached.sample && !opts.force && Date.now() - cached.fetchedAt < CACHE_MS) return cached;
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(buildUrl(resort), { signal: ctrl.signal });
    clearTimeout(to);
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const json = (await res.json()) as OMResponse[] | OMResponse;
    const arr = Array.isArray(json) ? json : [json];
    const s = parseAltitude(arr[0]);
    const b = parseAltitude(arr[1] ?? arr[0]);
    const data: ResortWeather = {
      resortId: resort.id,
      fetchedAt: Date.now(),
      sample: false,
      summit: s.alt,
      base: b.alt,
      overnightSnowCm: round1(s.past.overnight),
      last24hSnowCm: round1(s.past.last24),
      warnings: buildWarnings(s.alt, s.past.last48),
    };
    await AsyncStorage.setItem(CACHE_KEY(resort.id), JSON.stringify(data)).catch(() => {});
    return data;
  } catch {
    // Dağda internet yoksa: son önbellek, o da yoksa örnek veri
    if (cached) return cached;
    return sampleWeather(resort);
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Kar kalınlığı: önce işletme/canlı veri, yoksa Open-Meteo (zirve) – örnek veride yok */
export function snowDepthOf(resort: Resort, w: ResortWeather | null | undefined): number | undefined {
  if (typeof resort.snowDepthCm === 'number') return resort.snowDepthCm;
  if (w && !w.sample && typeof w.summit.snowDepthCm === 'number') return w.summit.snowDepthCm;
  return undefined;
}

// ---- Çevrimdışı örnek veri ----
export function sampleWeather(resort: Resort, now = new Date()): ResortWeather {
  let h = 0;
  for (const ch of resort.id) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const rnd = (k: number) => ((Math.sin(h * 13.37 + k * 7.77) + 1) / 2);
  const mk = (elev: number, offset: number): AltitudeWeather => {
    const baseT = -4 - (elev - 1800) / 160 + offset;
    const hourly: HourForecast[] = Array.from({ length: 24 }, (_, i) => {
      const t = new Date(now.getTime() + i * 3600000);
      const hr = t.getHours();
      const diurnal = Math.sin(((hr - 8) / 24) * Math.PI * 2) * 3;
      const snowy = rnd(i + 3) > 0.72;
      const code = snowy ? (rnd(i) > 0.8 ? 75 : 73) : rnd(i + 9) > 0.6 ? 2 : rnd(i + 5) > 0.85 ? 45 : 1;
      return {
        time: localHourKey(t),
        temp: Math.round((baseT + diurnal) * 10) / 10,
        snowCm: snowy ? Math.round(rnd(i + 1) * 30) / 10 : 0,
        code,
        wind: Math.round(10 + rnd(i + 2) * 30 + (elev > 2500 ? 10 : 0)),
        gusts: Math.round(20 + rnd(i + 4) * 45 + (elev > 2500 ? 15 : 0)),
        visibility: code === 45 ? 600 : snowy ? 2500 : 20000,
        precipProb: snowy ? 80 : Math.round(rnd(i + 6) * 30),
        uv: hr >= 10 && hr <= 15 ? Math.round(3 + rnd(i) * 5) : 0,
      };
    });
    const daily: DayForecast[] = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getTime() + i * 86400000);
      const snow = rnd(i + 20) > 0.55 ? Math.round(rnd(i + 21) * 25) : 0;
      const code = snow > 12 ? 75 : snow > 0 ? 73 : rnd(i + 22) > 0.5 ? 1 : 3;
      const ds = localHourKey(d).slice(0, 10);
      const base = {
        date: ds,
        tMax: Math.round(baseT + 3 + rnd(i + 23) * 3),
        tMin: Math.round(baseT - 5 - rnd(i + 24) * 4),
        snowCm: snow,
        windMax: Math.round(15 + rnd(i + 25) * 35),
        gustMax: Math.round(25 + rnd(i + 26) * 55),
        uvMax: Math.round(3 + rnd(i + 27) * 5),
        sunrise: `${ds}T07:${String(20 + (h % 20)).padStart(2, '0')}`,
        sunset: `${ds}T16:${String(40 + (h % 15)).padStart(2, '0')}`,
        code,
      };
      return { ...base, ...skiScore(base) };
    });
    const h0 = hourly[0];
    return {
      elevation: elev,
      current: { temp: h0.temp, feels: Math.round(h0.temp - h0.wind / 6), wind: h0.wind, windDir: Math.round(rnd(30) * 360), gusts: h0.gusts, humidity: Math.round(60 + rnd(31) * 35), visibility: h0.visibility, cloud: Math.round(rnd(32) * 100), code: h0.code, isDay: now.getHours() >= 7 && now.getHours() < 17 },
      hourly,
      daily,
    };
  };
  const summit = mk(resort.summitAlt, 0);
  const base = mk(resort.baseAlt, 2);
  const overnight = Math.round(rnd(40) * 18);
  return {
    resortId: resort.id,
    fetchedAt: now.getTime(),
    sample: true,
    summit,
    base,
    overnightSnowCm: overnight,
    last24hSnowCm: overnight + Math.round(rnd(41) * 5),
    warnings: buildWarnings(summit, overnight * 1.5),
  };
}
