import type { Group, GroupMember, GroupMessage, MeetingPoint, ReportKind, SavedRoute, StatusReport, UserProfile } from '../../types';

export interface LeaderEntry {
  uid: string;
  name: string;
  photoUri?: string;
  maxSpeedKmh: number;
  distanceKm: number;
  runs: number;
  isMe?: boolean;
}

export type Unsubscribe = () => void;

/**
 * Arka uç sözleşmesi. `local` (cihaz içi demo, örnek arkadaşlar) ve `firebase`
 * (Firestore + Auth) aynı arayüzü uygular; gerçek veriye geçerken ekranlar değişmez.
 */
export interface Backend {
  mode: 'local' | 'firebase';

  signInEmail(email: string, password: string): Promise<UserProfile>;
  signUpEmail(name: string, email: string, password: string): Promise<UserProfile>;
  signInGoogle(idToken: string | null, fallbackName?: string): Promise<UserProfile>;
  signOut(): Promise<void>;
  saveProfile(p: UserProfile): Promise<void>;

  subscribeReports(resortId: string, cb: (r: StatusReport[]) => void): Unsubscribe;
  addReport(resortId: string, kind: ReportKind, user: UserProfile): Promise<void>;
  confirmReport(resortId: string, reportId: string, uid: string): Promise<void>;

  publishStats(user: UserProfile, totals: { maxSpeedKmh: number; distanceKm: number; runs: number }): Promise<void>;
  getLeaderboard(me: UserProfile): Promise<LeaderEntry[]>;

  createGroup(name: string, resortId: string, me: GroupMember): Promise<string>;
  joinGroup(code: string, me: GroupMember): Promise<boolean>;
  leaveGroup(code: string, uid: string): Promise<void>;
  subscribeGroup(code: string, cb: (g: Group | null) => void): Unsubscribe;
  updateMember(code: string, uid: string, patch: Partial<GroupMember>): Promise<void>;
  sendMessage(code: string, msg: Omit<GroupMessage, 'id' | 'createdAt'>): Promise<void>;
  setMeeting(code: string, meeting: MeetingPoint | null): Promise<void>;
  shareRoute(code: string, route: SavedRoute): Promise<void>;
}
