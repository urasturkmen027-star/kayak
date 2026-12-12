// Firebase arka ucu (Auth + Firestore). .env içinde EXPO_PUBLIC_FIREBASE_* tanımlıysa kullanılır.
// Firestore yapısı:
//   users/{uid}                         profil
//   leaderboard/{uid}                   sezon toplamları
//   reports/{resortId}/items/{id}       durum bildirimleri
//   groups/{code}                       {name, resortId, meeting, createdAt}
//   groups/{code}/members/{uid}         canlı konum
//   groups/{code}/messages/{id}         mesajlar
//   groups/{code}/routes/{id}           paylaşılan rotalar
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FA from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { Group, GroupMember, GroupMessage, MeetingPoint, SavedRoute, StatusReport, UserProfile } from '../../types';
import type { Backend, LeaderEntry } from './types';
import { firebaseConfig } from '../config';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: FA.Auth | null = null;

function init() {
  if (app) return;
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  db = getFirestore(app);
  if (Platform.OS === 'web') auth = FA.getAuth(app);
  else {
    try {
      // getReactNativePersistence yalnızca React Native paketinde bulunur
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { getReactNativePersistence } = FA as any;
      auth = FA.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    } catch {
      auth = FA.getAuth(app);
    }
  }
}

const D = () => {
  init();
  return db!;
};
const A = () => {
  init();
  return auth!;
};

const ms = (v: unknown): number => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const x = v as any;
  if (typeof x === 'number') return x;
  if (x?.toMillis) return x.toMillis();
  return Date.now();
};

async function profileFor(u: FA.User, fallback: Partial<UserProfile>): Promise<UserProfile> {
  const snap = await getDoc(doc(D(), 'users', u.uid));
  if (snap.exists()) return snap.data() as UserProfile;
  const p: UserProfile = {
    uid: u.uid,
    name: fallback.name ?? u.displayName ?? 'Kayakçı',
    email: u.email ?? undefined,
    photoUri: u.photoURL ?? undefined,
    level: 'baslangic',
    provider: fallback.provider ?? 'email',
  };
  await setDoc(doc(D(), 'users', u.uid), JSON.parse(JSON.stringify(p)));
  return p;
}

