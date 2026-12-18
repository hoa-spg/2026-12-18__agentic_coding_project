import { beforeEach, describe, expect, it } from 'vitest';
import { loadFavorites, saveFavorites } from './favorites';

beforeEach(() => {
  localStorage.clear();
});

describe('Favoriten', () => {
  it('speichert beliebig viele Favoriten ohne Limit', () => {
    const favorites = Array.from({ length: 30 }, (_, index) => `diva-${index}`);
    saveFavorites(favorites);
    expect(loadFavorites()).toEqual(favorites);
  });

  it('fällt bei kaputten Daten auf eine leere Liste zurück', () => {
    localStorage.setItem('ubahn-wien:favorites', '{kaputt');
    expect(loadFavorites()).toEqual([]);
  });
});
