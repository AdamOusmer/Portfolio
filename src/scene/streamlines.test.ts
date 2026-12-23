import { expect, test } from 'bun:test';
import { points, streamlines, texels } from './streamlines';

const size = 200;

function whirl(owl: (x: number, y: number) => boolean) {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (column + .5) / size - .5;
      const y = .5 - (row + .5) / size;
      const r = Math.hypot(x, y);
      const cloud = r < .3 ? 1 : 0;
      pixels.set([127.5 - y / r * 127.5 * cloud, 127.5 + x / r * 127.5 * cloud, owl(x, y) ? 255 : 0, 255], (row * size + column) * 4);
    }
  }
  return { width: size, height: size, pixels };
}

test('strips circle the cloud and stay on it', () => {
  const { count, data } = streamlines(whirl(() => false));
  expect(count).toBeGreaterThan(100);
  expect(data.length).toBe(count * texels * 4);
  for (let strip = 0; strip < count; strip++) {
    let turned = 0;
    for (let i = 0; i < points; i++) {
      const at = (strip * texels + 1 + i) * 4;
      const [x, y] = [data[at] - .5, data[at + 1] - .5];
      expect(Math.hypot(x, y)).toBeLessThan(.33);
      if (i) turned += (data[at - 4] - .5) * y - (data[at - 3] - .5) * x;
    }
    expect(turned).toBeGreaterThan(0);
  }
});

test('a painting without cloud has no strips', () => {
  expect(streamlines(whirl(() => true)).count).toBe(0);
});

test('sky strokes climb and keep clear of the cloud', () => {
  const calm = streamlines(whirl(() => false)).count;
  const { count, data } = streamlines(whirl(() => false), { sky: true });
  expect(count).toBeGreaterThan(calm + 100);
  let climbing = 0;
  for (let strip = 0; strip < count; strip++) {
    const first = (strip * texels + 1) * 4;
    if (data[first + 2] !== 1) continue;
    climbing++;
    for (let i = 1; i < points; i++) {
      const at = first + i * 4;
      expect(data[at + 1]).toBeGreaterThan(data[at - 3]);
      expect(Math.hypot(data[at] - .5, data[at + 1] - .5)).toBeGreaterThan(.27);
    }
  }
  expect(climbing).toBe(count - calm);
});
