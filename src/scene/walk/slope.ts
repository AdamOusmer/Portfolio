import breeze from '../breeze.glsl?raw';
import { linkAside } from '../program';
import dabFragment from './dab.frag?raw';
import dabVertex from './dab.vert?raw';
import groundFragment from './ground.frag?raw';
import groundVertex from './ground.vert?raw';
import { dabSize, sectorCount, type Mountain } from './mountain';
import slope from './slope.glsl?raw';
import type { Camera } from './stance';
import view from './view.glsl?raw';

export const header = '#version 300 es\nprecision highp float;\nprecision highp int;\n#pragma palette\n';
export type Program = Awaited<ReturnType<typeof linkAside>>;

export function attributes(gl: WebGL2RenderingContext, data: Float32Array, sizes: number[], each = 0) {
  const array = gl.createVertexArray(), stride = sizes.reduce((sum, size) => sum + size) * 4;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let offset = 0;
  sizes.forEach((size, place) => {
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(place, each);
    offset += size * 4;
  });
  return array;
}

export function aim(gl: WebGL2RenderingContext, { program, uniform }: Program, { eye, yaw, lens }: Camera) {
  gl.useProgram(program);
  gl.uniform3fv(uniform('eye'), eye);
  gl.uniform1f(uniform('yaw'), yaw);
  gl.uniform4fv(uniform('lens'), lens);
}

/** The low sun stays on the visitor's right, as it is in the painted sky. */
function shine(gl: WebGL2RenderingContext, { uniform }: Program, { yaw }: Camera) {
  const [across, up, near] = [.822, .361, .441], [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  gl.uniform3f(uniform('light'), across * c + near * s, up, near * c - across * s);
}

/** How far round, either way, a sector of strokes can still be facing out; past this they are always hidden, so a turn need not draw them. */
const facing = 2.35;
const turn = 2 * Math.PI;
const wrap = (angle: number) => angle - turn * Math.round(angle / turn);
const sectorOfAngle = (angle: number) => (wrap(angle) / turn + .5) * sectorCount;

/** The mountain: a body, and the brush strokes fixed to it. `units` hold its picture and how far each spot of it is. */
export async function createSlope(gl: WebGL2RenderingContext, units: { picture: number; depth: number }, { grow }: Mountain, detail = 1) {
  const [ground, dabs] = await Promise.all([
    linkAside(gl, header + view + groundVertex, header + slope + groundFragment),
    linkAside(gl, header + view + slope + dabVertex, header + breeze + slope + dabFragment),
  ]);
  const { mesh, strokes } = await grow(detail);
  const skin = attributes(gl, mesh.vertices, [3, 3]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  const strokeStride = dabSize * 4;
  const strokeBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, strokeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, strokes.data, gl.STATIC_DRAW);
  const brushwork = gl.createVertexArray();
  gl.bindVertexArray(brushwork);
  gl.bindBuffer(gl.ARRAY_BUFFER, strokeBuffer);
  [3, 3, 3, 3, 3].forEach((size, place) => { gl.enableVertexAttribArray(place); gl.vertexAttribDivisor(place, 1); });
  gl.bindVertexArray(null);
  /** Draws the strokes of one stretch of sectors, by their index. */
  function drawRun(a: number, b: number) {
    const [start, end] = [strokes.sectors[a], strokes.sectors[b + 1]];
    if (end <= start) return;
    gl.bindVertexArray(brushwork);
    gl.bindBuffer(gl.ARRAY_BUFFER, strokeBuffer);
    let offset = start * strokeStride;
    [3, 3, 3, 3, 3].forEach((size, place) => { gl.vertexAttribPointer(place, size, gl.FLOAT, false, strokeStride, offset); offset += size * 4; });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, end - start);
  }
  /** Draws only the sectors of strokes that could be facing the camera at all; the mountain's far side is skipped for the whole frame. */
  function drawFacing(yaw: number) {
    const centre = sectorOfAngle(yaw), span = facing / (turn / sectorCount);
    const [lo, hi] = [Math.floor(centre - span), Math.ceil(centre + span)];
    if (hi - lo >= sectorCount) return drawRun(0, sectorCount - 1);
    const sector = (index: number) => ((index % sectorCount) + sectorCount) % sectorCount;
    const [a, b] = [sector(lo), sector(hi - 1)];
    if (a <= b) drawRun(a, b); else { drawRun(a, sectorCount - 1); drawRun(0, b); }
  }

  const [picture, depth] = [units.picture, units.depth].map(unit => {
    const texture = gl.createTexture(), filter = unit === units.depth ? gl.NEAREST : gl.LINEAR;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, filter);
    return texture;
  });
  const [solid, loose] = [gl.createFramebuffer(), gl.createFramebuffer()];
  let [width, height] = [0, 0];

  function body(camera: Camera, walked: number, mirror: number) {
    aim(gl, ground, camera);
    shine(gl, ground, camera);
    gl.uniform1f(ground.uniform('mirror'), mirror);
    gl.uniform1f(ground.uniform('walked'), walked);
    gl.bindVertexArray(skin);
    gl.enable(gl.DEPTH_TEST);
    gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_INT, 0);
  }

  return {
    picture,
    body,
    fit(wide: number, tall: number) {
      [width, height] = [wide, tall];
      gl.activeTexture(gl.TEXTURE0 + units.picture);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE0 + units.depth);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, width, height, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      for (const buffer of [solid, loose]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, solid);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    /** `walked` is the part of the way that is painted rose. `part` is how much of the picture to use, across and up: less is quicker. */
    paint(camera: Camera, walked: number, part = 1) {
      const [wide, tall] = [Math.round(width * part), Math.round(height * part)];
      gl.bindFramebuffer(gl.FRAMEBUFFER, solid);
      gl.viewport(0, 0, wide, tall);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      body(camera, walked, 1);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, loose);
      aim(gl, dabs, camera);
      shine(gl, dabs, camera);
      gl.uniform1i(dabs.uniform('depths'), units.depth);
      gl.uniform2f(dabs.uniform('size'), wide, tall);
      gl.uniform1f(dabs.uniform('part'), part);
      gl.uniform1f(dabs.uniform('walked'), walked);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawFacing(camera.yaw);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}
