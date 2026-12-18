import { describe, expect, it } from 'vitest';
import { detectLocale, isLocale, localeFromBrowser, t } from './i18n';

describe('Sprachwahl', () => {
  it('erkennt Deutsch und Englisch aus der Browsersprache', () => {
    expect(localeFromBrowser(['de-AT', 'de'])).toBe('de');
    expect(localeFromBrowser(['en-US', 'en'])).toBe('en');
    expect(localeFromBrowser([])).toBe('de');
  });

  it('bevorzugt eine gespeicherte gültige Auswahl vor dem Browser', () => {
    expect(detectLocale('de', ['en-US', 'en'])).toBe('de');
    expect(detectLocale('en', ['de-AT', 'de'])).toBe('en');
    expect(detectLocale('fr', ['en-GB'])).toBe('en');
  });

  it('prüft gültige Locale-Werte', () => {
    expect(isLocale('de')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it('setzt Parameter in Texte ein', () => {
    expect(t('de', 'stationCountMany', { count: 4 })).toBe('4 Stationen');
    expect(t('en', 'stationCountMany', { count: 4 })).toBe('4 stations');
    expect(t('de', 'direction', { towards: 'Leopoldau' })).toBe('Richtung Leopoldau');
    expect(t('en', 'direction', { towards: 'Leopoldau' })).toBe('Towards Leopoldau');
  });
});
