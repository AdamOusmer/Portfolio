import { expect, test } from 'bun:test';
import { once } from './once';

test('works each key out a single time', () => {
  const asked: number[] = [];
  const double = once((value: number) => { asked.push(value); return value * 2; });
  expect([double(2), double(2), double(0), double(0)]).toEqual([4, 4, 0, 0]);
  expect(asked).toEqual([2, 0]);
});
