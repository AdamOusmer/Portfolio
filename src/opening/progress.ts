/** How far the painting can get while something this page needs is still missing. */
const limits = { scene: 0, letters: .02, flow: .04, light: .04, painting: .5, hung: .62 };
export type Part = keyof typeof limits;

const hurried = 6;

/** Counts from 0 to 1 as far as what has arrived allows, and never faster than `least` seconds in all. After `most` seconds only this page itself counts. */
export function createProgress(least: number, most: number) {
  const missing = new Set(Object.keys(limits) as Part[]);
  const others = { asked: 0, here: 0, waived: false };
  let age = 0;
  let clock = 0;
  let value = 0;
  let pace = 1;

  function othersAllow() {
    if (others.waived || age > most) return 1;
    return limits.hung + (1 - limits.hung) * (others.asked ? others.here / others.asked : 0);
  }

  return {
    get value() { return value; },
    get hurried() { return pace > 1; },
    arrive(part: Part) { missing.delete(part); },
    has(part: Part) { return !missing.has(part); },
    /** Counts files of the other pages, which load while this one is painted. */
    async count(file: Promise<unknown>) {
      others.asked++;
      await file.catch(() => {});
      others.here++;
    },
    /** Stops waiting for the other pages. */
    waive() { others.waived = true; },
    hurry() {
      pace = hurried;
      others.waived = true;
    },
    advance(seconds: number) {
      const step = seconds * pace / least;
      age += seconds;
      clock = Math.min(1, clock + step);
      const limit = Math.min(clock, othersAllow(), ...[...missing].map(part => limits[part]));
      value = Math.max(value, Math.min(limit, value + step * 1.6));
      return value;
    },
  };
}
