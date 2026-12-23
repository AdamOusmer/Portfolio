import type { ImageMetadata } from 'astro';
import emblem from './assets/blog/itsbagelbot.webp';
import phones from './assets/blog/soen357MiniProject.webp';
import driftsFlow from './assets/clouds/drifts-flow.webp';
import driftsLight from './assets/clouds/drifts-light.webp';
import emblemFlow from './assets/clouds/emblem-flow.webp';
import emblemLight from './assets/clouds/emblem-light.webp';
import gardenFlow from './assets/clouds/garden-flow.webp';
import gardenLight from './assets/clouds/garden-light.webp';
import facesFlow from './assets/clouds/faces-flow.webp';
import facesLight from './assets/clouds/faces-light.webp';
import lakeFlow from './assets/clouds/lake-flow.webp';
import lakeLight from './assets/clouds/lake-light.webp';
import menuFlow from './assets/clouds/menu-flow.webp';
import menuLight from './assets/clouds/menu-light.webp';
import owlSquareFlow from './assets/clouds/owl-square-flow.webp';
import owlSquareLight from './assets/clouds/owl-square-light.webp';
import owlTallFlow from './assets/clouds/owl-tall-flow.webp';
import owlTallLight from './assets/clouds/owl-tall-light.webp';
import owlWideFlow from './assets/clouds/owl-wide-flow.webp';
import owlWideLight from './assets/clouds/owl-wide-light.webp';
import phonesFlow from './assets/clouds/phones-flow.webp';
import phonesLight from './assets/clouds/phones-light.webp';
import platformFlow from './assets/clouds/platform-flow.webp';
import platformLight from './assets/clouds/platform-light.webp';
import studioFlow from './assets/clouds/studio-flow.webp';
import studioLight from './assets/clouds/studio-light.webp';
import lake from './assets/contact/lake.webp';
import faces from './assets/home/faces.webp';
import garden from './assets/home/garden.webp';
import platform from './assets/home/platform.webp';
import studio from './assets/home/studio.webp';
import menu from './assets/menu/sky.webp';
import drifts from './assets/path/drifts.webp';
import owlSquare from './assets/sky-square.webp';
import owlTall from './assets/sky-tall.webp';
import owlWide from './assets/sky-wide.webp';

export interface Clouds {
  painting: ImageMetadata;
  /** Which way the brush turns around each ball. */
  flow: ImageMetadata;
  /** Where the balls overlap and catch light. */
  light: ImageMetadata;
  /** Height of the waterline, as a share of the painting. */
  shore: number;
  /** Where the sun stands across the painting, as a share of it. A painting with a subject in the middle has none. */
  sun?: number;
  /** How far each light spreads, for clouds painted with small balls. */
  spread: number;
  /** Strength of the light. A paler cloud needs more for it to show. */
  glow: number;
}

const waterline = .3111;
/** The scenes draw a painting at most 1800 pixels wide, so a wider file would show nothing more. */
export const paintedWidths = [1200, 1800];
/** Lighter than WebP at 80 and closer to the original. */
export const encoding = { format: 'avif', quality: 55 } as const;
const lakeside = (painting: ImageMetadata, flow: ImageMetadata, light: ImageMetadata, sun?: number): Clouds => ({ painting, flow, light, shore: waterline, sun, spread: 1, glow: .8 });
const sky = (painting: ImageMetadata, flow: ImageMetadata, light: ImageMetadata, spread = 1, glow = .8): Clouds => ({ painting, flow, light, shore: 0, spread, glow });

export const shapes = {
  'owl-wide': sky(owlWide, owlWideFlow, owlWideLight, 1.5, 1),
  'owl-square': sky(owlSquare, owlSquareFlow, owlSquareLight, 1.5, 1),
  'owl-tall': sky(owlTall, owlTallFlow, owlTallLight, 1.8, .85),
  menu: sky(menu, menuFlow, menuLight),
  drifts: sky(drifts, driftsFlow, driftsLight),
  lake: lakeside(lake, lakeFlow, lakeLight, .667),
  studio: lakeside(studio, studioFlow, studioLight),
  platform: lakeside(platform, platformFlow, platformLight),
  faces: lakeside(faces, facesFlow, facesLight),
  garden: lakeside(garden, gardenFlow, gardenLight),
  emblem: lakeside(emblem, emblemFlow, emblemLight),
  phones: lakeside(phones, phonesFlow, phonesLight),
} satisfies Record<string, Clouds>;

export type Shape = keyof typeof shapes;
