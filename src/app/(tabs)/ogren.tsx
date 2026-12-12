import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp, useLevel, useTheme } from '../../state/AppContext';
import { Button, Card, H1, H2, Row, Screen, Segmented, T } from '../../components/ui';
import { BadgeGrid } from '../../components/Badges';
import { badgeProgress, earnedBadgeIds, levelComplete, levelLessons } from '../../lib/badges';
import { LEVEL_LABEL, LEVEL_MAX } from '../../lib/routing';
import { difficultyShort } from '../../theme/colors';
import type { Level } from '../../types';
import { LESSON_VIDEOS, videoDuration } from '../../data/lessonVideos';

const fmtDur = (s: number) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };

const NEXT: Record<Level, Level | null> = { baslangic: 'orta', orta: 'ileri', ileri: null };

export default function OgrenScreen() {
  const { completedLessons, skiDays, setLevel } = useApp();
  const { c } = useTheme();
  const level = useLevel();
  const [tab, setTab] = useState<Level>(level);
  const lessons = levelLessons(tab);
  const done = lessons.filter((l) => completedLessons.includes(l.id)).length;
  const earned = earnedBadgeIds(completedLessons, skiDays);
  const next = NEXT[level];

  return (
    <Screen>
      <H1>Kayak Öğren</H1>
      <Card style={{ backgroundColor: c.surfaceAlt }}>
        <T bold size={18}>Seviyen: {LEVEL_LABEL[level]}</T>
        <T muted size={14}>
          Harita'daki rota önerileri seviyene göre yapılır: en fazla {difficultyShort[LEVEL_MAX[level]].toLowerCase()} pist.
          {level === 'baslangic' ? ' Başlangıç seviyesine siyah ve kırmızı pist önerilmez.' : ''}
        </T>
        {next && levelComplete(level, completedLessons) && (
          <Button variant="success" icon="⬆️" title={`${LEVEL_LABEL[next]} seviyeye geç`} onPress={() => { setLevel(next); setTab(next); }} />
        )}
      </Card>

      <Segmented<Level>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'baslangic', label: 'Başlangıç' },
          { value: 'orta', label: 'Orta' },
          { value: 'ileri', label: 'İleri' },
        ]}
      />
      <View style={{ gap: 4 }}>
        <T bold>{done}/{lessons.length} ders tamamlandı</T>
        <View style={{ height: 12, borderRadius: 6, backgroundColor: c.border }}>
          <View style={{ width: `${(done / lessons.length) * 100}%`, height: 12, borderRadius: 6, backgroundColor: c.success }} />
        </View>
      </View>

      {lessons.map((l, i) => {
        const isDone = completedLessons.includes(l.id);
        return (
          <Card key={l.id} onPress={() => router.push(`/ders/${l.id}`)} accessibilityLabel={`${l.title} dersi${isDone ? ', tamamlandı' : ''}`} style={isDone ? { borderColor: c.success, borderWidth: 2 } : undefined}>
            <Row>
              <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: isDone ? c.success : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <T size={28}>{isDone ? '✅' : l.icon}</T>
              </View>
              <View style={{ flex: 1 }}>
                <T bold size={18}>{i + 1}. {l.title}</T>
                <T muted size={14} numberOfLines={2}>{l.summary}</T>
                <T muted size={13}>{LESSON_VIDEOS[l.id] ? `▶ ${fmtDur(videoDuration(LESSON_VIDEOS[l.id]))} video · ` : ''}⏱️ {l.minutes} dk{l.badge ? ' · 🏅 rozet' : ''}</T>
              </View>
              <T size={24} muted>›</T>
            </Row>
          </Card>
        );
      })}

      {tab !== level && (
        <Button variant="secondary" title={`Seviyemi ${LEVEL_LABEL[tab]} yap`} onPress={() => setLevel(tab)} />
      )}

      <H2>🏅 Rozetler ({earned.size})</H2>
      <BadgeGrid earned={earned} progress={(id) => badgeProgress(id, skiDays)} />
    </Screen>
  );
}
