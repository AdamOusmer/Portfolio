import { expect, test } from 'bun:test';
import { cropOf } from './crop';

test('a painting that fits is shown whole', () => {
  expect(cropOf(0, 390, 390)).toEqual([0, 1]);
  expect(cropOf(-40, 300, 390)).toEqual([0, 1]);
});
test('a wider one is cut to the window', () => {
  expect(cropOf(-400, 1200, 400)).toEqual([1 / 3, 1 / 3]);
  expect(cropOf(-200, 1200, 1000)).toEqual([1 / 6, 5 / 6]);
  expect(cropOf(100, 1200, 1000)).toEqual([0, .75]);
});
test('one beside the window is not cut', () => expect(cropOf(2000, 1200, 1000)).toEqual([0, 1]));
