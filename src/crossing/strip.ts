import strokes from '../assets/strokes.webp';
import { behind } from '../layouts/steady';
import { pose } from '../scene/fidelity';

const finest = 2;
/** The width of one tile of brush strokes, as in morning.css. */
const tile = 1300;
const root = document.documentElement;

interface Strip { pen: CanvasRenderingContext2D; wide: number; tall: number; edge: number }

/** The pale sky of morning.css without its strokes, for the part of the page that starts `y` below the top of the window. False where the page lies on one plain colour. */
function washSky(pen: CanvasRenderingContext2D, y: number, wide: number, tall: number) {
  const style = getComputedStyle(root);
  if (style.backgroundBlendMode === 'normal') return false;
  const { top, height } = root.getBoundingClientRect();
  const [morning, blush] = ['--morning', '--blush'].map(name => style.getPropertyValue(name));
  const sky = pen.createLinearGradient(0, top - y, 0, top - y + height);
  sky.addColorStop(.28, morning);
  sky.addColorStop(.56, blush);
  sky.addColorStop(.76, morning);
  pen.fillStyle = morning;
  pen.fillRect(0, 0, wide, tall);
  pen.globalCompositeOperation = 'soft-light';
  pen.fillStyle = sky;
  pen.fillRect(0, 0, wide, tall);
  pen.globalCompositeOperation = 'source-over';
  return true;
}

/** The colour that the pale sky has at a height of the window. `--morning` is only its bluer ground. */
export function skyAt(y: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  return washSky(pen, y, 1, 1) ? `rgb(${pen.getImageData(0, 0, 1, 1).data.slice(0, 3).join(' ')})` : null;
}

/** The colour of the painted lake at a height of the window, or null where it has faded into the page. */
export function lakeAt(y: number) {
  const image = document.querySelector<HTMLImageElement>('main > .lake img');
  if (!image?.naturalWidth) return null;
  const { top, height } = image.getBoundingClientRect();
  const down = (y - top) / height;
  if (down < 0 || down > .8) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const [wide, tall] = [2.5, 50];
  pen.drawImage(image, (1 - wide) / 2, -tall * down, wide, tall);
  return `rgb(${pen.getImageData(0, 0, 1, 1).data.slice(0, 3).join(' ')})`;
}

async function paintSky({ pen, wide, tall, edge }: Strip) {
  if (document.elementFromPoint(wide / 2, edge - 1)?.closest('footer')) return;
  if (!washSky(pen, edge, wide, tall)) return;
  const texture = Object.assign(new Image(), { src: strokes.src });
  await texture.decode();
  const high = tile * texture.naturalHeight / texture.naturalWidth;
  pen.globalCompositeOperation = 'soft-light';
  for (let y = (root.getBoundingClientRect().top - edge) % high; y < tall; y += high) pen.drawImage(texture, 0, y, tile, high);
  pen.globalCompositeOperation = 'source-over';
}

function paintCovers({ pen, tall, edge }: Strip) {
  for (const image of document.querySelectorAll<HTMLImageElement>('main .cover img')) {
    const { left, top, width, height } = image.getBoundingClientRect();
    if (top >= edge + tall || top + height <= edge || !image.naturalWidth) continue;
    const zoom = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const [across, down] = [image.naturalWidth * zoom, image.naturalHeight * zoom];
    pen.save();
    pen.beginPath();
    pen.roundRect(left, top - edge, width, height, parseFloat(getComputedStyle(image.parentElement!).borderTopLeftRadius) || 0);
    pen.clip();
    pen.drawImage(image, left + (width - across) / 2, top - edge + (height - down) / 2, across, down);
    pen.restore();
  }
}

async function paintScene({ pen, wide, tall, edge }: Strip) {
  const scene = [...document.querySelectorAll<HTMLCanvasElement>(':is(.hero, .frame) > canvas')].find(canvas => {
    const { top, bottom } = canvas.getBoundingClientRect();
    return top < edge && bottom > edge;
  });
  if (!scene) return;
  const box = scene.getBoundingClientRect();
  const fade = getComputedStyle(scene.parentElement!, '::after');
  const faded = fade.content === 'none' ? 0 : parseFloat(fade.height) || 0;
  const paper = getComputedStyle(scene).getPropertyValue('--paper');
  pose(true);
  await new Promise(requestAnimationFrame);
  pose(false);
  const [across, down] = [scene.width / box.width, scene.height / box.height];
  const shown = Math.min(tall, box.bottom - edge);
  pen.drawImage(scene, -box.left * across, (edge - box.top) * down, wide * across, shown * down, 0, 0, wide, shown);
  if (!faded) return;
  const veil = pen.createLinearGradient(0, shown - faded, 0, shown);
  veil.addColorStop(0, `rgb(from ${paper} r g b / 0)`);
  veil.addColorStop(.97, paper);
  pen.globalAlpha = parseFloat(fade.opacity);
  pen.fillStyle = veil;
  pen.fillRect(0, 0, wide, shown);
}

/** On an iPhone the picture of the last page ends above Safari's bar. This paints what the page shows behind the bar, without its words. */
export async function takeStrip() {
  const tall = behind();
  if (!tall) return null;
  const wide = innerWidth;
  const canvas = document.createElement('canvas');
  const scale = Math.min(devicePixelRatio, finest);
  canvas.width = Math.round(wide * scale);
  canvas.height = Math.round(tall * scale);
  const pen = canvas.getContext('2d')!;
  pen.scale(scale, scale);
  const strip = { pen, wide, tall, edge: innerHeight };
  await paintSky(strip);
  paintCovers(strip);
  await paintScene(strip);
  return canvas;
}
