import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, H1, T, Button, Card } from '../components/ui';
import { useApp } from '../state/AppContext';

export default function GirisScreen() {
  const { setProfile, palette: c } = useApp();
  const [name, setName] = useState('');
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', marginTop: 40, gap: 6 }}>
        <T size={64}>🏔️</T>
        <H1>KarRota</H1>
        <T muted>Kayak merkezi haritası, takip ve grup</T>
      </View>
      <Card>
        <T bold>Adın</T>
        <TextInput value={name} onChangeText={setName} placeholder="Ör. Deniz" placeholderTextColor={c.textMuted} style={{ minHeight: 52, borderWidth: 1.5, borderColor: c.border, borderRadius: 14, paddingHorizontal: 14, fontSize: 18, color: c.text }} />
        <Button
          title="Demo ile başla"
          onPress={() => {
            setProfile({ uid: 'demo-' + Date.now(), name: name.trim() || 'Kayakçı', level: 'baslangic', provider: 'demo' });
            router.replace('/harita');
          }}
        />
      </Card>
    </Screen>
  );
}
