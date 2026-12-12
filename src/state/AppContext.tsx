import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import type { Level, SavedRoute, SkiDay, UserProfile } from '../types';
import { dark, difficultyColor, difficultyColorDark, light, type Palette } from '../theme/colors';
import { loadJSON, saveJSON } from '../services/storage';
import { RESORTS } from '../data/resorts';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Settings {
  favoriteResortId: string;
  selectedResortId: string;
  themeMode: ThemeMode;
  batterySaver: boolean;
  locationSharing: boolean;
  notifications: boolean;
  offlineMaps: string[]; // indirilmiş merkez haritaları
}

const DEFAULT_SETTINGS: Settings = {
  favoriteResortId: 'uludag',
  selectedResortId: 'uludag',
  themeMode: 'system',
  batterySaver: false,
  locationSharing: true,
  notifications: true,
  offlineMaps: [],
};

interface AppState {
  ready: boolean;
  profile: UserProfile | null;
  settings: Settings;
  completedLessons: string[];
  savedRoutes: SavedRoute[];
  skiDays: SkiDay[];
  palette: Palette;
  isDark: boolean;
  diffColors: typeof difficultyColor;
  setProfile: (p: UserProfile | null) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setLevel: (l: Level) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  completeLesson: (id: string) => void;
  uncompleteLesson: (id: string) => void;
  saveRoute: (r: SavedRoute) => void;
  deleteRoute: (id: string) => void;
  addSkiDay: (d: SkiDay) => void;
  deleteSkiDay: (id: string) => void;
}

const Ctx = createContext<AppState | null>(null);

const K = {
  profile: 'app:profile',
  settings: 'app:settings',
  lessons: 'app:lessons',
  routes: 'app:routes',
  days: 'app:days',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [completedLessons, setLessons] = useState<string[]>([]);
  const [savedRoutes, setRoutes] = useState<SavedRoute[]>([]);
  const [skiDays, setDays] = useState<SkiDay[]>([]);

  useEffect(() => {
    (async () => {
      const [p, s, l, r, d] = await Promise.all([
        loadJSON<UserProfile | null>(K.profile, null),
        loadJSON<Settings>(K.settings, DEFAULT_SETTINGS),
        loadJSON<string[]>(K.lessons, []),
        loadJSON<SavedRoute[]>(K.routes, []),
        loadJSON<SkiDay[]>(K.days, []),
      ]);
      setProfileState(p);
      const merged = { ...DEFAULT_SETTINGS, ...s };
      if (!RESORTS.some((x) => x.id === merged.selectedResortId)) merged.selectedResortId = DEFAULT_SETTINGS.selectedResortId;
      setSettings(merged);
      setLessons(l);
      setRoutes(r);
      setDays(d);
      setReady(true);
    })();
  }, []);

  const setProfile = useCallback((p: UserProfile | null) => {
    setProfileState(p);
    saveJSON(K.profile, p);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfileState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveJSON(K.profile, next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveJSON(K.settings, next);
      return next;
    });
  }, []);

  const completeLesson = useCallback((id: string) => {
    setLessons((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveJSON(K.lessons, next);
      return next;
    });
  }, []);

  const uncompleteLesson = useCallback((id: string) => {
    setLessons((prev) => {
      const next = prev.filter((x) => x !== id);
      saveJSON(K.lessons, next);
      return next;
    });
  }, []);

  const saveRoute = useCallback((r: SavedRoute) => {
    setRoutes((prev) => {
      const next = [r, ...prev.filter((x) => x.id !== r.id)];
      saveJSON(K.routes, next);
      return next;
    });
  }, []);

  const deleteRoute = useCallback((id: string) => {
    setRoutes((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveJSON(K.routes, next);
      return next;
    });
  }, []);

  const addSkiDay = useCallback((d: SkiDay) => {
    setDays((prev) => {
      const next = [d, ...prev.filter((x) => x.id !== d.id)];
      saveJSON(K.days, next);
      return next;
    });
  }, []);

  const deleteSkiDay = useCallback((id: string) => {
    setDays((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveJSON(K.days, next);
      return next;
    });
  }, []);

  const isDark = settings.themeMode === 'system' ? scheme === 'dark' : settings.themeMode === 'dark';

  const value = useMemo<AppState>(
    () => ({
      ready,
      profile,
      settings,
      completedLessons,
      savedRoutes,
      skiDays,
      palette: isDark ? dark : light,
      isDark,
      diffColors: isDark ? difficultyColorDark : difficultyColor,
      setProfile,
      updateProfile,
      setLevel: (level: Level) => updateProfile({ level }),
      updateSettings,
      completeLesson,
      uncompleteLesson,
      saveRoute,
      deleteRoute,
      addSkiDay,
      deleteSkiDay,
    }),
    [ready, profile, settings, completedLessons, savedRoutes, skiDays, isDark, setProfile, updateProfile, updateSettings, completeLesson, uncompleteLesson, saveRoute, deleteRoute, addSkiDay, deleteSkiDay],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp, AppProvider içinde kullanılmalı');
  return v;
}

export function useTheme() {
  const { palette, isDark, diffColors } = useApp();
  return { c: palette, isDark, diffColors };
}

export function useLevel(): Level {
  return useApp().profile?.level ?? 'baslangic';
}
