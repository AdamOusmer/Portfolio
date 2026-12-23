import { getCollection, type CollectionEntry } from 'astro:content';

export type Step = CollectionEntry<'path'>;

export const steps = (await getCollection('path')).sort((a, b) => a.data.from.localeCompare(b.data.from) || a.id.localeCompare(b.id));

export { dates } from './dates';
