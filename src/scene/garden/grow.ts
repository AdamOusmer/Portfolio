import { growMesh, layDabs, random, type Mesh } from './flowers';

export interface Grown { mesh: Mesh; strokes: Float32Array }

addEventListener('message', ({ data: seed }: MessageEvent<number>) => {
  const mesh = growMesh(), strokes = layDabs(mesh, random(seed));
  postMessage({ mesh, strokes } satisfies Grown, { transfer: [mesh.vertices.buffer, mesh.indices.buffer, strokes.buffer] });
  close();
});
