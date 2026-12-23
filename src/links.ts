import type { Text } from './i18n';

export interface NamedLink { name: Text; href: string }

/** `href` stays the English (canonical) address; render it through `addr(lang, href)`. */
export const pages: NamedLink[] = [
  { name: { en: 'Home', fr: 'Accueil' }, href: '/' },
  { name: { en: 'Journey', fr: 'Parcours' }, href: '/journey/' },
  { name: { en: 'Projects', fr: 'Projets' }, href: '/projects/' },
  { name: { en: 'Blog', fr: 'Blogue' }, href: '/blog/' },
  { name: { en: 'Contact', fr: 'Contact' }, href: '/contact/' },
];
export const email = 'contact@adam-ousmer.dev';
export const work: NamedLink[] = [
  { name: { en: 'Luzir Studio', fr: 'Luzir Studio' }, href: 'https://luzir.ca' },
  { name: { en: 'ItsBagelBot', fr: 'ItsBagelBot' }, href: 'https://itsbagelbot.com' },
  { name: { en: 'bolota', fr: 'bolota' }, href: 'https://bolota.adam-ousmer.dev' },
];
export const profiles: NamedLink[] = [
  { name: { en: 'GitHub', fr: 'GitHub' }, href: 'https://github.com/AdamOusmer' },
  { name: { en: 'LinkedIn', fr: 'LinkedIn' }, href: 'https://www.linkedin.com/in/adam-ousmer/' },
];
