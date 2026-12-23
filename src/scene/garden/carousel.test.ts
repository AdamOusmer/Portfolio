import { expect, test } from 'bun:test';
import { away, facing, forward, orbit, presence, turnTo } from './carousel';

const rooms = { laptop: { wide: 1440, tall: 900, air: 740 }, ultrawide: { wide: 2560, tall: 1080, air: 900 }, phone: { wide: 390, tall: 844, air: 560 } };
const all = (count: number) => Array.from({ length: count }, (_, index) => index);

test('turns to a project by the short way, without an end', () => {
  expect(turnTo(0, 3, 4)).toBe(4);
  expect(turnTo(3, 0, 4)).toBe(-1);
  expect(turnTo(0, 47, 12)).toBe(48);
  for (const count of [1, 2, 4, 12]) for (const index of all(count)) expect(facing(turnTo(index, 37.2, count), count)).toBe(index);
});

test('on wide screens at most five projects are out, and none is more than a third hidden', () => {
  for (const room of [rooms.laptop, rooms.ultrawide]) for (const count of [3, 4, 5, 9, 30]) {
    const out = all(count).map(index => away(index, 7, count)).filter(gap => presence(gap, count) > 0);
    expect(out.length).toBe(Math.min(count, 5));
    const spans = out.map(gap => orbit(gap, count, room)).map(({ x, width }) => [x - width / 2, x + width / 2]).sort((a, b) => a[0] - b[0]);
    expect(spans[0][0]).toBeGreaterThan(-room.wide / 2);
    expect(spans.at(-1)![1]).toBeLessThan(room.wide / 2);
    spans.slice(1).forEach(([left], i) => expect(spans[i][1] - left).toBeLessThan(Math.min(spans[i][1] - spans[i][0], spans[i + 1][1] - left) / 2.9));
  }
});

test('projects change places only while they are under water', () => {
  for (const count of [6, 7, 12]) for (let at = 0; at < count; at += .01) for (const index of all(count)) {
    if (Math.abs(away(index, at + .01, count) - away(index, at, count)) > .5) expect(presence(away(index, at, count), count)).toBeLessThan(.02);
  }
});

test('a chosen project fits on the screen', () => {
  for (const room of Object.values(rooms)) {
    const { x, width } = forward(room);
    expect(Math.abs(x) + width / 2).toBeLessThan(room.wide / 2);
    expect(width / 1.6).toBeLessThan(room.air - 60);
  }
});
