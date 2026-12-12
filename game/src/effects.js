// effects.js — the numbers and jolts that make a hit land: floating damage and heal numbers, block
// sparks, and a brief screen shake. Pure animation state: combat.js pushes effects, render.js draws
// them and step() ages them. Nothing here decides anything about a fight.

const NUMBER_LIFE = 1.1;
const SPARK_LIFE = 0.5;

/** A growing list of things flying across the screen: numbers rise and fade, sparks spray and fall. */
export function createEffects() {
  return { numbers: [], sparks: [], shake: 0 };
}

/** Push a floating number at (x, y). `kind` picks its colour: damage, block, heal, buff or burn. */
export function addNumber(effects, x, y, text, kind = 'damage', big = false) {
  effects.numbers.push({ x, y, text: String(text), kind, big, life: NUMBER_LIFE, max: NUMBER_LIFE, vy: -46 });
}

/** Push a little spray of sparks at (x, y) in a creature's hue. */
export function addSparks(effects, x, y, hue, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 170;
    effects.sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      hue, life: SPARK_LIFE, max: SPARK_LIFE,
    });
  }
}

/** Ask for a screen shake of the given strength (0 to 1); the strongest recent one wins. */
export function addShake(effects, strength) {
  effects.shake = Math.max(effects.shake, Math.min(1, strength));
}

/** Ages every effect by dt seconds and drops the dead ones. */
export function stepEffects(effects, dt) {
  for (const n of effects.numbers) { n.life -= dt; n.y += n.vy * dt; n.vy += 42 * dt; }
  effects.numbers = effects.numbers.filter((n) => n.life > 0);
  for (const s of effects.sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; }
  effects.sparks = effects.sparks.filter((s) => s.life > 0);
  if (effects.shake > 0) effects.shake = Math.max(0, effects.shake - dt * 3.2);
}
