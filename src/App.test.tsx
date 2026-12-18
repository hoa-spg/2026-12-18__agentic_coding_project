import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { stations } from './lib/stations';
import type { DeparturesResponse } from './lib/types';

const now = Date.now();
const stephansplatz = stations.find((station) => station.diva === '60201320')!;
const payload: DeparturesResponse = {
  station: stephansplatz,
  updatedAt: new Date(now).toISOString(),
  messages: [{ title: 'U1 gestört', text: 'Verzögerungen im Berufsverkehr' }],
  departures: [
    {
      id: 'U1|Leopoldau|1',
      line: 'U1',
      towards: 'Leopoldau',
      platform: '1',
      plannedAt: new Date(now).toISOString(),
      realAt: new Date(now + 120_000).toISOString(),
      countdown: 1,
      delaySec: 120,
      status: 'pünktlich',
      onStop: false,
    },
    {
      id: 'U3|Ottakring|2',
      line: 'U3',
      towards: 'Ottakring',
      platform: '1',
      plannedAt: new Date(now + 300_000).toISOString(),
      realAt: null,
      countdown: 5,
      delaySec: null,
      status: 'keine Echtzeit',
      onStop: false,
    },
  ],
};

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => payload })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('zeigt Abfahrten, Status und Störungen', async () => {
    renderApp();

    expect(await screen.findByText('Richtung Leopoldau')).toBeTruthy();
    expect(screen.getByText('Richtung Ottakring')).toBeTruthy();
    expect(screen.getByText('pünktlich')).toBeTruthy();
    expect(
      screen.getByText('Live: 1 von 1 pünktlich · nur Live-Daten, keine Historie'),
    ).toBeTruthy();
    expect(screen.getAllByText('keine Echtzeit').length).toBeGreaterThan(0);
    expect(screen.getByText('U1 gestört')).toBeTruthy();
    expect(screen.getByText(/Aktualisiert vor/)).toBeTruthy();
  });

  it('filtert Stationen nach Linie und Auswahl', async () => {
    renderApp();

    fireEvent.click(screen.getByRole('button', { name: 'U6' }));
    expect(screen.getByText('24 Stationen')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Name oder Teil des Namens'), {
      target: { value: 'Siebenhirten' },
    });
    fireEvent.click(await screen.findByRole('button', { name: /^Siebenhirten/ }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Siebenhirten' })).toBeTruthy();
    });
  });

  it('merkt sich Favoriten lokal', () => {
    renderApp();

    fireEvent.click(screen.getByRole('button', { name: 'Als Favorit merken: Stephansplatz' }));

    expect(localStorage.getItem('ubahn-wien:favorites')).toContain('60201320');
    expect(
      screen.getByRole('button', { name: 'Favorit entfernen: Stephansplatz' }),
    ).toBeTruthy();
  });
});
