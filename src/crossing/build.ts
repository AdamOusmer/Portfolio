const pattern = /\/([^/]+)\.[\w-]{8}\.js$/;

/** Whether two pages come from different builds: a script they share has another hash in its name. */
export function rebuilt(here: string[], there: string[]) {
  const known = new Map(here.map(src => [src.match(pattern)?.[1], src]));
  return there.some(src => {
    const name = src.match(pattern)?.[1];
    return name !== undefined && known.has(name) && known.get(name) !== src;
  });
}

const scriptsOf = (page: Document) => [...page.querySelectorAll('script[src^="/_astro/"]')].map(script => script.getAttribute('src')!);

/** When the site was updated during a visit, the next page loads in full. The router would run the new scripts beside the old ones, and everything it carries would be set up twice. */
export function setupBuild() {
  document.addEventListener('astro:before-preparation', event => {
    const load = event.loader;
    event.loader = async () => {
      await load();
      if (event.defaultPrevented || !rebuilt(scriptsOf(document), scriptsOf(event.newDocument))) return;
      event.preventDefault();
      if (event.navigationType === 'traverse') location.reload();
    };
  });
}
