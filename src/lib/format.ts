import { t, type Locale, type MessageKey } from './i18n';
import type { DepartureStatus } from './types';

const STATUS_KEYS: Record<DepartureStatus, MessageKey> = {
  onTime: 'statusOnTime',
  early: 'statusEarly',
  late: 'statusLate',
  noRealtime: 'statusNoRealtime',
};

export function statusLabel(locale: Locale, status: DepartureStatus): string {
  return t(locale, STATUS_KEYS[status]);
}

export function formatTime(locale: Locale, iso: string | null): string {
  if (!iso) return '–';
  const tag = locale === 'de' ? 'de-AT' : 'en-GB';
  return new Date(iso).toLocaleTimeString(tag, { hour: '2-digit', minute: '2-digit' });
}

export function formatCountdown(locale: Locale, countdown: number | null): string {
  if (countdown === null) return '–';
  if (countdown <= 0) return t(locale, 'formatNow');
  return `${countdown} min`;
}

export function formatDelay(locale: Locale, delaySec: number | null): string {
  if (delaySec === null) return t(locale, 'statusNoRealtime');
  if (Math.abs(delaySec) < 30) return t(locale, 'statusOnTime');
  const minutes = Math.max(1, Math.round(Math.abs(delaySec) / 60));
  return `${delaySec < 0 ? '−' : '+'}${minutes} min`;
}

export function formatAge(locale: Locale, updatedAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(updatedAt)) / 1000));
  if (seconds < 60) return t(locale, 'ageSeconds', { seconds });
  return t(locale, 'ageMinutes', { minutes: Math.floor(seconds / 60) });
}
