import { shapes, type Clouds, type Shape } from '../clouds';
import type { Crop } from '../scene/crop';
import { opening, type View } from './opening';
import { sketches } from './sketches';

/** How a painting of the lake that fills `box` looks to the loading page. `crop` is the part that `picture` holds. */
export function lakeside(box: Element, shape: Shape, picture: View['picture'], fades: number, [from, part]: Crop = [0, 1]): View {
  const { shore, sun = .5 } = shapes[shape] as Clouds;
  const lies = box.getBoundingClientRect();
  const horizon = lies.top + lies.height * (1 - shore);
  const [across, up] = [lies.width / horizon, lies.height / horizon];
  const left = (lies.left - innerWidth / 2) / horizon;
  return { picture, box: new DOMRect(lies.left + from * lies.width, lies.top, part * lies.width, lies.height), horizon, sun: [left + across * sun, .06], clouds: [left, -shore * up, across, up], fades };
}

/** Shows a tiny copy of the painting until the scene has its own. */
export async function sketchLake(box: Element, shape: Shape, fades: number) {
  const sketch = new Image();
  sketch.src = sketches[shape]!;
  await sketch.decode();
  if (!opening.progress.has('hung')) opening.show(lakeside(box, shape, sketch, fades));
}
