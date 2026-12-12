// Cihaz içi demo arka ucu: internet ve hesap gerektirmez. Örnek arkadaşlar haritada
// pistler boyunca hareket eder, hızlı mesajlara cevap verir. Veriler AsyncStorage'da tutulur.
import type { Group, GroupMember, GroupMessage, ReportKind, StatusReport, UserProfile } from '../../types';
import type { Backend, LeaderEntry, Unsubscribe } from './types';
import { loadJSON, saveJSON } from '../storage';
import { getResort } from '../../data/resorts';
import { liftPoints, pistePoints } from '../../lib/mapGeometry';
import { mapToGeo } from '../../lib/geo';

const FRIENDS = [
  { uid: 'f-ece', name: 'Ece', color: '#E91E63', speed: 72, km: 41.2, runs: 38 },
  { uid: 'f-kaan', name: 'Kaan', color: '#FF9800', speed: 88, km: 55.8, runs: 44 },
  { uid: 'f-selin', name: 'Selin', color: '#9C27B0', speed: 61, km: 29.4, runs: 31 },
  { uid: 'f-mert', name: 'Mert', color: '#009688', speed: 79, km: 47.0, runs: 52 },
];

const REPLIES: Record<string, string[]> = {
  'Kafede buluşalım': ['Tamam, 10 dk içinde oradayım ☕', 'Geliyorum!'],
  'Lift başındayım': ['Bekle, iniyorum 🏂', 'Gördüm seni!'],
  'Beni bekleyin': ['Bekliyoruz, acele etme 👍'],
  'Bitirdim': ['Ben de bir tur daha atıp geliyorum', 'Süper gündü! 🙌'],
  'Yardım lazım': ['Neredesin? Hemen geliyorum! 🚨', 'Kayak devriyesini arıyorum, konumunu görüyorum.'],
};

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
let simTimer: ReturnType<typeof setInterval> | null = null;
const friendProgress = new Map<string, { kind: 'piste' | 'lift'; id: string; t: number }>();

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

function friendMembers(resortId: string): GroupMember[] {
  const r = getResort(resortId);
  return FRIENDS.slice(0, 3).map((f, i) => {
    const n = r.map.nodes[(i * 2 + 1) % r.map.nodes.length];
    const g = mapToGeo(r, n.x + 20, n.y + 10);
    return { uid: f.uid, name: f.name, color: f.color, lat: g.lat, lon: g.lon, updatedAt: Date.now() - i * 60000, sharing: true, battery: 80 - i * 17 };
  });
}

function stepFriends() {
  for (const g of groups.values()) {
    if (!groupEmitters.get(g.code)?.size) continue;
    const r = getResort(g.resortId);
    let changed = false;
    g.members = g.members.map((m) => {
      if (!m.uid.startsWith('f-') || !m.sharing) return m;
      let p = friendProgress.get(m.uid);
      if (!p || p.t >= 1) {
        const usePiste = Math.random() > 0.4;
        const list = usePiste ? r.map.pistes : r.map.lifts;
        const item = list[Math.floor(Math.random() * list.length)];
        p = { kind: usePiste ? 'piste' : 'lift', id: item.id, t: 0 };
      }
      p.t = Math.min(1, p.t + (p.kind === 'piste' ? 0.18 : 0.1));
      friendProgress.set(m.uid, p);
      const poly = p.kind === 'piste' ? pistePoints(r, r.map.pistes.find((x) => x.id === p!.id)!, 10) : liftPoints(r, r.map.lifts.find((x) => x.id === p!.id)!);
      const k = Math.min(poly.length - 2, Math.floor(p.t * (poly.length - 1)));
      const f = p.t * (poly.length - 1) - k;
      const x = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * f;
      const y = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * f;
      const geo = mapToGeo(r, x, y);
      changed = true;
      return { ...m, lat: geo.lat, lon: geo.lon, updatedAt: Date.now() };
    });
    if (changed) persist(g);
  }
}

function ensureSim() {
  if (!simTimer) simTimer = setInterval(stepFriends, 8000);
}

function sampleReports(resortId: string): StatusReport[] {
  const now = Date.now();
  const mk = (kind: ReportKind, minAgo: number, conf: number, user: string): StatusReport => ({ id: `${resortId}-${kind}-${minAgo}`, resortId, kind, createdAt: now - minAgo * 60000, confirmations: conf, userName: user });
  return [mk('toz_kar', 25, 12, 'Kaan'), mk('kuyruk_uzun', 50, 7, 'Ece'), mk('kar_buzlu', 140, 3, 'Mert'), mk('restoran_kapali', 230, 2, 'Selin'), mk('pist_kapali', 300, 5, 'Deniz')];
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
      if (!all[resortId]) all[resortId] = sampleReports(resortId);
      cb([...all[resortId]].sort((a, b) => b.createdAt - a.createdAt));
    });
    return un;
  },
  async addReport(resortId, kind, user) {
    const all = await getReports();
    const list = all[resortId] ?? sampleReports(resortId);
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
    const list: LeaderEntry[] = FRIENDS.map((f) => ({ uid: f.uid, name: f.name, maxSpeedKmh: f.speed, distanceKm: f.km, runs: f.runs }));
    list.push({ uid: me.uid, name: me.name + ' (sen)', photoUri: me.photoUri, maxSpeedKmh: mine?.maxSpeedKmh ?? 0, distanceKm: mine?.distanceKm ?? 0, runs: mine?.runs ?? 0, isMe: true });
    return list;
  },

  async createGroup(name, resortId, me) {
    const code = makeCode();
    const g: Group = {
      code,
      name,
      resortId,
      members: [me, ...friendMembers(resortId)],
      messages: [{ id: 'm0', uid: 'system', name: 'KarRota', text: `Grup kuruldu. Davet kodu: ${code}`, createdAt: Date.now() }],
      meeting: null,
      sharedRoutes: [],
    };
    persist(g);
    return code;
  },
  async joinGroup(code, me) {
    let g = await loadGroup(code);
    if (!g) {
      // Demo: geçerli 6 haneli herhangi bir kod, örnek arkadaşlarla bir gruba katılır
      if (!/^\d{6}$/.test(code)) return false;
      g = { code, name: 'Kayak Ekibi', resortId: 'uludag', members: friendMembers('uludag'), messages: [], meeting: null, sharedRoutes: [] };
    }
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
    ensureSim();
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
    const replies = REPLIES[msg.text];
    if (replies && !msg.uid.startsWith('f-')) {
      const friend = g.members.find((m) => m.uid.startsWith('f-'));
      if (friend)
        setTimeout(() => {
          localBackend.sendMessage(code, { uid: friend.uid, name: friend.name, text: replies[Math.floor(Math.random() * replies.length)] });
        }, 3500);
    }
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
