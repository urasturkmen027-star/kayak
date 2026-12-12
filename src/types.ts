// KarRota ortak veri tipleri. Gerçek veri kaynakları bağlanırken bu tipler sözleşme görevi görür.

export type Difficulty = 'green' | 'blue' | 'red' | 'black';
export type Level = 'baslangic' | 'orta' | 'ileri';

/** Harita koordinatları 0..1000 aralığındadır (x: batı→doğu, y: kuzey→güney). */
export interface MapNode {
  id: string;
  name: string;
  x: number;
  y: number;
  alt: number;
  kind: 'base' | 'station' | 'summit' | 'junction';
}

export interface Piste {
  id: string;
  name: string;
  from: string; // üst düğüm
  to: string; // alt düğüm
  difficulty: Difficulty;
  lengthM: number;
  /** Elle kapatıldı mı (hava, bakım vb.). Saat bazlı kapanış ayrıca hesaplanır. */
  closedManually?: boolean;
  closedReason?: string;
  updatedAt: string; // ISO
  /** Çizim için eğrilik (-1..1); `path` yoksa kullanılır */
  bend?: number;
  /** Gerçek çizgi (harita koordinatları, üstten alta) */
  path?: [number, number][];
  /** OpenStreetMap way kimliği */
  osmId?: number;
}

export type LiftType = 'teleferik' | 'gondol' | 'telesiyej' | 'teleski';

export interface Lift {
  id: string;
  name: string;
  from: string; // alt düğüm
  to: string; // üst düğüm
  type: LiftType;
  lengthM: number;
  rideMin: number;
  /** Kuyruk (dk) yalnızca canlı veri ya da kullanıcı bildirimiyle bilinir */
  queueMin?: number;
  closedManually?: boolean;
  closedReason?: string;
  updatedAt: string;
  /** Gondol/teleferikle aşağı iniş yapılabilir mi */
  downhillRide?: boolean;
  /** Gerçek hat (harita koordinatları, alttan üste) */
  path?: [number, number][];
  osmId?: number;
}

export type PoiType =
  | 'restoran'
  | 'kafe'
  | 'bufe'
  | 'otel'
  | 'kiralama'
  | 'tuvalet'
  | 'ilkyardim'
  | 'otopark'
  | 'okul'
  | 'gise';

export interface OpeningHours {
  /** 0=Pazar ... 6=Cumartesi; tanımlanmayan gün kapalı sayılır */
  days: number[];
  open: string; // "09:00"
  close: string; // "17:00"
}

export interface Review {
  user: string;
  rating: number;
  text: string;
  date: string;
}

export interface Poi {
  id: string;
  name: string;
  type: PoiType;
  x: number;
  y: number;
  nodeId: string; // rotalama için en yakın düğüm
  hours?: OpeningHours[];
  priceLevel?: 1 | 2 | 3;
  menu?: { name: string; price: number }[];
  photos?: string[];
  rating?: number;
  reviews?: Review[];
  crowd?: 'sakin' | 'normal' | 'kalabalik';
  phone?: string;
  website?: string;
  /** OpenStreetMap kaynağı, ör. "node/123" */
  osmRef?: string;
}

export interface ResortMap {
  nodes: MapNode[];
  pistes: Piste[];
  lifts: Lift[];
  pois: Poi[];
}

export interface Resort {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  baseAlt: number;
  summitAlt: number;
  /** Harita koordinatlarının coğrafi sınırları */
  bbox: { north: number; south: number; west: number; east: number };
  liftOpen: string;
  liftClose: string;
  /** Lift saatleri işletmeden doğrulanmadıysa true (genel sezon saatleri) */
  hoursEstimated?: boolean;
  /** Kar kalınlığı yalnızca canlı veriden gelir */
  snowDepthCm?: number;
  /** 1 harita birimi kaç metre */
  metersPerUnit: number;
  description: string;
  map: ResortMap;
}

export type ReportKind = 'kuyruk_uzun' | 'kar_buzlu' | 'pist_kapali' | 'toz_kar' | 'restoran_kapali';

export interface StatusReport {
  id: string;
  resortId: string;
  kind: ReportKind;
  createdAt: number;
  confirmations: number;
  confirmedByMe?: boolean;
  userName: string;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  alt: number;
  t: number; // ms
  speed?: number | null; // m/s
  acc?: number | null;
}

export interface TrackSegment {
  kind: 'run' | 'lift';
  start: number; // indeks
  end: number;
  altChange: number;
  distanceM: number;
  maxSpeedKmh: number;
  pisteId?: string;
  pisteName?: string;
  difficulty?: Difficulty;
}

export interface SkiDay {
  id: string;
  resortId: string;
  date: string; // ISO
  startedAt: number;
  endedAt: number;
  points: GeoPoint[];
  segments: TrackSegment[];
  distanceKm: number;
  maxSpeedKmh: number;
  avgSpeedKmh: number;
  runs: number;
  verticalDropM: number;
  durationMin: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  resortId: string;
  steps: RouteStep[];
  createdAt: number;
  sharedWithGroup?: boolean;
}

export interface RouteStep {
  kind: 'piste' | 'lift' | 'liftDown';
  id: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  photoUri?: string;
  level: Level;
  provider: 'email' | 'google' | 'demo';
}

export interface GroupMember {
  uid: string;
  name: string;
  photoUri?: string;
  color: string;
  lat: number;
  lon: number;
  updatedAt: number;
  sharing: boolean;
  needsHelp?: boolean;
  battery?: number;
}

export interface GroupMessage {
  id: string;
  uid: string;
  name: string;
  text: string;
  quick?: boolean;
  createdAt: number;
  help?: boolean;
}

export interface MeetingPoint {
  x: number;
  y: number;
  nodeId: string;
  label: string;
  setBy: string;
  createdAt: number;
}

export interface Group {
  code: string;
  name: string;
  resortId: string;
  members: GroupMember[];
  messages: GroupMessage[];
  meeting?: MeetingPoint | null;
  sharedRoutes?: SavedRoute[];
}
