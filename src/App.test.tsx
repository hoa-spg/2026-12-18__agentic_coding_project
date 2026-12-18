import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
      status: 'onTime',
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
      status: 'noRealtime',
      onStop: false,
    },
  ],
};

function setBrowserLanguages(values: string[]): void {
  Object.defineProperty(window.navigator, 'languages', {
    value: values,
    configurable: true,
  });
}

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
  setBrowserLanguages(['de-AT', 'de']);
  document.documentElement.lang = 'de';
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

  it('zeigt alle Stationen ohne zusätzliche Abfragen und lädt Abfahrten bei Auswahl', async () => {
    renderApp();
    await screen.findByText('Richtung Leopoldau');
    const requests = vi.mocked(fetch).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Karte' }));
    const current = await screen.findByRole('button', { name: 'Stephansplatz · U1, U3' });
    expect(current.getAttribute('aria-current')).toBe('true');
    expect(screen.getAllByRole('button', { name: / · U/ })).toHaveLength(stations.length);
    expect(fetch).toHaveBeenCalledTimes(requests);

    const marker = screen.getByRole('button', { name: 'Siebenhirten · U6' });
    fireEvent.click(marker);
    expect(screen.getByRole('heading', { name: 'Siebenhirten' })).toBeTruthy();
    expect(marker.getAttribute('aria-current')).toBe('true');
    expect(fetch).toHaveBeenCalledWith('/api/departures?diva=60201235', expect.anything());
    fireEvent.click(await screen.findByRole('button', { name: 'Als Favorit merken: Siebenhirten' }));
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(screen.getByRole('button', { name: 'Favorit entfernen: Siebenhirten' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Siebenhirten/ }).getAttribute('aria-current')).toBe('true');
  });

  it('teilt Filter und Suche mit der Karte und erlaubt Auswahl per Tastatur', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'U6' }));
    fireEvent.click(screen.getByRole('button', { name: 'Karte' }));
    await screen.findByRole('button', { name: 'Siebenhirten · U6' });
    expect(screen.getAllByRole('button', { name: / · U/ })).toHaveLength(24);

    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'Siebenhirten' } });
    expect(screen.getAllByRole('button', { name: / · U/ })).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Stephansplatz' })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Siebenhirten · U6' }), { key: 'Enter' });
    expect(screen.getByRole('heading', { name: 'Siebenhirten' })).toBeTruthy();
    fireEvent.change(search, { target: { value: 'xyz' } });
    expect(screen.getByText('Keine passende Station gefunden.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Siebenhirten' })).toBeTruthy();
  });

  it('legt kein Favoriten-Limit fest', () => {
    const seeded = stations.slice(0, 20);
    const extra = stations[20];
    localStorage.setItem(
      'ubahn-wien:favorites',
      JSON.stringify(seeded.map((station) => station.diva)),
    );

    renderApp();
    fireEvent.click(screen.getByRole('button', { name: `Als Favorit merken: ${extra.name}` }));

    const saved = JSON.parse(localStorage.getItem('ubahn-wien:favorites') ?? '[]') as string[];
    expect(saved).toHaveLength(21);
    expect(saved).toContain(extra.diva);
    expect(screen.getByRole('button', { name: `Favorit entfernen: ${extra.name}` })).toBeTruthy();
  });

  it('zeigt die UI automatisch auf Englisch bei englischer Browsersprache', async () => {
    setBrowserLanguages(['en-US', 'en']);
    renderApp();

    expect(await screen.findByText('Towards Leopoldau')).toBeTruthy();
    expect(screen.getByText('Next trains')).toBeTruthy();
    expect(screen.getByText('on time')).toBeTruthy();
    expect(screen.getByText('Disruptions')).toBeTruthy();
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Vienna U-Bahn: Punctuality');
  });

  it('lässt die Sprache manuell umschalten und behält sie über einen Reload', async () => {
    setBrowserLanguages(['en-US', 'en']);
    const view = renderApp();

    expect(await screen.findByText('Towards Leopoldau')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'de' } });

    expect(await screen.findByText('Richtung Leopoldau')).toBeTruthy();
    expect(document.documentElement.lang).toBe('de');
    expect(document.title).toBe('U-Bahn Wien: Pünktlichkeit');
    expect(localStorage.getItem('ubahn-wien:language')).toBe('de');

    view.unmount();
    renderApp();
    expect(await screen.findByText('Richtung Leopoldau')).toBeTruthy();
    expect(screen.queryByText('Next trains')).toBeNull();
  });

  it('schaltet die Darstellung um und behält sie über einen Reload', () => {
    const view = renderApp();
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.change(screen.getByLabelText('Darstellung'), { target: { value: 'light' } });

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(localStorage.getItem('ubahn-wien:theme')).toBe('light');

    view.unmount();
    renderApp();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('folgt bei System der Browsereinstellung und reagiert auf Wechsel', () => {
    let dark = false;
    let listener: (() => void) | undefined;
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        get matches() {
          return query === '(prefers-color-scheme: dark)' ? dark : false;
        },
        media: query,
        addEventListener: (_event: string, callback: () => void) => {
          listener = callback;
        },
        removeEventListener: vi.fn(),
      })),
    );

    renderApp();
    expect(document.documentElement.dataset.theme).toBe('light');

    dark = true;
    act(() => listener?.());
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('zeigt die Theme-Beschriftung auf Englisch', async () => {
    setBrowserLanguages(['en-US', 'en']);
    renderApp();

    expect(await screen.findByLabelText('Theme')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Light' })).toBeTruthy();
  });
});
