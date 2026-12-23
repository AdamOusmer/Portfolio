import { expect, test } from 'bun:test';
import { createProgress, type Part } from './progress';

const all: Part[] = ['scene', 'letters', 'flow', 'light', 'painting', 'hung'];

function run(progress: ReturnType<typeof createProgress>, seconds: number) {
  const values = [];
  for (let i = 0; i < seconds * 60; i++) values.push(progress.advance(1 / 60));
  return values;
}

test('a page that loads at once still takes the least time', () => {
  const progress = createProgress(2.6, 5);
  progress.waive();
  all.forEach(part => progress.arrive(part));
  expect(run(progress, 2.4).at(-1)).toBeLessThan(1);
  expect(run(progress, .3).at(-1)).toBe(1);
});

test('it waits for what is missing and never counts back', () => {
  const progress = createProgress(2.6, 5);
  progress.arrive('scene');
  progress.arrive('letters');
  const waiting = run(progress, 10);
  expect(waiting.at(-1)).toBeCloseTo(.04);
  all.forEach(part => progress.arrive(part));
  const rest = run(progress, 3);
  expect(rest.at(-1)).toBe(1);
  expect(Math.max(...rest.map((value, i) => value - (rest[i - 1] ?? value)))).toBeLessThan(.02);
  expect([...waiting, ...rest].every((value, i, list) => i === 0 || value >= list[i - 1])).toBe(true);
});

test('a visitor in a hurry gets there sooner', () => {
  const progress = createProgress(2.6, 5);
  all.forEach(part => progress.arrive(part));
  progress.hurry();
  expect(run(progress, .6).at(-1)).toBe(1);
});

test('the last part follows the files of the other pages', async () => {
  const progress = createProgress(2.6, 5);
  all.forEach(part => progress.arrive(part));
  expect(run(progress, 3).at(-1)).toBeCloseTo(.62);
  progress.count(Promise.reject(new Error('offline')));
  progress.count(new Promise(() => {}));
  await Bun.sleep(0);
  expect(run(progress, 1).at(-1)).toBeCloseTo(.81);
});

test('it does not wait for the other pages forever, but always for its own', () => {
  const progress = createProgress(2.6, 5);
  all.filter(part => part !== 'hung').forEach(part => progress.arrive(part));
  progress.count(new Promise(() => {}));
  expect(run(progress, 9).at(-1)).toBeCloseTo(.62);
  progress.arrive('hung');
  expect(run(progress, 2).at(-1)).toBe(1);
});