export const firebaseBackend: Backend = {
  mode: 'firebase',

  async signInEmail(email, password) {
    const cred = await FA.signInWithEmailAndPassword(A(), email, password);
    return profileFor(cred.user, { provider: 'email' });
  },
  async signUpEmail(name, email, password) {
    const cred = await FA.createUserWithEmailAndPassword(A(), email, password);
    await FA.updateProfile(cred.user, { displayName: name });
    return profileFor(cred.user, { name, provider: 'email' });
  },
  async signInGoogle(idToken) {
    if (!idToken) throw new Error('Google kimlik doğrulaması alınamadı.');
    const cred = await FA.signInWithCredential(A(), FA.GoogleAuthProvider.credential(idToken));
    return profileFor(cred.user, { provider: 'google' });
  },
  async signOut() {
    await FA.signOut(A());
  },
  async saveProfile(p) {
    await setDoc(doc(D(), 'users', p.uid), JSON.parse(JSON.stringify(p)), { merge: true });
  },

  subscribeReports(resortId, cb) {
    const since = Date.now() - 12 * 3600000;
    const q = query(collection(D(), 'reports', resortId, 'items'), where('createdAtMs', '>', since), orderBy('createdAtMs', 'desc'), limit(50));
    const uid = A().currentUser?.uid;
    return onSnapshot(q, (snap) =>
      cb(
        snap.docs.map((d) => {
          const x = d.data();
          return { id: d.id, resortId, kind: x.kind, createdAt: x.createdAtMs, confirmations: x.confirmations ?? 1, confirmedByMe: uid ? (x.confirmedBy ?? []).includes(uid) : false, userName: x.userName } as StatusReport;
        }),
      ),
    );
  },
  async addReport(resortId, kind, user) {
    const col = collection(D(), 'reports', resortId, 'items');
    const recent = await getDocs(query(col, where('kind', '==', kind), where('createdAtMs', '>', Date.now() - 30 * 60000), limit(1)));
    if (!recent.empty) {
      const d = recent.docs[0];
      if (!(d.data().confirmedBy ?? []).includes(user.uid)) await updateDoc(d.ref, { confirmations: increment(1), confirmedBy: arrayUnion(user.uid) });
      return;
    }
    await addDoc(col, { kind, createdAtMs: Date.now(), createdAt: serverTimestamp(), confirmations: 1, confirmedBy: [user.uid], userName: user.name });
  },
  async confirmReport(resortId, reportId, uid) {
    const ref = doc(D(), 'reports', resortId, 'items', reportId);
    const snap = await getDoc(ref);
    if (snap.exists() && !(snap.data().confirmedBy ?? []).includes(uid)) await updateDoc(ref, { confirmations: increment(1), confirmedBy: arrayUnion(uid) });
  },

  async publishStats(user, totals) {
    await setDoc(doc(D(), 'leaderboard', user.uid), { uid: user.uid, name: user.name, photoUri: user.photoUri ?? null, ...totals, updatedAt: serverTimestamp() }, { merge: true });
  },
  async getLeaderboard(me) {
    const snap = await getDocs(query(collection(D(), 'leaderboard'), orderBy('distanceKm', 'desc'), limit(50)));
    return snap.docs.map((d) => {
      const x = d.data();
      return { uid: x.uid, name: x.uid === me.uid ? `${x.name} (sen)` : x.name, photoUri: x.photoUri ?? undefined, maxSpeedKmh: x.maxSpeedKmh ?? 0, distanceKm: x.distanceKm ?? 0, runs: x.runs ?? 0, isMe: x.uid === me.uid } as LeaderEntry;
    });
  },

  async createGroup(name, resortId, me) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code = String(Math.floor(100000 + Math.random() * 900000));
      if (!(await getDoc(doc(D(), 'groups', code))).exists()) break;
    }
    await setDoc(doc(D(), 'groups', code), { name, resortId, meeting: null, createdAt: serverTimestamp(), owner: me.uid });
    await setDoc(doc(D(), 'groups', code, 'members', me.uid), JSON.parse(JSON.stringify(me)));
    return code;
  },
  async joinGroup(code, me) {
    const g = await getDoc(doc(D(), 'groups', code));
    if (!g.exists()) return false;
    await setDoc(doc(D(), 'groups', code, 'members', me.uid), JSON.parse(JSON.stringify(me)));
    await addDoc(collection(D(), 'groups', code, 'messages'), { uid: 'system', name: 'KarRota', text: `${me.name} gruba katıldı`, createdAt: Date.now() });
    return true;
  },
  async leaveGroup(code, uid) {
    await deleteDoc(doc(D(), 'groups', code, 'members', uid));
  },
  subscribeGroup(code, cb) {
    const state: { base: Omit<Group, 'members' | 'messages' | 'sharedRoutes'> | null; members: GroupMember[]; messages: GroupMessage[]; routes: SavedRoute[] } = { base: null, members: [], messages: [], routes: [] };
    const emit = () => cb(state.base ? { ...state.base, members: state.members, messages: state.messages, sharedRoutes: state.routes } : null);
    const unsubs = [
      onSnapshot(doc(D(), 'groups', code), (s) => {
        state.base = s.exists() ? { code, name: s.data().name, resortId: s.data().resortId, meeting: (s.data().meeting as MeetingPoint) ?? null } : null;
        emit();
      }),
      onSnapshot(collection(D(), 'groups', code, 'members'), (s) => {
        state.members = s.docs.map((d) => ({ ...(d.data() as GroupMember), updatedAt: ms(d.data().updatedAt) }));
        emit();
      }),
      onSnapshot(query(collection(D(), 'groups', code, 'messages'), orderBy('createdAt', 'desc'), limit(100)), (s) => {
        state.messages = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupMessage, 'id'>), createdAt: ms(d.data().createdAt) })).reverse();
        emit();
      }),
      onSnapshot(collection(D(), 'groups', code, 'routes'), (s) => {
        state.routes = s.docs.map((d) => d.data() as SavedRoute);
        emit();
      }),
    ];
    return () => unsubs.forEach((u) => u());
  },
  async updateMember(code, uid, patch) {
    await setDoc(doc(D(), 'groups', code, 'members', uid), JSON.parse(JSON.stringify(patch)), { merge: true });
  },
  async sendMessage(code, msg) {
    await addDoc(collection(D(), 'groups', code, 'messages'), { ...msg, createdAt: Date.now() });
  },
  async setMeeting(code, meeting) {
    await updateDoc(doc(D(), 'groups', code), { meeting: meeting ? JSON.parse(JSON.stringify(meeting)) : null });
  },
  async shareRoute(code, route) {
    await setDoc(doc(D(), 'groups', code, 'routes', route.id), JSON.parse(JSON.stringify(route)));
  },
};
