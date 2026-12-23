import { afterEach, expect, test } from 'bun:test';
import { download } from './download';

const { fetch } = globalThis;
afterEach(() => { globalThis.fetch = fetch; });
function answer(...codes: number[]) {
  let asked = 0;
  globalThis.fetch = (async () => {
    const code = codes[Math.min(asked++, codes.length - 1)];
    if (!code) throw new TypeError('Failed to fetch');
    return new Response('paint', { status: code });
  }) as unknown as typeof fetch;
  return () => asked;
}

test('gets the file after one failure', async () => {
  const asked = answer(0, 200);
  expect(await (await download('/reeds.webp')).text()).toBe('paint');
  expect(asked()).toBe(2);
});
test('gives up after three', async () => {
  const asked = answer(404);
  await expect(download('/lake.webp')).rejects.toThrow('404');
  expect(asked()).toBe(3);
});
test('keeps a file for the whole visit, but not a failure', async () => {
  let asked = answer(404);
  await expect(download('/sky.webp')).rejects.toThrow('404');
  asked = answer(200);
  await download('/sky.webp');
  await download('/sky.webp');
  expect(asked()).toBe(1);
});
