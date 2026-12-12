// iOS ana ekran widget'ı (expo-widgets + SwiftUI). 'widget' yönergesi Babel tarafından derlenir.
import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import type { WidgetEnvironment } from 'expo-widgets';

export type HavaWidgetProps = {
  resort: string;
  temp: number;
  icon: string;
  condition: string;
  snowCm: number;
  depthCm?: number;
  score: number;
  wind: number;
  updated: string;
};

export function HavaWidgetLayout(p: HavaWidgetProps, env: WidgetEnvironment) {
  'widget';
  const small = env.widgetFamily === 'systemSmall';
  return (
    <VStack alignment="leading" spacing={4} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle('#0B63B6')]}>🏔️ {p.resort}</Text>
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 34, weight: 'heavy' })]}>{`${Math.round(p.temp)}°`}</Text>
        <Text modifiers={[font({ size: 28 })]}>{p.icon}</Text>
      </HStack>
      <Text modifiers={[font({ size: 13 })]}>{p.condition}</Text>
      {small ? null : <Text modifiers={[font({ size: 13 })]}>{`💨 ${Math.round(p.wind)} km/sa${p.depthCm != null ? ` · Kar ${p.depthCm} cm` : ''}`}</Text>}
      <Spacer />
      <Text modifiers={[font({ size: 13, weight: 'bold' })]}>{p.snowCm > 0 ? `❄️ Gece ${p.snowCm} cm taze kar` : `⛷️ Kayak puanı ${p.score}/10`}</Text>
      <Text modifiers={[font({ size: 10 }), foregroundStyle('#5B7183')]}>{`Güncelleme ${p.updated}`}</Text>
    </VStack>
  );
}
