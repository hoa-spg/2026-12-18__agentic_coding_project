import { describe, expect, it } from 'vitest';
import { applyTheme, detectTheme, isThemePreference, resolveTheme } from './theme';

describe('Darstellung', () => {
  it('prüft gültige Theme-Werte', () => {
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('auto')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it('bevorzugt eine gespeicherte gültige Auswahl', () => {
    expect(detectTheme('light')).toBe('light');
    expect(detectTheme('dark')).toBe('dark');
    expect(detectTheme('system')).toBe('system');
    expect(detectTheme('unbekannt')).toBe('system');
    expect(detectTheme(null)).toBe('system');
  });

  it('löst System, Hell und Dunkel auf', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('setzt data-theme und color-scheme auf dem Wurzelelement', () => {
    applyTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');

    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });
});
