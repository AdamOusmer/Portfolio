import { plants } from './flowers';

/** For each plant, the direction its long tip points to around its axis, and its delay. */
export const leads = plants.flatMap(({ axis, spathes, delay }) => {
  const [x, y, z] = axis, flat = Math.hypot(-y * x, 1 - y * y, -y * z);
  const front = [-y * x / flat, (1 - y * y) / flat, -y * z / flat];
  const side = [front[1] * z - front[2] * y, front[2] * x - front[0] * z, front[0] * y - front[1] * x];
  const turn = spathes[0].tip * Math.PI / 180;
  return [...side.map((s, i) => Math.cos(turn) * s + Math.sin(turn) * front[i]), delay];
});
