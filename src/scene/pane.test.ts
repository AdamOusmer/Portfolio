import { expect, test } from 'bun:test';
import { createPane, outline } from './pane';

const closed = { left: 300, top: 40, right: 388, bottom: 84 };
const full = { left: 48, top: 40, right: 388, bottom: 460 };
const run = (pane: ReturnType<typeof createPane>, seconds: number, fps = 60) => {
  for (let i = 0; i < seconds * fps; i++) pane.advance(1 / fps);
};

test('the glass reaches the full menu and returns to the button', () => {
  const pane = createPane(closed, full);
  pane.turn(true);
  run(pane, 2.5);
  expect(pane.shape().left).toBeCloseTo(full.left, 0);
  expect(pane.shape().bottom).toBeCloseTo(full.bottom, 0);
  expect(pane.still()).toBe(true);
  pane.turn(false);
  run(pane, 2.5);
  expect(pane.shape().left).toBeCloseTo(closed.left, 0);
  expect(pane.shape().bottom).toBeCloseTo(closed.bottom, 0);
});

test('interrupting keeps the glass in one piece', () => {
  const pane = createPane(closed, full);
  for (let i = 0; i < 24; i++) {
    pane.turn(i % 2 === 0);
    run(pane, .07);
    const { left, right, top, bottom, radius } = pane.shape();
    expect(right - left).toBeGreaterThan(60);
    expect(bottom - top).toBeGreaterThan(30);
    expect(radius).toBeLessThanOrEqual((bottom - top) / 2);
    expect(outline(pane.shape()).flat().every(Number.isFinite)).toBe(true);
  }
});
