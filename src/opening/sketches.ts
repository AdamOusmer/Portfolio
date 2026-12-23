import type { Shape } from '../clouds';
import lake from '../assets/clouds/lake-sketch.webp?inline';
import square from '../assets/clouds/owl-square-sketch.webp?inline';
import tall from '../assets/clouds/owl-tall-sketch.webp?inline';
import wide from '../assets/clouds/owl-wide-sketch.webp?inline';

/** Paintings at 64 pixels wide, small enough to travel inside the script. */
export const sketches: Partial<Record<Shape, string>> = { 'owl-wide': wide, 'owl-square': square, 'owl-tall': tall, lake };
