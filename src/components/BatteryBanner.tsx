// Soğukta pil hızlı biter: %20 altına inince uyar ve pil tasarrufunu öner.
import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Battery from 'expo-battery';
import { useApp } from '../state/AppContext';
import { notify } from '../services/notifications';

export const LOW_BATTERY = 0.2;

export function BatteryBanner() {
  // Web'de pil API'si dinleyici desteklemez
  return Platform.OS === 'web' ? null : <NativeBatteryBanner />;
}

function NativeBatteryBanner() {
  const level = Battery.useBatteryLevel();
  const state = Battery.useBatteryState();
  const { settings, updateSettings } = useApp();
  const warned = useRef(false);
  const insets = useSafeAreaInsets();
  const low = level >= 0 && level < LOW_BATTERY && state !== Battery.BatteryState.CHARGING;

  useEffect(() => {
    if (low && !warned.current) {
      warned.current = true;
      if (settings.notifications) notify('🔋 Pil %' + Math.round(level * 100), 'Soğukta pil hızlı biter. Pil tasarrufu modunu aç, telefonu iç cebinde sakla.');
    }
    if (!low) warned.current = false;
  }, [low, level, settings.notifications]);

  if (!low) return null;
  return (
    <View style={{ position: 'absolute', top: insets.top + 4, left: 10, right: 10, zIndex: 50, backgroundColor: '#C62828', borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, elevation: 6 }} accessibilityRole="alert">
      <Text style={{ fontSize: 26 }}>🪫</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>Pil %{Math.round(level * 100)} — düşük!</Text>
        <Text style={{ color: '#fff', fontSize: 14 }}>Telefonu iç cebinde, vücuduna yakın tut.</Text>
      </View>
      {!settings.batterySaver && (
        <Pressable accessibilityRole="button" onPress={() => updateSettings({ batterySaver: true })} style={{ backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: '#C62828', fontWeight: '900' }}>Tasarruf aç</Text>
        </Pressable>
      )}
    </View>
  );
}
