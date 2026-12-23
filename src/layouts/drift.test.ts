import { expect, test } from 'bun:test';
import { crossing, lane } from './drift';

test('scrolling carries the boat from one side to the other', () => {
  expect(crossing(0, 4000, 390)).toBe(46);
  expect(crossing(2000, 4000, 390)).toBe(195);
  expect(crossing(4100, 4000, 390)).toBe(344);
  expect(crossing(0, 0, 390)).toBe(46);
});

test('the boat sails on top of text at the bottom of the screen and comes back down after it', () => {
  expect(lane(800, 0, [])).toBe(784);
  expect(lane(800, 34, [])).toBe(750);
  expect(lane(800, 0, [{ top: 738, bottom: 782 }])).toBe(738);
  expect(lane(800, 0, [{ top: 690, bottom: 734 }])).toBe(784);
  expect(lane(800, 0, [{ top: 820, bottom: 900 }])).toBe(784);
});
