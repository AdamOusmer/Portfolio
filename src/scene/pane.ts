import { flow, follow, type Spring } from './motion';

export interface Edges { left: number; top: number; right: number; bottom: number }
export interface Shape extends Edges { radius: number; roundness: number; waist: number; belly: number }

const sides = ['left', 'top', 'right', 'bottom'] as const;
const pour = { left: [140, 22], top: [260, 24], right: [260, 24], bottom: [100, 18.6] } as const;
const gather = { left: [145, 23.4], top: [260, 24], right: [260, 24], bottom: [145, 23.4] } as const;
const corners = { closed: 22, open: 34 };
const roundness = { closed: 2, open: 2.7 };
const drag = .055;
/** How quickly the pull on the edges builds up. Lower starts more gently. */
const ease = 28;

/** The pane of glass: four springy edges that stretch from the button to the whole menu. */
export function createPane(closed: Edges, full: Edges) {
  const edges = Object.fromEntries(sides.map(side => [side, { value: closed[side], velocity: 0 }])) as Record<typeof sides[number], Spring>;
  const pull: Spring = { value: 0, velocity: 0 };
  let open = false;

  const opened = () => Math.max(0, Math.min(1, (edges.bottom.value - closed.bottom) / (full.bottom - closed.bottom)));

  const target = (side: typeof sides[number]) => (open ? full : closed)[side];

  return {
    opened,
    turn(opening: boolean) { open = opening; },
    settle() {
      Object.assign(pull, { value: Number(open), velocity: 0 });
      for (const side of sides) Object.assign(edges[side], { value: target(side), velocity: 0 });
    },
    advance(seconds: number) {
      follow(pull, Number(open), ease, seconds);
      for (const side of sides) {
        const [stiffness, damping] = (open ? pour : gather)[side];
        flow(edges[side], closed[side] + (full[side] - closed[side]) * pull.value, stiffness, damping, seconds);
      }
    },
    still: () => sides.every(side => Math.abs(edges[side].velocity) < .4 && Math.abs(edges[side].value - target(side)) < .05),
    shape(): Shape {
      const [left, top, right, bottom] = sides.map(side => edges[side].value);
      const limit = (speed: number, most: number) => most * Math.tanh(speed * drag / most);
      const part = opened();
      const swell = Math.sin(Math.PI * Math.sqrt(part)) * 24;
      const narrow = Math.min(1, (right - left) / 260);
      return {
        left, top, right, bottom,
        radius: Math.min((bottom - top) / 2, (right - left) / 2, corners.closed + (corners.open - corners.closed) * part + swell),
        roundness: roundness.closed + (roundness.open - roundness.closed) * part,
        waist: limit(edges.bottom.velocity * .22, 15 * narrow),
        belly: limit(edges.bottom.velocity * .25, 18 * narrow),
      };
    },
  };
}

const quarter = 10;

/** Points around the glass, bent the same way the shader bends it. */
export function outline({ left, top, right, bottom, radius, roundness, waist, belly }: Shape) {
  const [width, height] = [right - left, bottom - top];
  const middle = left + width / 2;
  const points: [number, number][] = [];
  const centres = [[right - radius, bottom - radius, 0], [left + radius, bottom - radius, 1], [left + radius, top + radius, 2], [right - radius, top + radius, 3]];
  for (const [x, y, turn] of centres) {
    for (let i = 0; i <= quarter; i++) {
      const angle = (turn + i / quarter) * Math.PI / 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const bow = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / roundness) * radius;
      points.push([x + bow(cos), y + bow(sin)]);
    }
  }
  const bottomEdge = Array.from({ length: 9 }, (_, i): [number, number] => [right - radius - (width - 2 * radius) * (i + 1) / 10, bottom]);
  points.splice(quarter + 1, 0, ...bottomEdge);
  const side = (x: number, from: number, to: number) => Array.from({ length: 9 }, (_, i): [number, number] => [x, from + (to - from) * (i + 1) / 10]);
  const leftStart = quarter + 1 + bottomEdge.length + quarter + 1;
  points.splice(leftStart, 0, ...side(left, bottom - radius, top + radius));
  points.push(...side(right, top + radius, bottom - radius));
  return points.map(([x, y]): [number, number] => {
    const across = (x - middle) / (width / 2);
    const down = (y - top) / height;
    return [x - across * waist * Math.sin(Math.PI * down), y + belly * (1 - across * across) * down];
  });
}
