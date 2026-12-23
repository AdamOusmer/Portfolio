import { expect, test } from 'bun:test';
import { dates } from './dates';

test('a single month, in English and French', () => {
  expect(dates({ from: '2027-01' })).toBe('January 2027');
  expect(dates({ from: '2027-01' }, 'fr')).toBe('Janvier 2027');
});

test('a span within the same year shortens the first month', () => {
  expect(dates({ from: '2026-09', until: '2026-12' })).toBe('September to December 2026');
  expect(dates({ from: '2026-09', until: '2026-12' }, 'fr')).toBe('Septembre à décembre 2026');
});

test('a span across years spells out both months', () => {
  expect(dates({ from: '2022-09', until: '2025-12' })).toBe('September 2022 to December 2025');
  expect(dates({ from: '2022-09', until: '2025-12' }, 'fr')).toBe('Septembre 2022 à décembre 2025');
});

test('an open span reads as ongoing since its start', () => {
  expect(dates({ from: '2025-10', until: 'now' })).toBe('Since October 2025');
  expect(dates({ from: '2025-10', until: 'now' }, 'fr')).toBe('Depuis octobre 2025');
});
