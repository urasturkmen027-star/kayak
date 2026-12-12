import { isFirebaseConfigured } from '../config';
import { firebaseBackend } from './firebase';
import { localBackend } from './local';
import type { Backend } from './types';

/** Firebase yapılandırılmışsa gerçek arka uç, değilse cihaz içi demo arka ucu. */
export const backend: Backend = isFirebaseConfigured ? firebaseBackend : localBackend;
export type { Backend, LeaderEntry } from './types';
