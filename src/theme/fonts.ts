// Barlow ailesi: Kaliforniya yol tabelalarından türemiş, pist ve lift tabelası diline uygun.
// Başlık ve büyük sayılar dar (Condensed), metin normal genişlik.
// Alt yollardan içe aktarılır: paketteki 18 kesimin hepsi uygulamaya girmesin.
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { Barlow_400Regular } from '@expo-google-fonts/barlow/400Regular';
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_600SemiBold } from '@expo-google-fonts/barlow/600SemiBold';
import { Barlow_700Bold } from '@expo-google-fonts/barlow/700Bold';

export const FONT_ASSETS = {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
};

export const F = {
  display: 'BarlowCondensed_800ExtraBold',
  title: 'BarlowCondensed_700Bold',
  label: 'BarlowCondensed_600SemiBold',
  body: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodyBold: 'Barlow_600SemiBold',
  strong: 'Barlow_700Bold',
} as const;
