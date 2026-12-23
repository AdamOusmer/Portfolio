import { afterAll, expect, test } from 'bun:test';
import { onResize, turned } from './steady';

const phone = { width: 390, height: 664 };

test('the bars of the browser do not count as a new window size', () => {
  for (const height of [664, 700, 748, 797]) expect(turned(phone, { width: 390, height })).toBe(false);
});

test('turning the phone or sharing the screen does', () => {
  expect(turned(phone, { width: 844, height: 340 })).toBe(true);
  expect(turned({ width: 390, height: 748 }, { width: 390, height: 374 })).toBe(true);
});

const page = new EventTarget();
const before = { ...globalThis } as Record<string, unknown>;
const stubs = { innerWidth: 390, innerHeight: 664, matchMedia: () => ({ matches: true }), addEventListener: page.addEventListener.bind(page) };
afterAll(() => {
  for (const name of Object.keys(stubs)) {
    if (name in before) Object.assign(globalThis, { [name]: before[name] });
    else Reflect.deleteProperty(globalThis, name);
  }
});
function resize(width: number, height: number) {
  Object.assign(globalThis, { innerWidth: width, innerHeight: height });
  page.dispatchEvent(new Event('resize'));
}

test('sliding bars are answered once, when they stand still, and a turn at once', async () => {
  Object.assign(globalThis, stubs);
  let answers = 0;
  const leaving = new AbortController();
  onResize(() => { answers++; }, leaving.signal);
  for (const height of [670, 690, 720, 748]) resize(390, height);
  expect(answers).toBe(0);
  await Bun.sleep(260);
  expect(answers).toBe(1);
  resize(844, 340);
  expect(answers).toBe(2);
  resize(844, 360);
  leaving.abort();
  await Bun.sleep(260);
  expect(answers).toBe(2);
});
