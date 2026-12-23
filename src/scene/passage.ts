import { follow, type Spring } from './motion';

const emerging = { from: 1.02, to: .76 };
const approach = .14;
const crossing = .34;
const rate = 7;

function between(value: number, from: number, to: number) {
  const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return part * part * (3 - 2 * part);
}

export function createPassage(box: HTMLElement, stand: HTMLElement) {
  const sails = stand.classList.contains('sails');
  const spring: Spring = { value: arrival(), velocity: 0 };

  function arrival() {
    const water = stand.getBoundingClientRect().bottom;
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const lowest = (water - left) / innerHeight + .02;
    if (water + scrollY < innerHeight) return 1;
    const to = Math.max(sails ? .5 : emerging.to, lowest);
    return between(water / innerHeight, Math.max(emerging.from, to + .1), to);
  }

  return {
    advance(seconds: number) {
      follow(spring, arrival(), rate, seconds);
      const { bottom, height } = box.getBoundingClientRect();
      const passed = Math.max(0, Math.min(1, 1 - bottom / (innerHeight + height)));
      const drift = sails ? (1 - spring.value) * crossing : 0;
      if (sails) stand.style.translate = `${(drift * box.clientWidth).toFixed(2)}px`;
      else stand.style.setProperty('--rise', spring.value.toFixed(4));
      return { rise: sails ? 1 : spring.value, drift, near: 1 + approach * passed };
    },
    rest() {
      stand.style.removeProperty('--rise');
      stand.style.translate = '';
    },
  };
}
