import '../tasks/background';
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../state/AppContext';
import { GroupProvider } from '../state/GroupContext';
import { registerBackgroundWeather } from '../tasks/background';
import { initNotifications } from '../services/notifications';
import { DialogHost } from '../components/DialogHost';
import { useFonts } from 'expo-font';
import { FONT_ASSETS, F } from '../theme/fonts';

function RootStack() {
  const { palette, isDark, profile, settings } = useApp();
  useEffect(() => {
    if (!profile) return;
    if (settings.notifications) initNotifications();
    registerBackgroundWeather();
  }, [profile, settings.notifications]);
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.surface },
          headerTintColor: palette.text,
          headerTitleStyle: { fontFamily: F.title, fontSize: 22 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: palette.bg },
          headerBackTitle: 'Geri',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="giris" options={{ headerShown: false }} />
        <Stack.Screen name="profil" options={{ title: 'Profil' }} />
        <Stack.Screen name="merkez/[id]" options={{ title: 'Kayak Merkezi' }} />
        <Stack.Screen name="ders/[id]" options={{ title: 'Ders' }} />
        <Stack.Screen name="gun/[id]" options={{ title: 'Gün Özeti' }} />
      </Stack>
      <DialogHost />
    </>
  );
}

export default function RootLayout() {
  // Yazı tipleri yüklenemezse (ör. çevrimdışı web) sistem fontuyla devam edilir
  const [loaded, error] = useFonts(FONT_ASSETS);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <GroupProvider>
          <RootStack />
        </GroupProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
