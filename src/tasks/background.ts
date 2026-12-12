// Arka plan görevleri modül seviyesinde tanımlanmalıdır (uygulama girişinde içe aktarılır).
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { Platform } from 'react-native';
import { getResort } from '../data/resorts';
import { getResortWeather } from '../lib/weather';
import { processWeather } from '../services/weatherAlerts';
import { loadJSON } from '../services/storage';
import { appendLocations, LOCATION_TASK } from '../services/tracker';
import type { LocationObject } from 'expo-location';

export const WEATHER_TASK = 'karrota-weather-check';

TaskManager.defineTask(WEATHER_TASK, async () => {
  try {
    const settings = await loadJSON<{ favoriteResortId?: string; notifications?: boolean }>('app:settings', {});
    const resort = getResort(settings.favoriteResortId);
    const w = await getResortWeather(resort, { force: true });
    await processWeather(resort, w, { favorite: true, notifications: settings.notifications !== false });
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

// Kayak takibi: konumlar arka planda toplu gelir ve parça parça kaydedilir
TaskManager.defineTask<{ locations: LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  await appendLocations(data.locations ?? []);
});

/** Sabah taze kar ve uyarılar için ~1 saatte bir hava kontrolü (işletim sistemi zamanlar) */
export async function registerBackgroundWeather(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    const registered = await TaskManager.isTaskRegisteredAsync(WEATHER_TASK);
    if (!registered) await BackgroundTask.registerTaskAsync(WEATHER_TASK, { minimumInterval: 60 });
  } catch {}
}
