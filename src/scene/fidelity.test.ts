import { expect, test } from 'bun:test';
import { createJudge } from './fidelity';

const run = (gap: (share: number) => number, frames = 1000) => { const judge = createJudge(); let share = 1; for (let i = 0; i < frames; i++) share = judge(gap(share)); return share; };

test('a quick device keeps every pixel', () => {
  expect(run(() => 1 / 60)).toBe(1);
  expect(run(() => 1 / 120)).toBe(1);
});
test('a slow graphics card gets fewer pixels, but never too few', () => {
  expect(run(share => .036 * share)).toBeLessThan(.7);
  expect(run(share => .01 + .2 * share)).toBeGreaterThan(.29);
});
test('a browser that saves energy at 30 frames a second does not cost sharpness', () => expect(run(() => 1 / 30)).toBeCloseTo(1));
test('one long pause changes nothing', () => {
  const judge = createJudge();
  for (let i = 0; i < 200; i++) expect(judge(i % 50 ? 1 / 60 : 2)).toBe(1);
});
