import { once } from '../once';
import { linkAside } from '../program';
import fold from './fold.vert?raw';
import paper from './paper.frag?raw';
import { createLayer } from './layer';
import { inPixels, measure, reachOf, roomFor, stepOf, type Pieces, type Reach } from './reach';
import { cut, pack, shapes, stride, type Shape } from './shapes';

const pieces = 1600;
const units = { figure: 8, mirrored: 9 };
export const away = 9;
const eye = .16;

export interface Pose {
  from: Shape;
  to: Shape;
  folded: number;
  turn: number;
  bob: number;
  /** Share of the screen width where the paper stands. */
  x: number;
  waterline: number;
  zoom: number;
  /** How dark it is around the paper, and how strongly it is lit from inside. */
  night: number;
  lit: number;
}

const folded = once((name: Shape) => {
  const packed = pack(cut(shapes[name](), pieces));
  return { packed, size: measure(packed) };
});
const breathe = () => new Promise(resolve => setTimeout(resolve));

/** One sheet of paper that folds from shape to shape, drawn into two layers: standing, and mirrored in the water. */
export async function createSheet(gl: WebGL2RenderingContext) {
  const { program, uniform } = await linkAside(gl, fold, paper);
  const [figure, mirrored] = [createLayer(gl, units.figure), createLayer(gl, units.mirrored)];
  const buffers = new Map<Shape, WebGLBuffer>();
  const measured = new Map<Shape, Pieces>();
  for (const name of Object.keys(shapes) as Shape[]) {
    const { packed, size } = folded(name);
    const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, held);
    buffers.set(name, buffer);
    measured.set(name, size);
    await breathe();
  }

  const folds = new Map<string, WebGLVertexArrayObject>();
  const reaches = new Map<WebGLVertexArrayObject, Reach[]>();
  function between(from: Shape, to: Shape) {
    const key = `${from} ${to}`;
    const known = folds.get(key);
    if (known) return known;
    const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
    const sheet = gl.createVertexArray()!;
    gl.bindVertexArray(sheet);
    for (const [side, name] of [['from', from], ['to', to]] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.get(name)!);
      ([['Corner', 3, 0], ['Middle', 3, 3], ['Tint', 1, 6]] as const).forEach(([part, size, offset]) => {
        const place = gl.getAttribLocation(program, `${side}${part}`);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset * 4);
      });
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, held);
    folds.set(key, sheet);
    reaches.set(sheet, reachOf(measured.get(from)!, measured.get(to)!, away, eye));
    return sheet;
  }

  return {
    get frames() { return [figure.frame, mirrored.frame]; },
    paint({ from, to, folded, turn, bob, x, waterline, zoom, night, lit }: Pose) {
      const { width, height } = gl.canvas;
      const aspect = width / height;
      const paperwork = between(from, to);
      const room = roomFor(reaches.get(paperwork)![stepOf(folded)], { x, zoom, waterline, bob }, aspect);
      const still = folded === 1;
      figure.fit(inPixels(room, width, height), still);
      mirrored.fit(inPixels({ ...room, bottom: 0, top: waterline }, Math.ceil(width / 2), Math.ceil(height / 2)), still);
      gl.useProgram(program);
      gl.bindVertexArray(paperwork);
      gl.uniform1f(uniform('fold'), folded);
      gl.uniform1f(uniform('turn'), turn);
      gl.uniform1f(uniform('bob'), bob);
      gl.uniform2f(uniform('evening'), night, lit);
      gl.uniform4f(uniform('lens'), zoom / aspect, zoom, waterline * 2 - 1, 0);
      gl.uniform3f(uniform('eye'), 0, eye, away);
      gl.uniform2f(uniform('place'), x * 2 - 1, 0);
      for (const [layer, mirror] of [[figure, 1], [mirrored, -1]] as const) {
        gl.uniform1f(uniform('mirror'), mirror);
        layer.fill(() => gl.drawArrays(gl.TRIANGLES, 0, pieces * 3));
      }
      gl.bindVertexArray(null);
    },
  };
}

export type Sheet = Awaited<ReturnType<typeof createSheet>>;
export const sheetUnits = { figure: units.figure, mirrored: units.mirrored };
