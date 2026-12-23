import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

export const works = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);
