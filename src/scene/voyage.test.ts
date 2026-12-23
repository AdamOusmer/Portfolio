import { expect, test } from 'bun:test';
import { createVoyage } from './voyage';

const berth = { x: .565, depth: .075, length: .3 };

function moored() {
  const voyage = createVoyage(berth);
  voyage.moor(1);
  return voyage;
}

test('the boat stays hidden and cannot be sent until it is moored', () => {
  const voyage = createVoyage(berth);
  voyage.send(1, .3);
  expect(voyage.at(1).opacity).toBe(0);
  expect(voyage.sailing(1)).toBe(false);
  voyage.moor(2);
  expect(voyage.at(2)).toMatchObject({ x: berth.x, opacity: 1, roll: 0 });
});

test('a boat that was never sent stays at its berth', () => {
  const boat = moored().at(3);
  expect(boat.x).toBe(berth.x);
  expect(boat.length).toBe(berth.length);
  expect(boat.opacity).toBe(1);
});

test('a sent boat shrinks away and the next one comes back without a jump', () => {
  const voyage = moored();
  voyage.send(10, .3);
  expect(voyage.at(10).x).toBeCloseTo(berth.x);
  expect(voyage.at(18.9).length).toBeLessThan(berth.length * .1);
  expect(voyage.at(18.99).opacity).toBeLessThan(.05);
  expect(voyage.at(19.2).x).toBeLessThan(.3);
  expect(voyage.at(35.39).x).toBeCloseTo(berth.x, 3);
  expect(voyage.at(60).x).toBe(berth.x);
});

test('sending again during a trip changes nothing', () => {
  const voyage = moored();
  voyage.send(10, .3);
  const before = voyage.at(13);
  voyage.send(12, .1);
  expect(voyage.at(13)).toEqual(before);
});
