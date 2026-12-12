import React, { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Button, Card, H1, Screen, Segmented, T } from '../components/ui';
import { useApp } from '../state/AppContext';
import { backend } from '../services/backend';
import { GOOGLE_CLIENT_IDS, isGoogleConfigured } from '../services/config';
import { showAlert } from '../lib/dialog';
import type { UserProfile } from '../types';

WebBrowser.maybeCompleteAuthSession();

export default function GirisScreen() {
  const { setProfile, palette: c } = useApp();
  const [mode, setMode] = useState<'giris' | 'kayit'>('giris');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const done = (p: UserProfile) => {
    setProfile(p);
    router.replace('/harita');
  };

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return showAlert('E-posta geçersiz', 'Geçerli bir e-posta adresi yaz.');
    if (password.length < 6) return showAlert('Şifre kısa', 'Şifre en az 6 karakter olmalı.');
    if (mode === 'kayit' && !name.trim()) return showAlert('Adın', 'Profilinde görünecek adını yaz.');
    setBusy(true);
    try {
      const p = mode === 'kayit' ? await backend.signUpEmail(name.trim(), email.trim(), password) : await backend.signInEmail(email.trim(), password);
      done(p);
    } catch (e) {
      showAlert(mode === 'kayit' ? 'Kayıt olunamadı' : 'Giriş yapılamadı', translateAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const input = { minHeight: 56, borderWidth: 1.5, borderColor: c.border, borderRadius: 14, paddingHorizontal: 14, fontSize: 18, color: c.text, backgroundColor: c.surface } as const;

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', marginTop: 24, gap: 4 }}>
        <T size={72}>🏔️</T>
        <H1 style={{ fontSize: 40 }}>KarRota</H1>
        <T muted style={{ textAlign: 'center' }}>Pist haritası, rota, kayak takibi, dağ havası ve arkadaş bulucu</T>
      </View>

      <Card>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'giris', label: 'Giriş yap' },
            { value: 'kayit', label: 'Kayıt ol' },
          ]}
        />
        {mode === 'kayit' && <TextInput value={name} onChangeText={setName} placeholder="Adın" placeholderTextColor={c.textMuted} style={input} autoComplete="name" />}
        <TextInput value={email} onChangeText={setEmail} placeholder="E-posta" placeholderTextColor={c.textMuted} style={input} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <TextInput value={password} onChangeText={setPassword} placeholder="Şifre (en az 6 karakter)" placeholderTextColor={c.textMuted} style={input} secureTextEntry autoComplete={mode === 'kayit' ? 'new-password' : 'password'} />
        <Button icon="✉️" title={mode === 'kayit' ? 'E-posta ile kayıt ol' : 'E-posta ile giriş'} onPress={submit} loading={busy} />
        {isGoogleConfigured ? <GoogleButton onDone={done} /> : <Button variant="secondary" icon="G" title="Google ile devam et" onPress={async () => done(await backend.signInGoogle(null, name.trim() || undefined))} />}
      </Card>

      <Button
        variant="ghost"
        title="Hesapsız dene (demo)"
        onPress={() => done({ uid: 'demo-' + Date.now(), name: name.trim() || 'Kayakçı', level: 'baslangic', provider: 'demo' })}
      />
      <T muted size={13} style={{ textAlign: 'center' }}>
        {backend.mode === 'firebase' ? 'Hesabın Firebase ile güvenle saklanır.' : 'Demo modu: veriler bu cihazda saklanır. Firebase bağlanınca hesaplar buluta taşınır.'}
      </T>
    </Screen>
  );
}

function GoogleButton({ onDone }: { onDone: (p: UserProfile) => void }) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE_CLIENT_IDS.web || undefined,
    iosClientId: GOOGLE_CLIENT_IDS.ios || undefined,
    androidClientId: GOOGLE_CLIENT_IDS.android || undefined,
    clientId: GOOGLE_CLIENT_IDS.web || undefined,
  });
  useEffect(() => {
    if (response?.type !== 'success') return;
    const token = response.params.id_token ?? response.authentication?.idToken ?? null;
    backend.signInGoogle(token).then(onDone).catch((e) => showAlert('Google ile giriş yapılamadı', translateAuthError(e)));
  }, [response, onDone]);
  return <Button variant="secondary" icon="G" title="Google ile giriş" disabled={!request} onPress={() => promptAsync()} />;
}

function translateAuthError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'E-posta veya şifre hatalı.',
    'auth/wrong-password': 'Şifre hatalı.',
    'auth/user-not-found': 'Bu e-postayla kayıtlı hesap yok.',
    'auth/email-already-in-use': 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.',
    'auth/network-request-failed': 'İnternet bağlantısı yok.',
    'auth/too-many-requests': 'Çok fazla deneme. Biraz bekle.',
  };
  return map[code] ?? (e as Error)?.message ?? 'Bilinmeyen hata';
}
