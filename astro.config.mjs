// @ts-check
import { copyFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

/** The English articles never had a French address: send the two that the live site once served there to the article itself. */
const frozenBlogRedirects = {
  '/fr/blog/itsbagelbot/': '/blog/itsbagelbot/',
  '/fr/blog/soen357miniproject/': '/blog/soen357miniproject/',
};

/** Static hosts look for a literal 404.html beside the pages it covers; Astro only names the root one that way. Cloudflare Pages reads real redirects from `_redirects`. */
function hostFiles() {
  return {
    name: 'host-files',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        await copyFile(`${root}/fr/404/index.html`, `${root}/fr/404.html`);
        const moves = Object.entries(frozenBlogRedirects).flatMap(([from, to]) => [`${from} ${to} 301`, `${from.slice(0, -1)} ${to} 301`]);
        await writeFile(`${root}/_redirects`, `${moves.join('\n')}\n`);
      },
    },
  };
}

export default defineConfig({
  site: 'https://adam-ousmer.dev',
  devToolbar: { enabled: false },
  scopedStyleStrategy: 'class',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'always' },
  redirects: frozenBlogRedirects,
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', fr: 'fr' } } }), hostFiles()],
  vite: {
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  { name: 'scenes', test: /src\/(opening\/(lakeside|sketches)|scene\/(crop|ripples|stir|lean|breeze))/, minShareCount: 2 },
                  { name: 'shared', test: /lenis|vite|astro\/dist|src\/(layouts|crossing|opening|clouds|assets|scene\/[^/]+$)/, minShareCount: 2, maxModuleSize: 30_000 },
                ],
              },
            },
          },
        },
      },
    },
  },
});
