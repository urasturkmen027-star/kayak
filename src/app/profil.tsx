import React, { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useApp, useTheme, type ThemeMode } from '../state/AppContext';
import { Button, Card, H2, Row, Screen, Segmented, T, Toggle } from '../components/ui';
import { BadgeGrid } from '../components/Badges';
import { badgeProgress, earnedBadgeIds } from '../lib/badges';
import { LEVEL_LABEL, summarizeSteps } from '../lib/routing';
import { seasonLabel, startOfSeason, totals } from '../lib/dayTotals';
import { getResort, RESORTS } from '../data/resorts';
import { backend } from '../services/backend';
import { askConfirm } from '../lib/dialog';
import type { Level } from '../types';

export default function ProfilScreen() {
  const { profile, updateProfile, setProfile, settings, updateSettings, completedLessons, skiDays, savedRoutes, deleteRoute } = useApp();
  const { c } = useTheme();
  const [name, setName] = useState(profile?.name ?? '');
  if (!profile) return null;
  const earned = earnedBadgeIds(completedLessons, skiDays);
  const season = totals(skiDays.filter((d) => d.startedAt >= startOfSeason()));

  const save = (patch: Partial<typeof profile>) => {
    updateProfile(patch);
    backend.saveProfile({ ...profile, ...patch }).catch(() => {});
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!res.canceled && res.assets[0]) save({ photoUri: res.assets[0].uri });
  };

  return (
    <Screen edges={[]}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Profil fotoğrafını değiştir" onPress={pickPhoto}>
          {profile.photoUri ? (
            <Image source={{ uri: profile.photoUri }} style={{ width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: c.primary }} />
          ) : (
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: c.primary }}>
              <T size={54}>👤</T>
            </View>
          )}
          <T bold size={14} style={{ textAlign: 'center', color: c.primary, marginTop: 4 }}>📷 Fotoğraf seç</T>
        </Pressable>
        <TextInput
          value={name}
          onChangeText={setName}
          onEndEditing={() => name.trim() && save({ name: name.trim() })}
          onBlur={() => name.trim() && save({ name: name.trim() })}
          style={{ fontSize: 26, fontWeight: '900', color: c.text, textAlign: 'center', minHeight: 52, minWidth: 200, borderBottomWidth: 2, borderColor: c.border }}
          accessibilityLabel="Adın"
        />
        <T muted>{profile.email ?? (profile.provider === 'demo' ? 'Demo hesabı' : profile.provider === 'google' ? 'Google hesabı' : '')}</T>
      </View>

      <Card>
        <T bold>Kayak seviyen</T>
        <Segmented<Level>
          value={profile.level}
          onChange={(level) => save({ level })}
          options={[
            { value: 'baslangic', label: 'Başlangıç' },
            { value: 'orta', label: 'Orta' },
            { value: 'ileri', label: 'İleri' },
          ]}
        />
        <T muted size={14}>{LEVEL_LABEL[profile.level]} seviyesine uygun pistlerle rota önerilir.</T>
      </Card>

      <Card>
        <T bold>{seasonLabel()}</T>
        <Row style={{ flexWrap: 'wrap' }} gap={14}>
          <T>🎿 {season.days} gün</T>
          <T>📏 {season.distanceKm.toFixed(1)} km</T>
          <T>⛷️ {season.runs} iniş</T>
          <T>🚀 {season.maxSpeedKmh} km/sa</T>
        </Row>
      </Card>

      <H2>🏅 Rozetler ({earned.size})</H2>
      <BadgeGrid earned={earned} progress={(id) => badgeProgress(id, skiDays)} />

      <H2>🧭 Kayıtlı rotalar</H2>
      <Card>
        {savedRoutes.length === 0 && <T muted>Harita'da “Rota” veya “Kendi rotam” ile rota kaydedebilirsin.</T>}
        {savedRoutes.map((r) => {
          const resort = getResort(r.resortId);
          const sum = summarizeSteps(resort, r.steps, profile.level);
          return (
            <Row key={r.id} style={{ minHeight: 52 }}>
              <View style={{ flex: 1 }}>
                <T bold>{r.name}</T>
                <T muted size={13}>{resort.name} · {sum.runs} iniş · {(sum.distanceM / 1000).toFixed(1)} km{r.sharedWithGroup ? ' · paylaşıldı' : ''}</T>
              </View>
              <Button small title="Haritada" onPress={() => { updateSettings({ selectedResortId: r.resortId }); router.navigate('/harita'); }} />
              <Button small variant="secondary" title="Sil" onPress={() => deleteRoute(r.id)} />
            </Row>
          );
        })}
      </Card>

      <H2>⚙️ Ayarlar</H2>
      <Card>
        <T bold>Görünüm</T>
        <Segmented<ThemeMode>
          value={settings.themeMode}
          onChange={(themeMode) => updateSettings({ themeMode })}
          options={[
            { value: 'system', label: 'Sistem' },
            { value: 'light', label: '☀️ Açık' },
            { value: 'dark', label: '🌙 Karanlık' },
          ]}
        />
        <Toggle label="Bildirimler" description="Taze kar, hava uyarıları ve grup acil bildirimleri" value={settings.notifications} onChange={(v) => updateSettings({ notifications: v })} />
        <Toggle label="Pil tasarrufu modu" description="Konum daha seyrek alınır, hava 20 dk önbellekten okunur" value={settings.batterySaver} onChange={(v) => updateSettings({ batterySaver: v })} />
        <Toggle label="Konumumu grupla paylaş" value={settings.locationSharing} onChange={(v) => updateSettings({ locationSharing: v })} />
        <T bold>Favori merkez</T>
        <Row style={{ flexWrap: 'wrap' }} gap={8}>
          {RESORTS.map((r) => (
            <Button key={r.id} small variant={settings.favoriteResortId === r.id ? 'primary' : 'secondary'} title={r.name} onPress={() => updateSettings({ favoriteResortId: r.id })} />
          ))}
        </Row>
        <T muted size={14}>Çevrimdışı indirilen haritalar: {settings.offlineMaps.length ? settings.offlineMaps.map((id) => getResort(id).name).join(', ') : 'yok'}</T>
      </Card>

      <Button
        variant="danger"
        icon="🚪"
        title="Çıkış yap"
        onPress={async () => {
          if (!(await askConfirm('Çıkış yap', 'Hesabından çıkmak istiyor musun? Kayıtlı günlerin bu cihazda kalır.', 'Çıkış', true))) return;
          await backend.signOut().catch(() => {});
          setProfile(null);
          router.replace('/giris');
        }}
      />
      <T muted size={12} style={{ textAlign: 'center' }}>KarRota 1.0 · Veri modu: {backend.mode === 'firebase' ? 'Firebase' : 'Yerel (bu cihaz)'} · Hava: Open-Meteo</T>
    </Screen>
  );
}
