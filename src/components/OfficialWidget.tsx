// Resmî kar/hava/lift rozeti (kayakmerkezleri.com.tr). Ücretsiz yerleştirme koşulu: logo ve
// altındaki bağlantı kaldırılmaz. Telefonda WebView ile gösterilir.
import React from 'react';
import { WebView } from 'react-native-webview';
import { widgetUrl } from '../data/liveSources';

export function OfficialWidgetFrame({ slug, height, title }: { slug: string; height: number; title: string }) {
  return (
    <WebView
      source={{ uri: widgetUrl(slug) }}
      style={{ height, backgroundColor: 'transparent' }}
      scrollEnabled={false}
      accessibilityLabel={title}
      // Rozetteki bağlantılar sistem tarayıcısında açılır
      setSupportMultipleWindows={false}
      originWhitelist={['https://*']}
    />
  );
}
