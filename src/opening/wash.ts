import { link } from '../scene/program';
import type { Box } from './opening';
import fragment from './wash.frag?raw';

const vertex = '#version 300 es\nin vec2 position; void main() { gl_Position = vec4(position, 0., 1.); }';

export interface Sheet {
  width: number;
  height: number;
  horizonLine: number;
  clouds: Box;
  sun: [number, number];
  /** When the boat comes in and leaves, and how far from the middle of the picture. */
  ferry: [number, number, number];
}

/** Wet paper: knows for every place when each layer of watercolour gets there. */
export function createWash(gl: WebGL2RenderingContext, unit: number, turns: number) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const { program, uniform } = link(gl, vertex, fragment);
  const buffer = gl.createFramebuffer();
  const texture = gl.createTexture();

  return ({ width, height, horizonLine, clouds, sun, ferry }: Sheet) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.uniform2f(uniform('size'), width, height);
    gl.uniform1f(uniform('horizonLine'), horizonLine);
    gl.uniform4fv(uniform('clouds'), clouds);
    gl.uniform2fv(uniform('sun'), sun);
    gl.uniform3fv(uniform('ferry'), ferry);
    gl.uniform1i(uniform('turns'), turns);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
}
