import type { GroupMember, Resort } from '../types';
import type { MapMember } from '../components/ResortMap';
import { geoToMap } from './geo';

export const STALE_MS = 5 * 60000;

export function membersOnMap(resort: Resort, members: GroupMember[], myUid?: string): MapMember[] {
  return members
    .filter((m) => m.uid !== myUid && (m.sharing || m.needsHelp))
    .map((m) => {
      const p = geoToMap(resort, m.lat, m.lon);
      return { uid: m.uid, name: m.name, color: m.color, photoUri: m.photoUri, x: p.x, y: p.y, needsHelp: m.needsHelp, stale: Date.now() - m.updatedAt > STALE_MS };
    })
    .filter((m) => m.x > -50 && m.x < 1050 && m.y > -50 && m.y < 1050);
}
