import React from 'react';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View } from 'react-native';
import { useApp } from '../../state/AppContext';
import { BatteryBanner } from '../../components/BatteryBanner';
import { F } from '../../theme/fonts';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'harita', title: 'Harita', icon: 'map' },
  { name: 'takip', title: 'Takip', icon: 'speedometer' },
  { name: 'pistler', title: 'Pistler', icon: 'snow' },
  { name: 'hava', title: 'Hava', icon: 'partly-sunny' },
  { name: 'grup', title: 'Grup', icon: 'people' },
  { name: 'ogren', title: 'Öğren', icon: 'school' },
];

export default function TabsLayout() {
  const { ready, profile, palette } = useApp();
  if (!ready)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg }}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  if (!profile) return <Redirect href="/giris" />;
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: { backgroundColor: palette.tabBar, borderTopColor: palette.border, borderTopWidth: 1, height: 74, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 15, fontFamily: F.title, letterSpacing: 0.2 },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} color={color as string} size={size + 4} />,
          }}
        />
      ))}
    </Tabs>
    <BatteryBanner />
    </View>
  );
}
