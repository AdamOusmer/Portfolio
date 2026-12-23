import fragment from './ripple.frag?raw';
import { link } from './program';
import { follow, type Spring } from './motion';

interface Spot { x: number; y: number }
const loose = 16;

const columns = 384;
const rows = 160;
const stepSeconds = 1 / 120;

const vertex = `
  attribute vec2 position;
  varying vec2 at;
  void main() { at = position*.5+.5; gl_Position = vec4(position, 0., 1.); }
`;

/** Simulates the water surface. Coordinates run from the horizon (y 0) to the bottom edge (y 1). */
export type Ripples = ReturnType<typeof createRipples>;
export function createRipples(gl: WebGL2RenderingContext, unit = 1) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const { program, uniform } = link(gl, vertex, fragment);

  const surface = gl.createVertexArray();
  const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
  gl.bindVertexArray(surface);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, held);

  gl.activeTexture(gl.TEXTURE0 + unit);
  const targets = [0, 1].map(() => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, columns, rows, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer };
  });
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE0);
  if (!complete) return null;

  const x: Spring = { value: 0, velocity: 0 };
  const y: Spring = { value: 0, velocity: 0 };
  let target: Spot | null = null;
  let grip = loose;
  let pending = 0;
  let quietFor = 0;
  const splash = { x: 0, y: 0, force: 0 };

  function place(position: Spot) {
    Object.assign(x, { value: position.x, velocity: 0 });
    Object.assign(y, { value: position.y, velocity: 0 });
  }

  return {
    /** Stirs the water at `position`. A higher `rate` keeps the stroke closer to it. */
    point(position: Spot | null, rate = loose) {
      if (position && !target) place(position);
      target = position;
      grip = rate;
      if (position) quietFor = 0;
    },
    /** Sends out one ring from `position`. */
    drop(position: Spot, force = .03) {
      Object.assign(splash, position, { force });
      quietFor = 0;
    },
    advance(seconds: number, aspect: number) {
      quietFor += seconds;
      if (quietFor < 8) {
        gl.useProgram(program);
        gl.bindVertexArray(surface);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.viewport(0, 0, columns, rows);
        gl.uniform1i(uniform('surface'), unit);
        gl.uniform2f(uniform('cell'), 1 / columns, 1 / rows);
        gl.uniform2f(uniform('span'), aspect, 1);
        pending = Math.min(pending + seconds, stepSeconds * 6);
        while (pending >= stepSeconds) {
          pending -= stepSeconds;
          const from = [x.value, y.value];
          if (target) {
            follow(x, target.x, grip, stepSeconds);
            follow(y, target.y, grip, stepSeconds);
          }
          const pace = target ? Math.hypot(x.velocity * aspect, y.velocity) : 0;
          gl.uniform4f(uniform('stroke'), from[0], from[1], x.value, y.value);
          gl.uniform1f(uniform('force'), .022 * (1 - Math.exp(-pace * .7)));
          gl.uniform3f(uniform('splash'), splash.x, splash.y, splash.force);
          splash.force *= .85;
          gl.bindFramebuffer(gl.FRAMEBUFFER, targets[1].buffer);
          gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          targets.reverse();
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindVertexArray(null);
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
