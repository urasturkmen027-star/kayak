import { useEffect, useState } from 'react';
import type { ReportKind, StatusReport } from '../types';
import { backend } from '../services/backend';
import { useApp } from '../state/AppContext';

export const REPORT_META: Record<ReportKind, { label: string; icon: string; color: string }> = {
  kuyruk_uzun: { label: 'Kuyruk uzun', icon: '⏳', color: '#E06A00' },
  kar_buzlu: { label: 'Kar buzlu', icon: '🧊', color: '#1565C0' },
  pist_kapali: { label: 'Pist kapalı', icon: '⛔', color: '#C62828' },
  toz_kar: { label: 'Toz kar harika', icon: '❄️', color: '#0E8A3E' },
  restoran_kapali: { label: 'Restoran kapalı', icon: '🍽️', color: '#6D4C41' },
};

export const REPORT_FADE_MS = 3 * 3600000; // 3 saatten eski bildirimler soluklaşır

export function useReports(resortId: string) {
  const { profile } = useApp();
  const [reports, setReports] = useState<StatusReport[]>([]);
  useEffect(() => backend.subscribeReports(resortId, setReports), [resortId]);
  return {
    reports,
    add: (kind: ReportKind) => profile && backend.addReport(resortId, kind, profile),
    confirm: (id: string) => profile && backend.confirmReport(resortId, id, profile.uid),
  };
}
