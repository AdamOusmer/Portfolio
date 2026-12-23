export type Lang = 'en' | 'fr';
export const langs: Lang[] = ['en', 'fr'];
export const other = (lang: Lang): Lang => (lang === 'en' ? 'fr' : 'en');

/** A word or sentence in each language. Leaving one out is a type error. */
export type Text = Record<Lang, string>;

/** The address of an article. Articles only exist in English. */
export const article = /^\/blog\/[^/]+\/$/;

/** The French address under /fr/ of a page that exists in both languages. English has no prefix. */
export function addr(lang: Lang, path: string): string {
  if (lang === 'en') return path;
  return path === '/' ? '/fr/' : `/fr${path}`;
}

/** Strips the /fr prefix, so canonical (English) addresses can be matched regardless of language. */
export function canon(pathname: string): string {
  if (pathname === '/fr') return '/';
  return pathname.startsWith('/fr/') ? pathname.slice(3) : pathname;
}

export function langOf(pathname: string): Lang {
  return pathname === '/fr' || pathname.startsWith('/fr/') ? 'fr' : 'en';
}

/**
 * Where the language link leads. Most pages have a plain address in the other language.
 * An article only exists in English, so from one its link leads to the French blog hub instead.
 */
export function otherAddress(pathname: string, lang: Lang): string {
  if (article.test(canon(pathname))) return addr(other(lang), '/blog/');
  return addr(other(lang), canon(pathname));
}
