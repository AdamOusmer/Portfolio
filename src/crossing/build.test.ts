import { expect, test } from 'bun:test';
import { rebuilt } from './build';

const home = ['/_astro/Layout.astro_astro_type_script_index_0_lang.BqQmTmv2.js', '/_astro/page.DL1xLxKw.js', '/_astro/Landing.astro_lang.DJGKFB3f.js'];

test('pages of one build may have scripts of their own', () => {
  expect(rebuilt(home, home)).toBe(false);
  expect(rebuilt(home, [home[0], home[1], '/_astro/Walk.astro_lang.BS7ZtqHo.js'])).toBe(false);
});

test('a shared script with another hash means a new build', () => {
  expect(rebuilt(home, ['/_astro/Layout.astro_astro_type_script_index_0_lang.zjbY-_vl.js', home[1]])).toBe(true);
});

test('scripts from elsewhere are left out', () => {
  expect(rebuilt([...home, '/cdn-cgi/a.js'], [...home, '/cdn-cgi/b.js'])).toBe(false);
});
