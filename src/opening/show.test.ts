import { expect, test } from 'bun:test';
import { wordsAt } from './show';

test('the words follow the painting', () => {
  expect(wordsAt(0, 0)).toBe('Starting from a blank page.');
  expect(wordsAt(.5, 0)).toBe('Clouds take their time.');
  expect(wordsAt(1, 0)).toBe('Good morning.');
});

test('a page that waits takes a break, but never once it is painted', () => {
  expect(wordsAt(.3, 5)).toBe('Short bagel break.');
  expect(wordsAt(1, 5)).toBe('Good morning.');
});

test('the same words exist in French', () => {
  expect(wordsAt(0, 0, 'fr')).toBe('On part d’une page blanche.');
  expect(wordsAt(1, 0, 'fr')).toBe('Bonjour.');
  expect(wordsAt(.3, 5, 'fr')).toBe('Petite pause bagel.');
});
