export type Locale = 'de' | 'en';

export const LANGUAGE_KEY = 'ubahn-wien:language';

const de = {
  appTitle: 'U-Bahn Wien: Pünktlichkeit',
  appSubtitle:
    'Nächste Züge mit Live-Verspätung. Pünktlich bedeutet eine Verspätung von −60 s bis +180 s.',
  languageLabel: 'Sprache',
  themeLabel: 'Darstellung',
  themeSystem: 'System',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  refresh: 'Aktualisieren',
  refreshing: 'Lade neue Daten …',
  loadingDepartures: 'Lade Abfahrten …',
  loadError: 'Daten konnten nicht geladen werden.',
  retry: 'Erneut versuchen',
  footer:
    'Datenquelle: Stadt Wien – data.wien.gv.at (CC BY 4.0), Wiener Linien OGD Realtime. Pünktlichkeitsregel nach ÖffiGo, ohne deren Daten zu verwenden.',
  stationSearchHeading: 'Station wählen',
  stationQueryLabel: 'Name oder Teil des Namens',
  stationQueryPlaceholder: 'z. B. Stephansplatz',
  lineLegend: 'Linie',
  lineAll: 'Alle',
  stationCountOne: '{count} Station',
  stationCountMany: '{count} Stationen',
  noStationsFound: 'Keine passende Station gefunden.',
  favoriteAdd: 'Als Favorit merken',
  favoriteRemove: 'Favorit entfernen',
  favoriteSaved: 'Gemerkt',
  favoriteSave: 'Merken',
  boardHeading: 'Nächste Züge',
  updatedAge: 'Aktualisiert {age}',
  noDepartures: 'Keine Abfahrten vorhanden.',
  direction: 'Richtung {towards}',
  plannedLabel: 'Plan',
  actualLabel: 'Ist',
  onStop: 'am Bahnsteig',
  platform: 'Bahnsteig {platform}',
  statusOnTime: 'pünktlich',
  statusEarly: 'früh',
  statusLate: 'spät',
  statusNoRealtime: 'keine Echtzeit',
  disruptionsHeading: 'Störungen',
  noticeFallback: 'Meldung',
  formatNow: 'jetzt',
  ageSeconds: 'vor {seconds} s',
  ageMinutes: 'vor {minutes} min',
} as const;

export type MessageKey = keyof typeof de;

const en: Record<MessageKey, string> = {
  appTitle: 'Vienna U-Bahn: Punctuality',
  appSubtitle: 'Next trains with live delays. On time means a delay of −60 s to +180 s.',
  languageLabel: 'Language',
  themeLabel: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  refresh: 'Refresh',
  refreshing: 'Loading new data …',
  loadingDepartures: 'Loading departures …',
  loadError: 'Data could not be loaded.',
  retry: 'Try again',
  footer:
    'Data source: City of Vienna – data.wien.gv.at (CC BY 4.0), Wiener Linien OGD Realtime. Punctuality rule based on ÖffiGo, without using their data.',
  stationSearchHeading: 'Choose station',
  stationQueryLabel: 'Name or part of the name',
  stationQueryPlaceholder: 'e.g. Stephansplatz',
  lineLegend: 'Line',
  lineAll: 'All',
  stationCountOne: '{count} station',
  stationCountMany: '{count} stations',
  noStationsFound: 'No matching station found.',
  favoriteAdd: 'Add to favorites',
  favoriteRemove: 'Remove from favorites',
  favoriteSaved: 'Saved',
  favoriteSave: 'Save',
  boardHeading: 'Next trains',
  updatedAge: 'Updated {age}',
  noDepartures: 'No departures available.',
  direction: 'Towards {towards}',
  plannedLabel: 'Scheduled',
  actualLabel: 'Actual',
  onStop: 'at platform',
  platform: 'Platform {platform}',
  statusOnTime: 'on time',
  statusEarly: 'early',
  statusLate: 'late',
  statusNoRealtime: 'no realtime',
  disruptionsHeading: 'Disruptions',
  noticeFallback: 'Notice',
  formatNow: 'now',
  ageSeconds: '{seconds} s ago',
  ageMinutes: '{minutes} min ago',
};

const messages: Record<Locale, Record<MessageKey, string>> = { de, en };

export type MessageParams = Record<string, string | number>;

export function isLocale(value: unknown): value is Locale {
  return value === 'de' || value === 'en';
}

export function localeFromBrowser(languages: readonly string[]): Locale {
  const preferred = languages.find((value) => value.trim() !== '');
  if (!preferred) return 'de';
  return preferred.toLowerCase().startsWith('de') ? 'de' : 'en';
}

function storedLocale(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch {
    return null;
  }
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    return navigator.languages;
  }
  return navigator.language ? [navigator.language] : [];
}

export function detectLocale(
  stored: string | null = storedLocale(),
  languages: readonly string[] = browserLanguages(),
): Locale {
  if (isLocale(stored)) return stored;
  return localeFromBrowser(languages);
}

export function t(locale: Locale, key: MessageKey, params?: MessageParams): string {
  const template = messages[locale][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
