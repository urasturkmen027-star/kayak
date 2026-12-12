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

// Kar beyazı + buz mavisi, güneşte okunabilir yüksek kontrast
export const light: Palette = {
  bg: '#F4F9FC',
  surface: '#FFFFFF',
  surfaceAlt: '#E3F1FA',
  text: '#0B1D2A',
  textMuted: '#3E5566',
  border: '#B9D3E3',
  primary: '#0B63B6',
  primaryText: '#FFFFFF',
  accent: '#00A3D9',
  success: '#0E8A3E',
  danger: '#C62828',
  warning: '#E06A00',
  closed: '#8A9AA6',
  mapBg: '#EAF4FA',
  mapSnow: '#FFFFFF',
  tabBar: '#FFFFFF',
};

export const dark: Palette = {
  bg: '#07131C',
  surface: '#0F2230',
  surfaceAlt: '#16324A',
  text: '#F2F8FC',
  textMuted: '#A9C2D3',
  border: '#28485F',
  primary: '#4FB3FF',
  primaryText: '#04121C',
  accent: '#5FD4FF',
  success: '#3DDC84',
  danger: '#FF6B6B',
  warning: '#FFA94D',
  closed: '#5C6F7C',
  mapBg: '#0C1E2B',
  mapSnow: '#1A3347',
  tabBar: '#0B1A25',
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
