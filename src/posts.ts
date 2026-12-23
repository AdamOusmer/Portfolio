import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from './i18n';

export type Post = CollectionEntry<'blog'>;

const wordsPerMinute = 230;
const day: Record<Lang, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'America/Toronto' }),
  fr: new Intl.DateTimeFormat('fr-CA', { dateStyle: 'long', timeZone: 'America/Toronto' }),
};
/** The posts themselves stay in English: this only reads for the French blog hub, around its own dates and minutes. */
const minRead: Record<Lang, string> = { en: 'min read', fr: 'min de lecture' };

export const newestFirst = async () =>
  (await getCollection('blog')).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

export const address = (post: Post) => `/blog/${post.id}/`;
export const published = (post: Post, lang: Lang = 'en') => day[lang].format(post.data.pubDate);
export const readingLabel = (lang: Lang) => minRead[lang];

export function minutes(post: Post) {
  const words = (post.body ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}
