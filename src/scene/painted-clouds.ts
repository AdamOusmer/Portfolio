import type { Shape } from '../clouds';
import { watch } from '../crossing/lifetime';
import { opening } from '../opening/opening';

const ahead = '100% 0px';

function giveUp(error: unknown) {
  console.error(error);
  opening.end();
}

class PaintedClouds extends HTMLElement {
  #leaving?: AbortController;

  connectedCallback() {
    this.#leaving = new AbortController();
    const { signal } = this.#leaving;
    const shape = this.getAttribute('shape') as Shape;
    const water = this.getAttribute('water');
    const twirl = this.hasAttribute('twirl');
    if (water === 'none') return;
    const start = () => (water === 'harbor'
      ? import('./harbor').then(({ startHarbor }) => startHarbor(this, shape, twirl, signal))
      : import('./lake').then(({ startLake }) => startLake(this, shape, twirl, signal))).catch(giveUp);
    if (water === 'harbor' && this.hasAttribute('first')) return void start();
    const nearby = new IntersectionObserver(entries => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      nearby.disconnect();
      start();
    }, { rootMargin: ahead });
    watch(nearby, this, signal);
  }
  disconnectedCallback() {
    this.#leaving?.abort();
  }
}
customElements.define('painted-clouds', PaintedClouds);
