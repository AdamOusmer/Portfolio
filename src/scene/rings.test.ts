import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createRings, most } from './rings';
import { waterline } from './voyage';

const wash = readFileSync(new URL('./wash.glsl', import.meta.url), 'utf8');
const hull = { x: .5, y: .3 };
const length = .3;

/** Drops one ring and notes when the hull first feels it, and when it strikes. */
function sail(spot: { x: number; y: number }) {
  const rings = createRings();
  rings.drop(spot);
  const seen = { felt: Infinity, struck: Infinity, side: 0, times: 0 };
  for (let frame = 1; frame < 60 * 8; frame++) {
    rings.advance(1 / 60);
    const { side, lift, struck } = rings.reach(hull, length);
    if (lift > .02) seen.felt = Math.min(seen.felt, frame / 60);
    if (struck) { seen.struck = Math.min(seen.struck, frame / 60); seen.times++; }
    seen.side += side;
  }
  return seen;
}

test('the boat feels nothing before the ring reaches its side', () => {
  const { felt, struck, side, times } = sail({ x: .8, y: .3 });
  expect(struck).toBeCloseTo((.3 * 16 / 9 - length * .32) / .3, 1);
  expect(struck - felt).toBeLessThan(.4);
  expect(felt).toBeGreaterThan(.8);
  expect(side).toBeLessThan(0);
  expect(times).toBe(1);
});

test('a drop at the boat is felt at once, and a farther one later', () => {
  expect(sail({ x: .52, y: .3 }).struck).toBeLessThan(.05);
  expect(sail({ x: .7, y: .3 }).struck).toBeLessThan(sail({ x: .8, y: .3 }).struck);
});

test('rings die out, and only the newest are kept', () => {
  const rings = createRings();
  for (let i = 0; i < most + 3; i++) rings.drop({ x: i / 10, y: .5 });
  rings.advance(.01);
  expect(rings.packed[0]).toBeCloseTo(.3);
  for (let i = 0; i < 60 * 12; i++) rings.advance(1 / 60);
  expect([...rings.packed].every(value => value === 0)).toBe(true);
});

test('the shader draws the rings with the same numbers', () => {
  expect(wash).toContain(`waterline = ${String(waterline).slice(1)}`);
  expect(wash).toContain(`rings[${most}]`);
  expect(wash).toContain('waterline*3.2');
  expect(wash).toContain('ring.z*.3, wide = .045+.02*ring.z');
});
