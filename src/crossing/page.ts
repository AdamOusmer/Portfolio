let leaving = new AbortController();

document.addEventListener('astro:before-swap', () => {
  leaving.abort();
  leaving = new AbortController();
});

/** Sets up what the router carries from page to page (`transition:persist`), once. `signal` aborts when a page comes without it. */
export function onVisit<Found extends HTMLElement>(selector: string, setup: (found: Found, signal: AbortSignal) => void) {
  let carried: Found | null = null;
  let over = new AbortController();
  function run() {
    const found = document.querySelector<Found>(selector);
    if (found === carried) return;
    over.abort();
    over = new AbortController();
    carried = found;
    if (found) setup(found, over.signal);
  }
  run();
  document.addEventListener('astro:after-swap', run);
}

let sails: Promise<unknown> = Promise.resolve();
/** Lets the boat set off before the scripts of the next page start, because the heavy ones stop the page for a moment. */
export function letSail(off: Promise<unknown>) { sails = off; }

/** Sets up what `selector` finds, now and on each page the router brings in. `signal` aborts when that page leaves. */
export function onPage<Found extends HTMLElement>(selector: string, setup: (found: Found, signal: AbortSignal) => void) {
  let seen: HTMLElement | undefined;
  function run() {
    if (seen === document.body) return;
    seen = document.body;
    const found = document.querySelector<Found>(selector);
    if (found) setup(found, leaving.signal);
  }
  run();
  document.addEventListener('astro:page-load', () => sails.then(run));
}
