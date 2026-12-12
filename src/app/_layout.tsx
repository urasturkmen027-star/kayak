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
          headerTitleStyle: { fontWeight: '800' },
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
