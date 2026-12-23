import breeze from '../breeze.glsl?raw';
import { once } from '../once';
import { linkAside } from '../program';
import blurFragment from './blur.frag?raw';
import dabFragment from './dab.frag?raw';
import dabVertex from './dab.vert?raw';
import glowFragment from './glow.frag?raw';
import light from './flower-light.glsl?raw';
import shape from './flower.glsl?raw';
import { dabSize, plants, vertexSize } from './flowers';
import type { Grown } from './grow';
import { leads } from './leads';
import petalFragment from './petal.frag?raw';
import petalVertex from './petal.vert?raw';
import view from './view.glsl?raw';

const header = '#version 300 es\nprecision highp float;\nprecision highp int;\n#pragma palette\n';
const strip = 8;
const runner = `uniform float time;\n${shape.slice(shape.indexOf('float runner'))}`;
/** Height of the picture that holds only the light on the lips. */
const glowTall = 256;
const whole = '#version 300 es\nout vec2 at;\nvoid main() { at = vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); gl_Position = vec4(at*2.-1.,0.,1.); }';
/** Width over height of the picture the flowers are painted in. */
export const flowerAspect = 500 / 474;

/** Grows the mesh and lays its dabs away from this thread, once a seed, so a lost graphics card does not pay for them again. */
const grow = once((seed: number) => new Promise<Grown>((resolve, reject) => {
  const worker = new Worker(new URL('./grow.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }) => resolve(data));
  worker.addEventListener('error', reject);
  worker.postMessage(seed);
}));

/** Paints the three flowers into a texture. Brush strokes are fixed to the petals and turn with them. */
export async function createFlower(gl: WebGL2RenderingContext, units: { picture: number; depth: number; glow: number; halo: number }) {
  const [[petals, dabs, lips, blur], { mesh, strokes }] = await Promise.all([
    Promise.all([
      linkAside(gl, header + view + shape + petalVertex, header + light + petalFragment),
      linkAside(gl, header + view + shape + light + dabVertex, header + breeze + dabFragment),
      linkAside(gl, header + view + shape + petalVertex, header + runner + glowFragment),
      linkAside(gl, whole, header + blurFragment),
    ]),
    grow(12),
  ]);

  function attributes(data: Float32Array, sizes: number[], stride: number, each: number) {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    sizes.forEach((size, place) => {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset);
      gl.vertexAttribDivisor(place, each);
      offset += size * 4;
    });
    return array;
  }
  const skin = attributes(mesh.vertices, [3, 3, 3, 3, 1], vertexSize, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  const brushwork = attributes(strokes, [3, 3, 3, 3, 1, 2, 3], dabSize, 1);
  gl.bindVertexArray(null);

  const surface = (unit: number, filter: number) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    return texture;
  };
  const picture = surface(units.picture, gl.LINEAR), depth = surface(units.depth, gl.NEAREST);
  const glow = surface(units.glow, gl.LINEAR_MIPMAP_LINEAR);
  const glowWide = Math.round(glowTall * flowerAspect);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, glowWide, glowTall, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const halo = surface(units.halo, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, glowWide, glowTall, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const [solid, loose, shining, spread] = Array.from({ length: 4 }, () => gl.createFramebuffer());
  gl.bindFramebuffer(gl.FRAMEBUFFER, spread);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, halo, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shining);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glow, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let [width, height] = [0, 0];

  const places = plants.flatMap(({ at, size }) => [...at, size]);
  const stands = plants.flatMap(({ stand }) => stand);
  const axes = plants.flatMap(({ axis, supple }) => [...axis, supple]);

  return {
    mesh,
    fit(tall: number) {
      const wanted = [Math.round(tall * flowerAspect), Math.round(tall)];
      if (wanted[0] === width && wanted[1] === height) return;
      [width, height] = wanted;
      gl.activeTexture(gl.TEXTURE0 + units.picture);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE0 + units.depth);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, width, height, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, solid);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, loose);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    /** `yaws` holds the turn of each flower. `ajar` runs from closed, 0, to open, 1. */
    paint(time: number, yaws: number[], ajar: number) {
      gl.viewport(0, 0, width, height);
      for (const { program, uniform } of [petals, dabs, lips]) {
        gl.useProgram(program);
        gl.uniform1f(uniform('time'), time);
        gl.uniform1fv(uniform('yaws'), yaws);
        gl.uniform2fv(uniform('stands'), stands);
        gl.uniform1f(uniform('ajar'), ajar);
        gl.uniform4fv(uniform('places'), places);
        gl.uniform4fv(uniform('axes'), axes);
        gl.uniform4fv(uniform('leads'), leads);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, solid);
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(petals.program);
      gl.bindVertexArray(skin);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0);
      gl.disable(gl.DEPTH_TEST);

      gl.bindFramebuffer(gl.FRAMEBUFFER, loose);
      gl.useProgram(dabs.program);
      gl.uniform1i(dabs.uniform('depths'), units.depth);
      gl.uniform2f(dabs.uniform('size'), width, height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(brushwork);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, strokes.length / dabSize);

      gl.bindFramebuffer(gl.FRAMEBUFFER, shining);
      gl.viewport(0, 0, glowWide, glowTall);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(lips.program);
      gl.uniform1i(lips.uniform('depths'), units.depth);
      gl.uniform2f(lips.uniform('size'), glowWide, glowTall);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(skin);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0);
      gl.activeTexture(gl.TEXTURE0 + units.glow);
      gl.bindTexture(gl.TEXTURE_2D, glow);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, spread);
      gl.useProgram(blur.program);
      gl.uniform1i(blur.uniform('glow'), units.glow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    strokes: strokes.length / dabSize,
  };
}
