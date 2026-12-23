import { expect, test } from 'bun:test';
import { createGleams, glow, most, type Spot } from './gleams';

const edges: Spot[] = Array.from({ length: 400 }, (_, i) => ({ x: i % 20 / 20, y: Math.floor(i / 20) / 50 }));
const everywhere = () => () => true;
function seeded(seed = 7) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

test('light reaches every part of the clouds, a few places at a time', () => {
  const gleams = createGleams(edges, seeded());
  const seen = new Set<string>();
  for (let now = 0; now < 900; now += .1) {
    const lit = gleams.advance(now, everywhere);
    expect(lit.length).toBeLessThanOrEqual(most);
    for (const { from } of lit) seen.add(`${Math.floor(from.x * 4)} ${Math.floor(from.y * 10)}`);
  }
  expect(seen.size).toBe(16);
});

test('light stays in view', () => {
  const gleams = createGleams(edges, seeded());
  const shown = ({ x }: Spot) => x > .5;
  for (let now = 0; now < 240; now += .1) for (const { from, to } of gleams.advance(now, () => shown)) expect(shown(from) && shown(to)).toBe(true);
  expect(createGleams(edges, seeded()).advance(0, () => () => false)).toEqual([]);
});

test('each light fades in and out', () => {
  const [gleam] = createGleams(edges, seeded()).advance(0, everywhere);
  expect(glow(gleam, 0)[3]).toBeCloseTo(0);
  expect(glow(gleam, gleam.life / 2)[3]).toBeCloseTo(gleam.peak);
  expect(glow(gleam, gleam.life)[3]).toBeCloseTo(0);
});
