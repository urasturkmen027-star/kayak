import React from 'react';
import { View } from 'react-native';
import { BADGES } from '../data/lessons';
import { useTheme } from '../state/AppContext';
import { T } from './ui';

export function BadgeGrid({ earned, progress }: { earned: Set<string>; progress?: (id: string) => number | null }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {BADGES.map((b) => {
        const has = earned.has(b.id);
        const p = !has && progress ? progress(b.id) : null;
        return (
          <View key={b.id} accessibilityLabel={`${b.title}: ${has ? 'kazanıldı' : 'kilitli'}`} style={{ width: '30.5%', alignItems: 'center', padding: 10, borderRadius: 16, backgroundColor: has ? c.surfaceAlt : c.surface, borderWidth: 2, borderColor: has ? '#F9A825' : c.border, opacity: has ? 1 : 0.6, gap: 2 }}>
            <T size={32} style={{ opacity: has ? 1 : 0.35 }}>{b.icon}</T>
            <T bold size={13} style={{ textAlign: 'center' }}>{b.title}</T>
            <T muted size={11} style={{ textAlign: 'center' }}>{has ? (b.source === 'takip' ? 'Takip rozeti' : 'Ders rozeti') : b.description}</T>
            {p != null && p > 0 && (
              <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: c.border, marginTop: 4 }}>
                <View style={{ width: `${Math.round(p * 100)}%`, height: 6, borderRadius: 3, backgroundColor: c.primary }} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
