// Cihaz içi arka uç: Firebase yapılandırılmamışsa kullanılır. Hesap gerektirmez; veriler yalnızca
// bu cihazda (AsyncStorage) tutulur. Sahte kullanıcı, bildirim ya da sıralama ÜRETMEZ: başka
// cihazlarla grup, ortak durum bildirimleri ve sıralama için Firebase gerekir (bkz. README).
import type { Group, GroupMessage, StatusReport, UserProfile } from '../../types';
import type { Backend, LeaderEntry, Unsubscribe } from './types';
import { loadJSON, saveJSON } from '../storage';

type Listener<T> = (v: T) => void;

class Emitter<T> {
  private ls = new Set<Listener<T>>();
  on(l: Listener<T>): Unsubscribe {
    this.ls.add(l);
    return () => this.ls.delete(l);
  }
  emit(v: T) {
    this.ls.forEach((l) => l(v));
  }
  get size() {
    return this.ls.size;
  }
}

function makeCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

const groups = new Map<string, Group>();
const groupEmitters = new Map<string, Emitter<Group | null>>();
const reportEmitters = new Map<string, Emitter<StatusReport[]>>();
let reportsCache: Record<string, StatusReport[]> | null = null;

async function loadGroup(code: string): Promise<Group | null> {
  if (groups.has(code)) return groups.get(code)!;
  const g = await loadJSON<Group | null>(`local:group:${code}`, null);
  if (g) groups.set(code, g);
  return g;
}

function persist(g: Group) {
  groups.set(g.code, g);
  saveJSON(`local:group:${g.code}`, g);
  groupEmitters.get(g.code)?.emit({ ...g });
}

async function getReports(): Promise<Record<string, StatusReport[]>> {
  if (!reportsCache) reportsCache = await loadJSON<Record<string, StatusReport[]>>('local:reports', {});
  return reportsCache;
}

export const localBackend: Backend = {
  mode: 'local',

  async signInEmail(email) {
    const saved = await loadJSON<UserProfile | null>(`local:user:${email.toLowerCase()}`, null);
    if (!saved) throw new Error('Bu e-postayla kayıtlı hesap bulunamadı. Önce kayıt ol.');
    return saved;
  },
  async signUpEmail(name, email) {
    const p: UserProfile = { uid: 'u-' + Date.now(), name, email, level: 'baslangic', provider: 'email' };
    await saveJSON(`local:user:${email.toLowerCase()}`, p);
    return p;
  },
  async signInGoogle(_token, fallbackName) {
    return { uid: 'g-' + Date.now(), name: fallbackName || 'Google Kullanıcısı', level: 'baslangic', provider: 'google' };
  },
  async signOut() {},
  async saveProfile(p) {
    if (p.email) await saveJSON(`local:user:${p.email.toLowerCase()}`, p);
  },

  subscribeReports(resortId, cb) {
    if (!reportEmitters.has(resortId)) reportEmitters.set(resortId, new Emitter());
    const un = reportEmitters.get(resortId)!.on(cb);
    getReports().then((all) => {
      if (!all[resortId]) all[resortId] = [];
      cb([...all[resortId]].sort((a, b) => b.createdAt - a.createdAt));
    });
    return un;
  },
  async addReport(resortId, kind, user) {
    const all = await getReports();
    const list = all[resortId] ?? [];
    // Aynı tür son 30 dk içinde bildirildiyse yeni kayıt yerine onay ekle
    const recent = list.find((r) => r.kind === kind && Date.now() - r.createdAt < 30 * 60000);
    if (recent) {
      if (!recent.confirmedByMe) {
        recent.confirmations++;
        recent.confirmedByMe = true;
      }
    } else list.unshift({ id: `${resortId}-${Date.now()}`, resortId, kind, createdAt: Date.now(), confirmations: 1, confirmedByMe: true, userName: user.name });
    all[resortId] = list;
    saveJSON('local:reports', all);
    reportEmitters.get(resortId)?.emit([...list].sort((a, b) => b.createdAt - a.createdAt));
  },
  async confirmReport(resortId, reportId) {
    const all = await getReports();
    const list = all[resortId] ?? [];
    const r = list.find((x) => x.id === reportId);
    if (r && !r.confirmedByMe) {
      r.confirmations++;
      r.confirmedByMe = true;
      saveJSON('local:reports', all);
      reportEmitters.get(resortId)?.emit([...list].sort((a, b) => b.createdAt - a.createdAt));
    }
  },

  async publishStats(user, totals) {
    await saveJSON('local:mystats', { uid: user.uid, name: user.name, photoUri: user.photoUri, ...totals });
  },
  async getLeaderboard(me) {
    const mine = await loadJSON<LeaderEntry | null>('local:mystats', null);
    const list: LeaderEntry[] = [];
    list.push({ uid: me.uid, name: me.name + ' (sen)', photoUri: me.photoUri, maxSpeedKmh: mine?.maxSpeedKmh ?? 0, distanceKm: mine?.distanceKm ?? 0, runs: mine?.runs ?? 0, isMe: true });
    return list;
  },

  async createGroup(name, resortId, me) {
    const code = makeCode();
    const g: Group = {
      code,
      name,
      resortId,
      members: [me],
      messages: [{ id: 'm0', uid: 'system', name: 'KarRota', text: `Grup kuruldu. Davet kodu: ${code}`, createdAt: Date.now() }],
      meeting: null,
      sharedRoutes: [],
    };
    persist(g);
    return code;
  },
  async joinGroup(code, me) {
    let g = await loadGroup(code);
    // Yerel modda yalnızca bu cihazda kurulmuş gruplara katılınabilir
    if (!g) return false;
    g.members = [...g.members.filter((m) => m.uid !== me.uid), me];
    g.messages = [...g.messages, { id: 'j' + Date.now(), uid: 'system', name: 'KarRota', text: `${me.name} gruba katıldı`, createdAt: Date.now() }];
    persist(g);
    return true;
  },
  async leaveGroup(code, uid) {
    const g = await loadGroup(code);
    if (!g) return;
    g.members = g.members.filter((m) => m.uid !== uid);
    persist(g);
  },
  subscribeGroup(code, cb) {
    if (!groupEmitters.has(code)) groupEmitters.set(code, new Emitter());
    const un = groupEmitters.get(code)!.on(cb);
    loadGroup(code).then((g) => cb(g ? { ...g } : null));
    return un;
  },
  async updateMember(code, uid, patch) {
    const g = await loadGroup(code);
    if (!g) return;
    g.members = g.members.map((m) => (m.uid === uid ? { ...m, ...patch } : m));
    persist(g);
  },
  async sendMessage(code, msg) {
    const g = await loadGroup(code);
    if (!g) return;
    const full: GroupMessage = { ...msg, id: 'm' + Date.now() + Math.random().toString(36).slice(2, 5), createdAt: Date.now() };
    g.messages = [...g.messages.slice(-99), full];
    persist(g);
  },
  async setMeeting(code, meeting) {
    const g = await loadGroup(code);
    if (!g) return;
    g.meeting = meeting;
    persist(g);
  },
  async shareRoute(code, route) {
    const g = await loadGroup(code);
    if (!g) return;
    g.sharedRoutes = [route, ...(g.sharedRoutes ?? []).filter((r) => r.id !== route.id)];
    persist(g);
  },
};
