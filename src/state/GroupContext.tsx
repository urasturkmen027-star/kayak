import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { AppState } from 'react-native';
import type { Group, GroupMember, MeetingPoint, SavedRoute } from '../types';
import { backend } from '../services/backend';
import { loadJSON, saveJSON } from '../services/storage';
import { notify } from '../services/notifications';
import { useApp } from './AppContext';
import { getResort } from '../data/resorts';
import { isInsideResort, mapToGeo } from '../lib/geo';
import { nodeById } from '../lib/mapGeometry';
import * as Battery from 'expo-battery';

export const QUICK_MESSAGES = ['Kafede buluşalım', 'Lift başındayım', 'Beni bekleyin', 'Bitirdim', 'Yardım lazım'];
const MEMBER_COLORS = ['#1E88E5', '#E91E63', '#FF9800', '#9C27B0', '#009688', '#795548', '#3F51B5'];

interface GroupState {
  code: string | null;
  group: Group | null;
  me: GroupMember | null;
  create: (name: string) => Promise<string>;
  join: (code: string) => Promise<boolean>;
  leave: () => Promise<void>;
  send: (text: string, quick?: boolean) => Promise<void>;
  askHelp: () => Promise<void>;
  cancelHelp: () => Promise<void>;
  setMeeting: (m: Omit<MeetingPoint, 'setBy' | 'createdAt'> | null) => Promise<void>;
  shareRoute: (r: SavedRoute) => Promise<void>;
  setSharing: (on: boolean) => void;
}

const Ctx = createContext<GroupState | null>(null);

export function GroupProvider({ children }: { children: React.ReactNode }) {
  const { profile, settings, updateSettings } = useApp();
  const [code, setCode] = useState<string | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const helpSeen = useRef<Set<string>>(new Set());
  const lastMsgId = useRef<string | null>(null);

  useEffect(() => {
    loadJSON<string | null>('group:code', null).then(setCode);
  }, []);

  // Grup aboneliği + acil durum bildirimi
  useEffect(() => {
    if (!code) {
      setGroup(null);
      return;
    }
    return backend.subscribeGroup(code, (g) => {
      setGroup(g);
      if (!g || !profile) return;
      for (const m of g.members) {
        if (m.uid === profile.uid) continue;
        if (m.needsHelp && !helpSeen.current.has(m.uid)) {
          helpSeen.current.add(m.uid);
          notify(`🆘 ${m.name} yardım istiyor!`, 'Konumu haritada kırmızıyla işaretlendi. Grup sekmesini aç.', 'acil');
        }
        if (!m.needsHelp) helpSeen.current.delete(m.uid);
      }
      const last = g.messages[g.messages.length - 1];
      if (last && lastMsgId.current && last.id !== lastMsgId.current && last.uid !== profile.uid && AppState.currentState !== 'active' && last.uid !== 'system') {
        notify(`💬 ${last.name}`, last.text, last.help ? 'acil' : 'uyarilar');
      }
      if (last) lastMsgId.current = last.id;
    });
  }, [code, profile]);

  const resort = getResort(group?.resortId ?? settings.selectedResortId);

  const makeMe = useCallback(
    async (): Promise<GroupMember> => {
      const base = nodeById(resort, 'base');
      const g = mapToGeo(resort, base.x, base.y - 30);
      return {
        uid: profile!.uid,
        name: profile!.name,
        photoUri: profile!.photoUri,
        color: MEMBER_COLORS[Math.abs(hash(profile!.uid)) % MEMBER_COLORS.length],
        lat: g.lat,
        lon: g.lon,
        updatedAt: Date.now(),
        sharing: settings.locationSharing,
      };
    },
    [profile, resort, settings.locationSharing],
  );

  // Konum yayını (pil tasarrufunda seyrek)
  useEffect(() => {
    if (!code || !profile || !settings.locationSharing) return;
    let stopped = false;
    const publish = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        let lat: number, lon: number;
        if (perm.granted) {
          const loc = await Location.getCurrentPositionAsync({ accuracy: settings.batterySaver ? Location.Accuracy.Low : Location.Accuracy.Balanced });
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
          if (!isInsideResort(resort, lat, lon)) ({ lat, lon } = mapToGeo(resort, nodeById(resort, 'base').x, nodeById(resort, 'base').y - 30));
        } else ({ lat, lon } = mapToGeo(resort, nodeById(resort, 'base').x, nodeById(resort, 'base').y - 30));
        const battery = await Battery.getBatteryLevelAsync().catch(() => -1);
        if (!stopped) await backend.updateMember(code, profile.uid, { lat, lon, updatedAt: Date.now(), sharing: true, battery: battery >= 0 ? Math.round(battery * 100) : undefined });
      } catch {}
    };
    publish();
    // 30 sn: Firebase ücretsiz (Spark) planının günlük okuma/yazma kotasına sığmak için
    const t = setInterval(publish, settings.batterySaver ? 60000 : 30000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [code, profile, settings.locationSharing, settings.batterySaver, resort]);

  const saveCode = (c: string | null) => {
    setCode(c);
    saveJSON('group:code', c);
  };

  const value = useMemo<GroupState>(
    () => ({
      code,
      group,
      me: group?.members.find((m) => m.uid === profile?.uid) ?? null,
      async create(name) {
        const me = await makeMe();
        const c = await backend.createGroup(name.trim() || `${profile?.name ?? ''} ve arkadaşları`, settings.selectedResortId, me);
        saveCode(c);
        return c;
      },
      async join(c) {
        const me = await makeMe();
        const ok = await backend.joinGroup(c.trim(), me);
        if (ok) saveCode(c.trim());
        return ok;
      },
      async leave() {
        if (code && profile) await backend.leaveGroup(code, profile.uid);
        saveCode(null);
      },
      async send(text, quick) {
        if (!code || !profile || !text.trim()) return;
        if (text === 'Yardım lazım') {
          await backend.updateMember(code, profile.uid, { needsHelp: true, updatedAt: Date.now() });
          await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text, quick: true, help: true });
          return;
        }
        await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text: text.trim(), quick });
      },
      async askHelp() {
        if (!code || !profile) return;
        await backend.updateMember(code, profile.uid, { needsHelp: true, updatedAt: Date.now() });
        await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text: 'Yardım lazım', quick: true, help: true });
      },
      async cancelHelp() {
        if (!code || !profile) return;
        await backend.updateMember(code, profile.uid, { needsHelp: false });
        await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text: 'İyiyim, yardım geldi 👍', quick: true });
      },
      async setMeeting(m) {
        if (!code || !profile) return;
        await backend.setMeeting(code, m ? { ...m, setBy: profile.name, createdAt: Date.now() } : null);
        if (m) await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text: `📍 Burada buluşalım: ${m.label}`, quick: true });
      },
      async shareRoute(r) {
        if (!code || !profile) return;
        await backend.shareRoute(code, { ...r, sharedWithGroup: true });
        await backend.sendMessage(code, { uid: profile.uid, name: profile.name, text: `🧭 Rota paylaştı: ${r.name}`, quick: true });
      },
      setSharing(on) {
        updateSettings({ locationSharing: on });
        if (code && profile) backend.updateMember(code, profile.uid, { sharing: on });
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [code, group, profile, makeMe, settings.selectedResortId, updateSettings],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h;
}

export function useGroup(): GroupState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useGroup, GroupProvider içinde kullanılmalı');
  return v;
}
