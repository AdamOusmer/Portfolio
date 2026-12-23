import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { shapes, type Shape } from './clouds';
import { shapes as papers, type Shape as Paper } from './scene/paper/shapes';

const links = z.array(z.object({ label: z.string(), labelFr: z.string(), href: z.string() }));

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    summary: z.string().optional(),
    pubDate: z.coerce.date(),
    clouds: z.enum(Object.keys(shapes) as [Shape, ...Shape[]]),
    coverAlt: z.string(),
  }),
});

/** A short prose body as paragraphs, so it can sit in frontmatter beside the English Markdown body. */
const paragraphs = z.array(z.string());

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    name: z.string(),
    /** Its place in the ring, from the first. */
    order: z.number(),
    brief: z.string(),
    briefFr: z.string(),
    /** Shown 1.6 wide for 1 tall. */
    picture: image(),
    alt: z.string(),
    altFr: z.string(),
    /** The same picture without bolota's faces, for when the live ones stand in it. */
    stage: image().optional(),
    links,
    /** The French body, one paragraph per entry. The English body is the file's own Markdown. */
    textFr: paragraphs,
  }),
});

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Write the month as 2026-09');
/** The steps of the path, from the oldest. */
const path = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/path' }),
  schema: z.object({
    /** What it is called on the mountain. */
    name: z.string(),
    nameFr: z.string(),
    title: z.string(),
    titleFr: z.string(),
    from: month,
    until: month.or(z.literal('now')).optional(),
    /** The folded paper that stands at this step. */
    shape: z.enum(Object.keys(papers) as [Paper, ...Paper[]]),
    links: links.default([]),
    /** The French body, one paragraph per entry. The English body is the file's own Markdown. */
    textFr: paragraphs,
  }),
});

export const collections = { blog, projects, path };
