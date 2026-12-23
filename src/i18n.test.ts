import { expect, test } from 'bun:test';
import { addr, canon, langOf, otherAddress } from './i18n';

test('French addresses sit under /fr, including home', () => {
  expect(addr('fr', '/')).toBe('/fr/');
  expect(addr('fr', '/journey/')).toBe('/fr/journey/');
  expect(addr('en', '/journey/')).toBe('/journey/');
});

test('canon strips the /fr prefix back to the English address', () => {
  expect(canon('/fr/journey/')).toBe('/journey/');
  expect(canon('/fr/')).toBe('/');
  expect(canon('/fr')).toBe('/');
  expect(canon('/journey/')).toBe('/journey/');
});

test('langOf reads the language straight from the address', () => {
  expect(langOf('/fr/projects/')).toBe('fr');
  expect(langOf('/projects/')).toBe('en');
});

test('the language link swaps a page for its twin', () => {
  expect(otherAddress('/journey/', 'en')).toBe('/fr/journey/');
  expect(otherAddress('/fr/journey/', 'fr')).toBe('/journey/');
  expect(otherAddress('/', 'en')).toBe('/fr/');
  expect(otherAddress('/fr/', 'fr')).toBe('/');
});

test('an article has no French twin, so its language link leads to the French hub', () => {
  expect(otherAddress('/blog/itsbagelbot/', 'en')).toBe('/fr/blog/');
});

test('the blog hub itself swaps like any other page', () => {
  expect(otherAddress('/blog/', 'en')).toBe('/fr/blog/');
  expect(otherAddress('/fr/blog/', 'fr')).toBe('/blog/');
});
