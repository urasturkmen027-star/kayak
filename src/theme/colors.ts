import type { Difficulty, PoiType } from '../types';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryText: string;
  accent: string;
  success: string;
  danger: string;
  warning: string;
  closed: string;
  mapBg: string;
  mapSnow: string;
  tabBar: string;
}

// Pist tabelası paleti: gece lacivert mürekkep, buzul beyazı zemin, işaret direği turuncusu,
// ladin yeşili. Güneşte okunabilir yüksek kontrast korunur.
export const light: Palette = {
  bg: '#EEF3F6', // buzul
  surface: '#FFFFFF',
  surfaceAlt: '#E1EAF0',
  text: '#0F2A3D', // gece lacivert
  textMuted: '#4A6273',
  border: '#C9D6DE',
  primary: '#0F2A3D', // tabela gibi: koyu zemin, beyaz yazı
  primaryText: '#FFFFFF',
  accent: '#E8590C', // işaret direği turuncusu (canlı, dikkat)
  success: '#1E6B4C', // ladin
  danger: '#C62828',
  warning: '#C25400',
  closed: '#8A9AA6',
  mapBg: '#EEF3F6',
  mapSnow: '#FFFFFF',
  tabBar: '#FFFFFF',
};

export const dark: Palette = {
  bg: '#0C1F2C',
  surface: '#13293A',
  surfaceAlt: '#1B3549',
  text: '#EEF3F6',
  textMuted: '#9DB3C2',
  border: '#2A4558',
  primary: '#EEF3F6',
  primaryText: '#0C1F2C',
  accent: '#FF7A2E',
  success: '#4CC38A',
  danger: '#FF6B6B',
  warning: '#FFA94D',
  closed: '#5C6F7C',
  mapBg: '#0F2433',
  mapSnow: '#16303F',
  tabBar: '#0F2433',
};

export const difficultyColor: Record<Difficulty, string> = {
  green: '#1FA34A',
  blue: '#1565C0',
  red: '#D32F2F',
  black: '#111111',
};

export const difficultyColorDark: Record<Difficulty, string> = {
  green: '#3DDC84',
  blue: '#4FA3FF',
  red: '#FF5A5A',
  black: '#E8E8E8', // karanlık zeminde siyah görünmez, açık gri çizilir
};

export const difficultyLabel: Record<Difficulty, string> = {
  green: 'Yeşil (Kolay)',
  blue: 'Mavi (Orta)',
  red: 'Kırmızı (Zor)',
  black: 'Siyah (Çok zor)',
};

export const difficultyShort: Record<Difficulty, string> = {
  green: 'Yeşil',
  blue: 'Mavi',
  red: 'Kırmızı',
  black: 'Siyah',
};

export const poiMeta: Record<PoiType, { label: string; icon: string; color: string }> = {
  restoran: { label: 'Restoran', icon: '🍽️', color: '#E65100' },
  kafe: { label: 'Kafe', icon: '☕', color: '#6D4C41' },
  bufe: { label: 'Büfe', icon: '🥪', color: '#F9A825' },
  otel: { label: 'Otel', icon: '🏨', color: '#5E35B1' },
  kiralama: { label: 'Kiralama', icon: '🎿', color: '#00838F' },
  tuvalet: { label: 'Tuvalet', icon: '🚻', color: '#546E7A' },
  ilkyardim: { label: 'İlk Yardım', icon: '⛑️', color: '#C62828' },
  otopark: { label: 'Otopark', icon: '🅿️', color: '#1565C0' },
  okul: { label: 'Kayak Okulu', icon: '🏫', color: '#2E7D32' },
  gise: { label: 'Bilet Gişesi', icon: '🎟️', color: '#AD1457' },
};

export const FOOD_TYPES: PoiType[] = ['restoran', 'kafe', 'bufe'];
