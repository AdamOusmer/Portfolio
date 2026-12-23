import { onResize } from '../layouts/steady';
import { smooth } from '../scene/motion';
import { link } from '../scene/program';
import fragment from './layer.frag?raw';
import { leaves, measuredFrom, opening, type View } from './opening';
import { createShow, ferry } from './show';
import { createWash } from './wash';

const vertex = '#version 300 es\nin vec2 position; void main() { gl_Position = vec4(position, 0., 1.); }';
const units = { scene: 0, sky: 1, turns: 2, wash: 3 };
/** When the count goes under, and when it is gone. */
const sinks = .25;
const sunk = 1.05;
/** The last strokes need time to dry, so the painting runs a little ahead of the count. */
const ahead = 1.1;
/** How much of the scene is painted when the paint covers the whole top edge. */
const covers = .14;
/** Frames between two looks at the sky, which stands still. */
const glance = 6;
const longestStep = 1 / 24;
/** A visitor who does one of these is in a hurry. */
const signs = ['wheel', 'pointerdown', 'keydown'];

function createPainter(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const { program, uniform } = link(gl, vertex, fragment);
  const budget = matchMedia('(pointer: coarse)').matches ? 1_100_000 : 2_000_000;

  function hold(unit: number, minify: number) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, minify], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    return texture;
  }
  const scene = hold(units.scene, gl.LINEAR);
  const sky = hold(units.sky, gl.LINEAR_MIPMAP_LINEAR);
  hold(units.turns, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255]));
  const lay = createWash(gl, units.wash, units.turns);
  const [from, to] = [scene, sky].map(texture => {
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return buffer;
  });
  if (!lay) return null;
  let scale = 1;
  let laid = '';
  let looks = 0;

  function lookUp({ picture, box, horizon }: View) {
    const [across, up] = [picture.width / box.width, picture.height / box.height];
    const [width, height] = [Math.round(innerWidth * across), Math.round(horizon * up)];
    const [left, bottom] = [-box.left * across, (box.bottom - horizon) * up];
    gl.activeTexture(gl.TEXTURE0 + units.sky);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(left, bottom, left + width, bottom + height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  return {
    fit() {
      const { clientWidth, clientHeight } = canvas;
      scale = Math.min(devicePixelRatio, Math.sqrt(budget / (clientWidth * clientHeight)));
      const [width, height] = [Math.round(clientWidth * scale), Math.round(clientHeight * scale)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    },
    see(view: View) {
      gl.activeTexture(gl.TEXTURE0 + units.scene);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, view.picture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (opening.since === 0 && looks++ % glance === 0) lookUp(view);
    },
    map(turns: ImageBitmap) {
      gl.activeTexture(gl.TEXTURE0 + units.turns);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, turns);
      laid = '';
    },
    paint({ box, horizon, sun, clouds, fades = 1 }: View) {
      const horizonLine = horizon * scale;
      const sheet = {
        width: canvas.width, height: canvas.height, horizonLine, clouds, sun,
        ferry: [ferry.from * ahead, ferry.to * ahead, innerWidth / horizon / 2 + ferry.spare] as [number, number, number],
      };
      const wanted = JSON.stringify(sheet);
      if (wanted !== laid) lay(sheet);
      laid = wanted;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      for (const name of ['scene', 'sky', 'wash'] as const) gl.uniform1i(uniform(name), units[name]);
      gl.uniform2f(uniform('size'), canvas.width, canvas.height);
      gl.uniform1f(uniform('horizonLine'), horizonLine);
      gl.uniform4f(uniform('place'), box.left * scale, canvas.height - box.bottom * scale, box.width * scale, box.height * scale);
      gl.uniform1f(uniform('fades'), fades);
      gl.uniform1f(uniform('broad'), clouds[2]);
      gl.uniform1f(uniform('painted'), opening.progress.value * ahead);
      gl.uniform1f(uniform('wet'), 1 - smooth((opening.since - sinks) / (leaves - sinks)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Paints whatever scene the page shows, then dissolves into it. */
export function startOpening(layer: HTMLElement) {
  if (!opening.playing) return layer.remove();
  const { progress } = opening;
  const over = new AbortController();
  const canvas = layer.querySelector('canvas')!;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
  const painter = gl && createPainter(gl, canvas);
  if (!gl || !painter) return finish();
  const show = createShow(layer);
  const waterline = layer.querySelector<HTMLElement>('.waterline')!;
  let view: View | null = null;
  /** On an iPhone the layer scrolls along with the page. */
  const top = () => layer.getBoundingClientRect().top;
  let last = 0;

  function finish() {
    opening.wake = null;
    opening.end();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    layer.remove();
    over.abort();
  }
  /** A page reloaded further down has no scene to paint. */
  function stay() {
    const scene = [...document.querySelectorAll('main :is(canvas, painted-clouds)')].find(({ clientHeight }) => clientHeight > 0);
    if (scene && scene.getBoundingClientRect().bottom < innerHeight * .5) opening.end();
  }

  function touch(horizon: number, sun: number) {
    const { since } = opening;
    const deep = (share: number) => top() + horizon + (innerHeight - horizon) * share;
    if (since > sinks && since < sunk) opening.wake = { x: innerWidth * (.5 + sun * horizon / innerWidth * .5 + .05 * Math.sin(since * 9)), y: deep(.05) };
    else opening.wake = since === 0 && show.across > 0 && show.across < 1 ? { x: show.across * innerWidth, y: deep(.1) } : null;
  }

  function tick(now: number) {
    if (!opening.playing || opening.since > leaves) return finish();
    const seconds = last ? Math.max(0, Math.min((now - last) / 1000, longestStep)) : 0;
    last = now;
    const value = progress.advance(seconds);
    if (value === 1) opening.since += seconds * (progress.hurried ? 1.8 : 1);
    const horizon = view?.horizon ?? waterline.offsetHeight;
    show.play({ value, under: (opening.since - sinks) / (sunk - sinks), leaving: opening.since > leaves - .35, seconds, width: innerWidth, horizon });
    if (view) {
      layer.style.setProperty('--shore', `${horizon}px`);
      touch(horizon, view.sun[0]);
      painter!.paint(view);
      layer.classList.add('wet');
      layer.classList.toggle('covered', value > covers);
    }
    requestAnimationFrame(tick);
  }

  opening.attend({ map: painter.map, see(next) { view = measuredFrom(top(), next); painter.see(view); } });
  for (const sign of signs) addEventListener(sign, progress.hurry, { once: true, passive: true, signal: over.signal });
  onResize(painter.fit, over.signal);
  addEventListener('scroll', stay, { passive: true, signal: over.signal });
  canvas.addEventListener('webglcontextlost', opening.end);
  progress.arrive('scene');
  document.fonts.ready.then(() => progress.arrive('letters'));
  painter.fit();
  stay();
  requestAnimationFrame(tick);
}
