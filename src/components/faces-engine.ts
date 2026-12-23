import { parts } from '@luzir/bolota';
import { mountEngine, type EngineHandle } from '@luzir/bolota/engine';
import { crew, guest } from '../crew';
import { onLeave } from '../crossing/lifetime';

function settle(svg: SVGSVGElement) {
  const { y, height } = svg.getBBox();
  svg.parentElement!.style.translate = `0 ${108 - y - height}%`;
}

function drawStill(svg: SVGSVGElement, text: string) {
  const { cls, inner, vars } = parts(text, { animate: 'always' });
  svg.innerHTML = `<g class="${cls}">${inner}</g>`;
  svg.removeAttribute('style');
  Object.entries(vars ?? {}).forEach(([name, value]) => svg.style.setProperty(name, String(value)));
  settle(svg);
}

/** Mounts the live faces once their row is about to be needed, and keeps them running only while bolota stands in front: the row always fills the same spot on screen, current or not, so geometry alone cannot tell. */
export function start(row: HTMLElement, form: HTMLInputElement | null, signal: AbortSignal) {
  const svgs = [...row.querySelectorAll<SVGSVGElement>('svg')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const article = row.closest('article')!;
  const engines: (EngineHandle | undefined)[] = [];
  let visible = false;

  function wake(engine?: EngineHandle) {
    if (!visible) return engine?.stop();
    engine?.loop('idle');
    engine?.follow('window');
  }

  function draw(index: number, text: string) {
    if (still) return drawStill(svgs[index], text);
    engines[index]?.destroy();
    svgs[index].replaceChildren();
    svgs[index].removeAttribute('style');
    engines[index] = mountEngine(svgs[index], text);
    settle(svgs[index]);
    wake(engines[index]);
  }

  function heed() {
    visible = article.classList.contains('arrived');
    if (visible && !engines.length) svgs.forEach((svg, index) => { engines[index] = mountEngine(svg, crew[index]); settle(svg); });
    row.classList.toggle('resting', !visible);
    engines.forEach(wake);
  }

  if (still) svgs.forEach(settle);
  else {
    const watcher = new MutationObserver(heed);
    watcher.observe(article, { attributeFilter: ['class'] });
    onLeave(signal, () => watcher.disconnect());
    heed();
  }
  onLeave(signal, () => engines.forEach(engine => engine?.destroy()));

  form?.addEventListener('input', () => draw(guest, form.value.trim() || crew[guest]));
}
