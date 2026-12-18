export function formatTime(iso: string | null): string {
  if (!iso) return '–';
  return new Date(iso).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' });
}

export function formatCountdown(countdown: number | null): string {
  if (countdown === null) return '–';
  if (countdown <= 0) return 'jetzt';
  return `${countdown} min`;
}

export function formatDelay(delaySec: number | null): string {
  if (delaySec === null) return 'keine Echtzeit';
  if (Math.abs(delaySec) < 30) return 'pünktlich';
  const minutes = Math.max(1, Math.round(Math.abs(delaySec) / 60));
  return `${delaySec < 0 ? '−' : '+'}${minutes} min`;
}

export function formatAge(updatedAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(updatedAt)) / 1000));
  if (seconds < 60) return `vor ${seconds} s`;
  return `vor ${Math.floor(seconds / 60)} min`;
}
