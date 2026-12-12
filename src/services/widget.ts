import { Platform } from 'react-native';
import type { HavaWidgetProps } from '../widgets/havaWidget';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let widget: any = null;

/** Ana ekran widget'ını favori merkezin hava özetiyle günceller (iOS geliştirme derlemesi). */
export function updateWeatherWidget(props: HavaWidgetProps): void {
  if (Platform.OS !== 'ios') return;
  try {
    if (!widget) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createWidget } = require('expo-widgets');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { HavaWidgetLayout } = require('../widgets/havaWidget');
      widget = createWidget('KarRotaHava', HavaWidgetLayout, props);
    }
    widget.updateSnapshot(props);
  } catch {
    // Expo Go'da widget yerel modülü yoktur
  }
}
