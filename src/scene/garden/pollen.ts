import { linkAside } from '../program';
import type { Lips, Point, Stance } from './petals';
import fragment from './pollen.frag?raw';
import vertex from './pollen.vert?raw';
import view from './view.glsl?raw';

const { sin, cos, exp, min, random, floor, PI } = Math;
const capacity = 40;
/** place, then strength and size */
const grainSize = 5;
const between = (low: number, high: number) => low + (high - low) * random();

interface Grain { at: Point; speed: Point; age: number; life: number; fall: number; seed: number; size: number }

/** Faint specks that fall from the petals now and then. */
export function createPollen(lips: Lips) {
  const data = new Float32Array(capacity * grainSize);
  let grains: Grain[] = [];
  let owed = 0;
  return {
    data,
    step(seconds: number, stance: Stance) {
      owed += seconds * 2.6;
      for (; owed >= 1; owed--) if (grains.length < capacity) grains.push({
        at: lips.place(floor(random() * lips.count), stance), speed: [0, 0, 0],
        age: 0, life: between(9, 14), fall: between(26, 44), seed: between(0, 2 * PI), size: between(3, 6),
      });
      grains = grains.filter(grain => (grain.age += seconds) < grain.life);
      const drag = 1 - exp(-1.2 * seconds);
      grains.forEach(({ at, speed, age, life, fall, seed, size }, index) => {
        const air = [9 * sin(.7 * age + seed), fall * min(1, age / 2.5), 8 * cos(.6 * age + seed)];
        for (let i = 0; i < 3; i++) {
          speed[i] += (air[i] - speed[i]) * drag;
          at[i] += speed[i] * seconds;
        }
        data.set([...at, min(1, age / 1.5) * min(1, (life - age) / 3), size], index * grainSize);
      });
      return grains.length;
    },
  };
}

export async function createGrains(gl: WebGL2RenderingContext, depth: number) {
  const { program, uniform } = await linkAside(gl, `#version 300 es\nprecision highp float;\n${view}\n${vertex}`, `#version 300 es\nprecision highp float;\n#pragma palette\n${fragment}`);
  const array = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, capacity * grainSize * 4, gl.DYNAMIC_DRAW);
  [3, 2].forEach((size, place) => {
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, grainSize * 4, place * 12);
  });
  gl.bindVertexArray(null);
  /** `box` is where the flowers' picture lies on the screen, in clip space; `unit` the pixels in one of their units. */
  return (data: Float32Array, count: number, box: number[], shore: number, unit: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * grainSize);
    gl.useProgram(program);
    gl.uniform4fv(uniform('box'), box);
    gl.uniform1f(uniform('shore'), shore);
    gl.uniform1f(uniform('unit'), unit);
    gl.uniform1i(uniform('depths'), depth);
    gl.bindVertexArray(array);
    gl.drawArrays(gl.POINTS, 0, count);
  };
}
