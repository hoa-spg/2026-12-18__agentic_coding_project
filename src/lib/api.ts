import type { DeparturesResponse } from './types';

export async function getDepartures(diva: string, signal: AbortSignal): Promise<DeparturesResponse> {
  const response = await fetch(`/api/departures?diva=${encodeURIComponent(diva)}`, {
    headers: { accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `HTTP ${response.status}`);
  }

  return (await response.json()) as DeparturesResponse;
}
