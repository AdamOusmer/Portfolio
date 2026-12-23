import fragment from './halo.frag?raw';
import { link } from './program';

const unit = 3;
const vertex = 'attribute vec2 position; void main() { gl_Position = vec4(position, 0., 1.); }';
/** Share of the sky that the light of the name reaches. Matches water.frag. */
const reach = .8;
const nudge = .02;

export interface Name { width: number; height: number; horizon: number; rise: number; sun: number[] }

/** Keeps the light around the name in a texture, because it only changes when the name moves. */
export function createHalo(gl: WebGL2RenderingContext) {
  const { program, uniform } = link(gl, vertex, fragment);
  const buffer = gl.createFramebuffer();
  const texture = gl.createTexture();
  let [width, height, ledge] = [0, 0, 0];
  let held = NaN;

  function fit(wide: number, tall: number) {
    if (wide === width && tall === height) return;
    [width, height] = [wide, tall];
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  }

  return {
    unit,
    get laid() { return [width, height, ledge]; },
    /** The letters or the sun changed. */
    spoil() { held = NaN; },
    /** Sizes are in pixels of the canvas. */
    paint(name: Name) {
      const sunk = (1 - name.rise) * name.height * .34;
      if (Math.abs(sunk - held) < nudge) return;
      held = sunk;
      // Even, so that pixels keep the neighbours they have on the canvas.
      ledge = Math.floor((name.height - name.horizon) / 2) * 2;
      fit(name.width, Math.min(name.height - ledge, Math.ceil(name.horizon * reach) + 4));
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.uniform1i(uniform('title'), 0);
      gl.uniform2f(uniform('size'), name.width, name.height);
      gl.uniform1f(uniform('horizonLine'), name.horizon);
      gl.uniform1f(uniform('rise'), name.rise);
      gl.uniform3fv(uniform('sun'), name.sun);
      gl.uniform1f(uniform('ledge'), ledge);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}
