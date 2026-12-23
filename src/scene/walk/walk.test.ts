import { expect, test } from 'bun:test';
import { shapes, type Shape } from '../paper/shapes';
import { createMountain } from './mountain';
import { cameraOf, focal, seen, stanceAt } from './stance';

const rooms = [{ wide: 1512, tall: 950 }, { wide: 2560, tall: 1300 }, { wide: 834, tall: 1194 }, { wide: 390, tall: 844 }];
const mountains = [3, 6, 9].map(createMountain);
const each = (mountain: (typeof mountains)[number], look: (stop: number) => void) => mountain.stops.forEach((_, stop) => look(stop));

test('the way always climbs, and always turns the same way', () => {
  for (const { route } of mountains) for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]];
    expect(b[1]).toBeGreaterThan(a[1]);
    expect(a[2] * b[0] - a[0] * b[2]).toBeGreaterThan(0);
  }
});

test('every stop is on the ground, half a turn after the one before', () => {
  for (const mountain of mountains) each(mountain, stop => {
    const [x, y, z] = mountain.placeOf(stop);
    expect(Math.sign(x)).toBe(stop % 2 ? 1 : -1);
    expect(Math.abs(mountain.ground(x, z) - y)).toBeLessThan(.12);
    if (stop) expect(mountain.turnOf(stop) - mountain.turnOf(stop - 1)).toBeCloseTo(Math.PI, -.3);
  });
});

test('the mountain has no holes or loose numbers', () => {
  const { vertices, indices } = mountains[1].growMesh();
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(indices.every(index => index < vertices.length / 6)).toBe(true);
});

test('each stop stands in view, with room for words on its right', () => {
  for (const mountain of mountains) for (const room of rooms) each(mountain, stop => {
    const { across, up, away } = seen(mountain.placeOf(stop), cameraOf(stanceAt(stop + 1, room, mountain), room));
    expect(up).toBeGreaterThan(.3);
    expect(up).toBeLessThan(.8);
    const reach = .62 * focal * room.tall / away / room.wide;
    expect(across - reach).toBeGreaterThan(0);
    expect(across + reach).toBeLessThan(room.wide < room.tall ? 1 : .62);
  });
});

test('nothing stands between the visitor and a stop', () => {
  for (const mountain of mountains) each(mountain, stop => {
    const [x, y, z] = mountain.placeOf(stop), { eye } = cameraOf(stanceAt(stop + 1, rooms[0], mountain), rooms[0]);
    for (let part = .1; part < .97; part += .02) {
      const at = [0, 1, 2].map(axis => eye[axis] + ([x, y + .5, z][axis] - eye[axis]) * part);
      expect(at[1]).toBeGreaterThan(mountain.ground(at[0], at[2]));
    }
  });
});

test('no paper is cut off by the rock, whichever way it faces', () => {
  for (const mountain of mountains) for (const shape of Object.keys(shapes) as Shape[]) {
    const { plain, gilt = [] } = shapes[shape](), corners = [...plain, ...gilt].flat();
    each(mountain, stop => {
      const [x, y, z] = mountain.placeOf(stop), { yaw } = stanceAt(stop + 1, rooms[0], mountain);
      const sunk = [-.5, -.25, 0].map(turn => corners.filter(([a, b, c]) => {
        const [s, k] = [Math.sin(yaw + turn) * mountain.paper, Math.cos(yaw + turn) * mountain.paper];
        return mountain.ground(x + a * k + c * s, z + c * k - a * s) > y + b * mountain.paper + .08;
      }).length / corners.length);
      expect(Math.max(...sunk)).toBeLessThan(.06);
    });
  }
});

test('the whole mountain fits, before the climb and after it', () => {
  for (const mountain of mountains) for (const room of rooms) for (const chapter of [0, mountain.count + 1]) {
    const camera = cameraOf(stanceAt(chapter, room, mountain), room);
    expect(seen([0, 10.8, 0], camera).up).toBeLessThan(1);
    each(mountain, stop => {
      const { across } = seen(mountain.placeOf(stop), camera);
      expect(across).toBeGreaterThan(0);
      expect(across).toBeLessThan(1);
    });
  }
});

test('the view stays where it is when the canvas goes on behind the browser bar', () => {
  const phone = { wide: 402, tall: 714 }, below = 100, longer = { wide: 402, tall: 714 + below, below };
  for (const mountain of mountains) for (let chapter = 0; chapter <= mountain.count + 1; chapter++) {
    const spot = mountain.placeOf(Math.max(0, Math.min(mountain.count - 1, chapter - 1)));
    const [short, long] = [phone, longer].map(room => seen(spot, cameraOf(stanceAt(chapter, room, mountain), room)));
    expect(long.across).toBeCloseTo(short.across);
    expect((1 - long.up) * longer.tall).toBeCloseTo((1 - short.up) * phone.tall);
  }
});
