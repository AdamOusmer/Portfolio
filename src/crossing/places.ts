/** The history entry on screen. The router gives each page an index; places within that page share it. */
let shown: { index: number; key: string; state: unknown } | undefined;
let arrival: { left?: number } | undefined;
const leftAt = new Map<string, number>();
const keyOf = () => `${history.state?.index} ${location.href}`;

function settle() {
  shown = { index: history.state?.index, key: keyOf(), state: history.state };
}
function leave() {
  if (shown) leftAt.set(shown.key, scrollY);
}

/** Gives a part of the page, such as an open project, its own address. */
export function enter(address: string, how: 'push' | 'replace' = 'push') {
  settle();
  leave();
  history[`${how}State`](history.state, '', address);
  settle();
}

export function onPlace(heed: () => void, signal: AbortSignal) {
  addEventListener('place', heed, { signal });
}

/** Scrolls again to where the router meant to go, for scenes that change the height of their page. */
export function resume() {
  if (arrival?.left !== undefined) scrollTo({ top: arrival.left, behavior: 'instant' });
  else if (arrival && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
}

/** Keeps moves within a page away from the router, which would load that page again. Its script has to run before the router's. */
export function setupPlaces() {
  document.addEventListener('astro:page-load', settle);
  document.addEventListener('astro:before-preparation', ({ navigationType }) => {
    leave();
    shown = undefined;
    arrival = navigationType === 'traverse' ? { left: leftAt.get(keyOf()) } : {};
  });
  addEventListener('popstate', event => {
    if (!shown || event.state && event.state.index !== shown.index) return;
    if (event.state) {
      event.stopImmediatePropagation();
      leave();
      settle();
      scrollTo({ top: leftAt.get(keyOf()) ?? scrollY, behavior: 'instant' });
    } else {
      history.replaceState(shown.state, '');
      settle();
    }
    dispatchEvent(new Event('place'));
  });
}
