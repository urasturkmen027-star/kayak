import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { loadJSON, saveJSON } from './storage';

let initialized = false;

export async function initNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (!initialized) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
      });
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('uyarilar', { name: 'Hava ve kar uyarıları', importance: Notifications.AndroidImportance.HIGH });
        await Notifications.setNotificationChannelAsync('acil', { name: 'Grup acil yardım', importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 400, 200, 400, 200, 800] });
        await Notifications.setNotificationChannelAsync('takip', { name: 'Kayak takibi', importance: Notifications.AndroidImportance.LOW });
      }
      initialized = true;
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function notify(title: string, body: string, channel: 'uyarilar' | 'acil' | 'takip' = 'uyarilar'): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: channel !== 'takip', ...(Platform.OS === 'android' ? {} : {}) },
      trigger: Platform.OS === 'android' ? { channelId: channel } : null,
    });
  } catch {}
}

/** Aynı uyarıyı günde bir kez gönder */
export async function notifyOnce(key: string, title: string, body: string, channel: 'uyarilar' | 'acil' = 'uyarilar'): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const sent = await loadJSON<Record<string, string>>('notif:sent', {});
  if (sent[key] === day) return false;
  sent[key] = day;
  await saveJSON('notif:sent', sent);
  await notify(title, body, channel);
  return true;
}
