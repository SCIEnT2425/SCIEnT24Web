import { storyAt } from './timeline';

const visible = (p) => {
  const s = storyAt(p);
  return {
    hero: s.hero.opacity,
    vision: s.vision.opacity,
    initiative: s.initiative.opacity,
    pillars: Math.min(...s.pillars.map((c) => c.opacity)),
  };
};

test.each([
  [0, 'hero'],
  [0.2, 'vision'],
  [0.44, 'initiative'],
  [0.75, 'pillars'],
])('at %s only %s is shown', (p, name) => {
  Object.entries(visible(p)).forEach(([key, opacity]) => expect(opacity).toBeCloseTo(key === name ? 1 : 0));
});

test('nothing covers the bulb at the end', () => {
  const s = storyAt(1);
  expect([s.hero, s.vision, s.initiative, ...s.pillars].every((x) => x.opacity === 0)).toBe(true);
});

test('two sections are never both clearly visible', () => {
  for (let p = 0; p <= 1; p += 0.005) {
    const s = storyAt(p);
    const all = [s.hero.opacity, s.vision.opacity, s.initiative.opacity, Math.max(...s.pillars.map((c) => c.opacity))];
    expect(all.filter((o) => o > 0.5).length).toBeLessThanOrEqual(1);
  }
});
