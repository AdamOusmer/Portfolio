import { expect, test } from 'bun:test';

globalThis.document ??= { documentElement: { classList: { contains: () => false, remove() {} } } } as unknown as Document;
globalThis.DOMRect ??= class { constructor(public x: number, public y: number, public width: number, public height: number) {} get left() { return this.x; } get top() { return this.y; } } as unknown as typeof DOMRect;
const { measuredFrom } = await import('./opening');

test('a scene keeps its place when it is measured from a layer that has scrolled', () => {
  const view = { picture: null!, box: new DOMRect(0, -100, 400, 800), horizon: 400, sun: [.25, .1] as [number, number], clouds: [-.5, 0, 2, 1] as [number, number, number, number] };
  const { box, horizon, sun, clouds } = measuredFrom(-100, view);
  expect([box.top, horizon]).toEqual([0, 500]);
  expect(sun[0] * horizon).toBeCloseTo(view.sun[0] * view.horizon);
  expect(clouds[2] * horizon).toBeCloseTo(view.clouds[2] * view.horizon);
  expect(measuredFrom(0, view)).toBe(view);
});
