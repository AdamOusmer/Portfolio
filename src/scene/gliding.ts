/** How long a page counts as moving after its last scroll, in milliseconds. */
const glide = 140;

let scrolled = -Infinity;
let listening = false;

function listen() {
  if (listening) return;
  listening = true;
  addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
}

/** Whether a finger is moving the page. Scenes give way to it, because a phone has little to spare. */
export function gliding() {
  listen();
  return performance.now() - scrolled < glide && matchMedia('(pointer: coarse)').matches;
}

/** Resolves once the page stands still, and always lets the browser draw first. Ask between pieces of heavy work that can wait. */
export async function rested() {
  do await new Promise(resolve => setTimeout(resolve, gliding() ? glide / 2 : 0));
  while (gliding());
}

/** The time between two scenes that start, in milliseconds. */
const apart = 120;
let line: Promise<unknown> = Promise.resolve();
/** Lets the scenes of a page start one after another, so that they never stop it all at once. */
export function turn() {
  line = line.then(() => new Promise(resolve => setTimeout(resolve, apart))).then(rested);
  return line;
}
