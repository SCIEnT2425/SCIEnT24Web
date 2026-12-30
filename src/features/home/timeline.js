// Pure scroll maths for the landing story. `p` is 0 at the top of the bulb
// section and 1 at its end; the bulb's own motion uses the same scale.
const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const range = (p, start, end) => clamp01((p - start) / (end - start));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Fades a section in, holds it, then fades it out
function section(p, inStart, inEnd, outStart, outEnd) {
  const enter = easeOut(range(p, inStart, inEnd));
  const exit = easeInOut(range(p, outStart, outEnd));
  return { enter, exit, opacity: enter * (1 - exit) };
}

export const PILLAR_COUNT = 6;

export function storyAt(p) {
  const heroOut = easeInOut(range(p, 0.025, 0.092));
  const pillarsOut = easeInOut(range(p, 0.835, 0.895));
  return {
    hero: { opacity: 1 - heroOut, y: -34 * heroOut },
    vision: section(p, 0.085, 0.155, 0.255, 0.31),
    initiative: section(p, 0.295, 0.365, 0.495, 0.555),
    pillars: Array.from({ length: PILLAR_COUNT }, (_, i) => {
      const start = 0.555 + i * 0.024;
      const enter = easeOut(range(p, start, start + 0.055));
      return {
        opacity: enter * (1 - pillarsOut),
        y: (1 - enter) * 26 - pillarsOut * 14,
        scale: 0.96 + enter * 0.04,
      };
    }),
  };
}
