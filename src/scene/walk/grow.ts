import { createMountain, random, type Mesh, type Strokes } from './mountain';

export interface Order { count: number; detail: number }

addEventListener('message', ({ data: { count, detail } }: MessageEvent<Order>) => {
  const { growMesh, layDabs } = createMountain(count);
  const mesh = growMesh();
  const strokes = layDabs(mesh, random(5), detail);
  const grown: { mesh: Mesh; strokes: Strokes } = { mesh, strokes };
  postMessage(grown, { transfer: [mesh.vertices.buffer, mesh.indices.buffer, strokes.data.buffer] });
  close();
});
