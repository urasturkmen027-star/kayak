import React from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useApp, useTheme } from '../../state/AppContext';
import { LESSONS } from '../../data/lessons';
import { Button, Card, EmptyState, H2, Row, Screen, T } from '../../components/ui';
import { badgeById, earnedBadgeIds } from '../../lib/badges';
import { LEVEL_LABEL } from '../../lib/routing';
import { showAlert } from '../../lib/dialog';

export default function DersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completedLessons, completeLesson, uncompleteLesson, skiDays } = useApp();
  const { c } = useTheme();
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson)
    return (
      <Screen edges={[]}>
        <EmptyState icon="🤷" title="Ders bulunamadı" />
      </Screen>
    );
  const done = completedLessons.includes(lesson.id);
  const idx = LESSONS.filter((l) => l.level === lesson.level).findIndex((l) => l.id === lesson.id);
  const nextLesson = LESSONS.filter((l) => l.level === lesson.level)[idx + 1];

  const complete = () => {
    const before = earnedBadgeIds(completedLessons, skiDays);
    const after = earnedBadgeIds([...completedLessons, lesson.id], skiDays);
    completeLesson(lesson.id);
    const fresh = [...after].filter((b) => !before.has(b)).map((b) => badgeById(b)).filter(Boolean);
    if (fresh.length) showAlert('🏅 Yeni rozet!', fresh.map((b) => `${b!.icon} ${b!.title}`).join('\n'));
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: lesson.title }} />
      <T muted bold>{LEVEL_LABEL[lesson.level]} · {idx + 1}. ders · ⏱️ {lesson.minutes} dk</T>

      {/* Kısa video alanı */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ders videosunu aç"
        onPress={() => WebBrowser.openBrowserAsync(`https://www.youtube.com/results?search_query=${encodeURIComponent(lesson.videoQuery)}`)}
        style={({ pressed }) => ({ height: 200, borderRadius: 20, backgroundColor: '#0B1D2A', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, gap: 8 })}
      >
        <T size={56}>{lesson.icon}</T>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', position: 'absolute' }}>
          <T size={32} style={{ color: '#0B1D2A', marginLeft: 6 }}>▶</T>
        </View>
        <T bold style={{ color: '#fff', position: 'absolute', bottom: 12 }}>Kısa video · dokun ve izle</T>
      </Pressable>

      <T size={17}>{lesson.summary}</T>

      <Card>
        <H2>Adım adım</H2>
        {lesson.steps.map((s, i) => (
          <Row key={i} style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
              <T bold style={{ color: c.primaryText }}>{i + 1}</T>
            </View>
            <T style={{ flex: 1 }}>{s}</T>
          </Row>
        ))}
      </Card>

      <Card style={{ borderColor: c.warning }}>
        <H2>⚠️ Sık yapılan hatalar</H2>
        {lesson.mistakes.map((m, i) => (
          <T key={i}>• {m}</T>
        ))}
      </Card>

      {lesson.tip && (
        <Card style={{ backgroundColor: c.surfaceAlt }}>
          <T bold>💡 İpucu</T>
          <T>{lesson.tip}</T>
        </Card>
      )}

      {lesson.badge && <T muted>🏅 Bu dersi bitirince “{badgeById(lesson.badge)?.title}” rozetini kazanırsın.</T>}

      {done ? (
        <>
          <Button variant="success" icon="✅" title="Tamamlandı" onPress={() => {}} />
          <Button small variant="ghost" title="Tamamlanmadı olarak işaretle" onPress={() => uncompleteLesson(lesson.id)} />
        </>
      ) : (
        <Button icon="✔️" title="Tamamladım" onPress={complete} style={{ minHeight: 70 }} />
      )}
      {nextLesson && <Button variant="secondary" title={`Sonraki ders: ${nextLesson.title} ›`} onPress={() => router.replace(`/ders/${nextLesson.id}`)} />}
    </Screen>
  );
}
