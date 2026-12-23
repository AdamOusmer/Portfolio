import { expect, test } from 'bun:test';
import { lifted, pick, placeIn } from './story';

test('a chapter holds until the visitor is clearly in the next one, both ways', () => {
  let current = 2;
  for (const [place, expected] of [[2.5, 2], [2.55, 2], [2.6, 3], [2.5, 3], [2.45, 3], [2.4, 2]]) {
    current = pick(place, current);
    expect(current).toBe(expected);
  }
});

test('a jump goes straight to its chapter', () => {
  expect(pick(8.9, 0)).toBe(9);
});

test('the name stands still at the top and sinks steadily as the visitor scrolls', () => {
  expect(lifted(0)).toBe(1);
  expect(lifted(.05)).toBe(1);
  const heights = Array.from({ length: 20 }, (_, i) => lifted(i / 34));
  heights.slice(1).forEach((height, i) => expect(height).toBeLessThanOrEqual(heights[i]));
  expect(lifted(.56)).toBeCloseTo(.5, 6);
});

test('a long chapter holds its place for as long as it lasts', () => {
  const places: [number, number][] = [[0, 0], [400, 1400], [2000, 2200]];
  expect([-50, 0, 200, 400, 900, 1400, 1700, 2000, 9000].map(at => placeIn(places, at))).toEqual([0, 0, .5, 1, 1, 1, 1.5, 2, 2]);
});
