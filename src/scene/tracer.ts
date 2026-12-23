import { streamlines, type Flow } from './streamlines';

export interface Order { flow: Flow; sky: boolean }

addEventListener('message', ({ data: { flow, sky } }: MessageEvent<Order>) => {
  const traced = streamlines(flow, { sky });
  postMessage(traced, { transfer: [traced.data.buffer] });
  close();
});
