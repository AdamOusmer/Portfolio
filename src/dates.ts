import type { Lang } from './i18n';

export interface Span { from: string; until?: string }

const written: Record<Lang, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  fr: new Intl.DateTimeFormat('fr-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
};
const month = (value: string, lang: Lang) => written[lang].format(new Date(`${value}-01`));
const words = { en: { since: 'Since', to: 'to' }, fr: { since: 'Depuis', to: 'à' } } satisfies Record<Lang, object>;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** How a span of months reads on the path. */
export function dates({ from, until }: Span, lang: Lang = 'en') {
  const { since, to } = words[lang];
  const start = month(from, lang);
  if (!until) return capital(start);
  if (until === 'now') return `${since} ${start}`;
  const opening = from.slice(0, 4) === until.slice(0, 4) ? start.split(' ')[0] : start;
  return capital(`${opening} ${to} ${month(until, lang)}`);
}
