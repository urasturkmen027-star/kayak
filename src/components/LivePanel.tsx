import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import type { Resort } from '../types';
import { LIVE_SOURCES, PUBLIC_LINKS, widgetPageUrl, type LiveLink } from '../data/liveSources';
import { OfficialWidgetFrame } from './OfficialWidget';
import { useTheme } from '../state/AppContext';
import { F } from '../theme/fonts';
import { TOUCH } from './ui';

/** Merkezin resmî durum rozeti + canlı kaynak bağlantıları */
export function LivePanel({ resort }: { resort: Resort }) {
  const { c } = useTheme();
  const src = LIVE_SOURCES[resort.id] ?? { links: [] };
  const links = [...src.links, ...PUBLIC_LINKS];
  return (
    <View style={{ gap: 10 }}>
      {src.widgetSlug ? (
        <View style={{ borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
          <OfficialWidgetFrame slug={src.widgetSlug} height={236} title={`${resort.name}: resmî kar ve lift durumu`} />
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(widgetPageUrl(src.widgetSlug!))} style={{ paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.border }}>
            <Text style={{ color: c.textMuted, fontFamily: F.body, fontSize: 13, textDecorationLine: 'underline' }}>{src.widgetLinkText}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ borderRadius: 10, borderWidth: 1, borderColor: c.border, padding: 14, backgroundColor: c.surface }}>
          <Text style={{ color: c.text, fontFamily: F.bodyBold, fontSize: 16 }}>Bu merkez için resmî canlı durum kaynağı bulunamadı.</Text>
          <Text style={{ color: c.textMuted, fontFamily: F.body, fontSize: 15, marginTop: 4 }}>Hava ve kar tahmini Open-Meteo'dan geliyor; pist durumunu sahadaki bilgilendirmelerden kontrol et.</Text>
        </View>
      )}
      <View style={{ borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: 'hidden' }}>
        {links.map((l, i) => (
          <LinkRow key={l.url} link={l} first={i === 0} />
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Acil durum: 112'yi ara" onPress={() => Linking.openURL('tel:112')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH + 8, paddingHorizontal: 14, backgroundColor: pressed ? c.surfaceAlt : 'transparent', borderTopWidth: 1, borderTopColor: c.border })}>
          <Text style={{ fontSize: 22 }}>🆘</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.danger, fontFamily: F.title, fontSize: 20 }}>Acil durum 112</Text>
            <Text style={{ color: c.textMuted, fontFamily: F.body, fontSize: 14 }}>Ambulans, jandarma arama kurtarma, itfaiye</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function LinkRow({ link, first }: { link: LiveLink; first: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${link.label}: ${link.detail}`}
      onPress={() => Linking.openURL(link.url)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH + 8, paddingHorizontal: 14, backgroundColor: pressed ? c.surfaceAlt : 'transparent', borderTopWidth: first ? 0 : 1, borderTopColor: c.border })}
    >
      <Text style={{ fontSize: 22 }}>{link.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontFamily: F.title, fontSize: 20 }}>{link.label}</Text>
        <Text style={{ color: c.textMuted, fontFamily: F.body, fontSize: 14 }}>{link.detail}</Text>
      </View>
      <Text style={{ color: c.textMuted, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}
