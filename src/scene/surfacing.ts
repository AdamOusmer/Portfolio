import { watch } from '../crossing/lifetime';

const { cos, exp } = Math;
/** How far down the screen a line of text comes up. */
const surface = .9;
const calming = 2.2;
const sways = 26;
/** Bending text is slow work for a phone, so it moves at 30 steps a second. */
const step = 1 / 30;

let count = 0;

/** Text seen through moving water, which calms down until the letters stand still. */
function waver(text: HTMLElement, signal: AbortSignal) {
  const id = `waver-${++count}`;
  const holder = document.createElement('div');
  holder.innerHTML = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="${id}" x="-10%" width="120%" y="-10%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".006 .09" numOctaves="2" seed="${count * 7}" />
    <feColorMatrix values="1 0 0 0 0  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1" result="water" />
    <feDisplacementMap in="SourceGraphic" in2="water" xChannelSelector="R" yChannelSelector="G" />
  </filter></svg>`;
  const water = holder.querySelector('feDisplacementMap')!;
  document.body.append(holder);
  text.style.filter = `url(#${id})`;
  const start = performance.now();
  let bent = -1;
  function sway(now: number) {
    const seconds = (now - start) / 1000;
    if (signal.aborted || seconds > calming) {
      text.style.filter = '';
      holder.remove();
      return;
    }
    requestAnimationFrame(sway);
    if (seconds - bent < step - .004) return;
    bent = seconds;
    const left = 1 - seconds / calming;
    water.setAttribute('scale', (sways * exp(-1.5 * seconds) * left * cos(seconds * 4.2)).toFixed(2));
  }
  sway(start);
}

/** Brings each part of a text up the first time a visitor reaches it. What is already on screen stays as it is. */
export function surfacing(parts: HTMLElement[], signal: AbortSignal) {
  const below = parts.filter(part => part.getBoundingClientRect().top > innerHeight);
  below.forEach(part => part.classList.add('under'));
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) continue;
      const part = target as HTMLElement;
      observer.unobserve(part);
      part.classList.remove('under');
      if (boundingClientRect.bottom < 0) continue;
      part.style.setProperty('--order', `${order++}`);
      part.classList.add('surface');
      if (/^H\d$/.test(part.tagName)) waver(part, signal);
    }
  }, { rootMargin: `99999px 0px ${-100 * (1 - surface)}% 0px` });
  below.forEach(part => watch(observer, part, signal));
}
