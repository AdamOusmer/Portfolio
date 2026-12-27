interface Mark { x: number; y: number; born: number; lane: number; long: number; thick: number; light: number; sway: number }

const lasts = 1.7;
const sprayed = 11;
const chance = (from: number, to: number) => from + Math.random() * (to - from);

/** The middle of the boat, at its waterline. */
export type Spot = () => { x: number; y: number } | null;

/** Paints the water behind the paper boat. The marks stay where the boat left them, spread as far down as `room` allows, and fade. The canvas is only as tall as the water between both `lines` needs. */
export function leaveTrail(canvas: HTMLCanvasElement, hull: number, room: number, lines: number[], spot: Spot) {
  const pen = canvas.getContext('2d')!;
  const scale = Math.min(devicePixelRatio, 1.5);
  const [width, height] = [innerWidth, innerHeight];
  const spread = Math.min(room, height * .095);
  const above = Math.floor(Math.min(...lines) - height * .02 - hull * .16);
  const tall = Math.ceil(Math.max(...lines) + spread * 1.1 + hull * .16) - above;
  canvas.style.top = `${above}px`;
  canvas.style.height = `${tall}px`;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(tall * scale);
  canvas.hidden = false;
  const marks: Mark[] = [];
  let reached = -Infinity;
  let start = 0;
  let frame = 0;

  function shed(x: number, y: number, now: number) {
    const crest = .5 + .5 * Math.sin(x * .021) * Math.sin(x * .0083 + 1);
    for (const lane of [1, 1, -1]) {
      if (Math.random() > .35 + crest * .6) continue;
      const stray = Math.random() ** 2 * .38;
      marks.push({ x: x + chance(-22, 22), y, born: now, lane: lane * (1.04 - stray), long: chance(.35, 1.25), thick: chance(.6, 1.35), light: chance(.45, 1) * (1 - stray), sway: chance(0, 6) });
    }
    if (Math.random() < .6) marks.push({ x: x + chance(-24, 24), y, born: now, lane: chance(-.5, .7), long: chance(.3, 1), thick: chance(.4, .8), light: chance(.15, .45), sway: chance(0, 6) });
    for (let i = 0; i < 2; i++) marks.push({ x: x + chance(-10, 26), y: y + chance(-1, 5), born: now - lasts * .45, lane: chance(-.3, .3), long: chance(.3, .8), thick: chance(1, 2), light: chance(.8, 1.6), sway: chance(0, 6) });
  }

  function dash(x: number, y: number, long: number, thick: number, colour: string) {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(x - long, y);
    pen.quadraticCurveTo(x - long * .2, y - thick, x + long, y - thick * .15);
    pen.quadraticCurveTo(x + long * .1, y + thick * .8, x - long, y);
    pen.fill();
  }

  function draw(now: number) {
    pen.setTransform(scale, 0, 0, scale, 0, -above * scale);
    pen.clearRect(0, above, width, tall);
    for (const { x, y, born, lane, long, thick, light, sway } of marks) {
      const age = now - born;
      if (age > lasts) continue;
      const apart = 1 - Math.exp(-age * 1.9);
      const down = lane > 0;
      const deep = lane * apart * (down ? spread : height * .014);
      const near = down ? 1 + apart * lane * 1.6 : 1 - apart * .45;
      const fade = Math.min(1, .25 + age * 26) * (1 - age / lasts) ** 1.5 * light;
      const reach = hull * .06 * long * near * (1 + age * .8);
      const left = x + Math.sin(age * 2.6 + sway) * 4 * near;
      const top = y + deep + Math.sin(age * 4 + sway) * 1.3 * near;
      const tall = hull * .0075 * thick * near * (1 - age / lasts * .5);
      dash(left, top + tall * 1.5, reach, tall * 1.3, `rgba(9, 18, 44, ${Math.min(1, fade * .28).toFixed(3)})`);
      dash(left, top, reach, tall, `rgba(250, 232, 212, ${Math.min(1, fade * .72).toFixed(3)})`);
    }
  }

  function tick(stamp: number) {
    const now = stamp / 1000;
    start ||= now;
    const boat = spot();
    if (boat) {
      const stern = boat.x + hull * .12;
      if (reached === -Infinity) reached = stern;
      for (; reached < stern; reached += sprayed) if (reached > -60 && reached < width + 60) shed(reached, boat.y, now);
    }
    draw(now);
    const fresh = marks.some(({ born }) => now - born < lasts);
    if (fresh || now - start < 1.2) frame = requestAnimationFrame(tick);
    else canvas.hidden = true;
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  };
}
