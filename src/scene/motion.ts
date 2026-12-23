/** Critically damped step from 0 to 1: leaves at rest, settles without overshoot. */
export function settle(seconds: number, rate: number) {
  if (seconds <= 0) return 0;
  return 1 - (1 + rate * seconds) * Math.exp(-rate * seconds);
}

export interface Spring {
  value: number;
  velocity: number;
}

export function follow(spring: Spring, target: number, rate: number, seconds: number) {
  const offset = spring.value - target;
  const push = (spring.velocity + rate * offset) * seconds;
  const decay = Math.exp(-rate * seconds);
  spring.value = target + (offset + push) * decay;
  spring.velocity = (spring.velocity - rate * push) * decay;
}

/** A springy step: `stiffness` pulls, `damping` calms. Stays the same at any frame rate. */
export function flow(spring: Spring, target: number, stiffness: number, damping: number, seconds: number) {
  const steps = Math.max(1, Math.ceil(seconds * 480));
  const step = seconds / steps;
  for (let i = 0; i < steps; i++) {
    spring.velocity += ((target - spring.value) * stiffness - spring.velocity * damping) * step;
    spring.value += spring.velocity * step;
  }
}

export const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10);
