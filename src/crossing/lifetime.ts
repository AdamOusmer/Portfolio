export function onLeave(signal: AbortSignal, end: () => void) {
  if (signal.aborted) end();
  else signal.addEventListener('abort', end, { once: true });
}

export function watch(observer: IntersectionObserver | ResizeObserver, target: Element, signal: AbortSignal) {
  observer.observe(target);
  onLeave(signal, () => observer.disconnect());
}

/** Browsers allow only a few WebGL contexts at a time. */
export function release(gl: WebGL2RenderingContext | null) {
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
}
