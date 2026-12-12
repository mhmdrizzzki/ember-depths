// enemies.js — the creatures of the ember depths and how they choose their intent.
// An enemy is data (name, health range, moves, colour, sigil) plus a small AI: each turn it picks one
// move and publishes it as an intent the player can read before committing their turn. Every move
// says what it will do in plain words, so the intent bubble and the damage forecast come from here.

import { intBetween } from './rng.js';

/** Move kinds, matched by combat.js when the enemy acts and by render.js for the intent glyph. */
export const MOVE = {
  ATTACK: 'attack',
  DEFEND: 'defend',
  BUFF: 'buff',
  DEBUFF: 'debuff',
  SLEEP: 'sleep',
};

function attack(value, times = 1) {
  return { kind: MOVE.ATTACK, value, times, label: times > 1 ? `Strike ${value} x${times}` : `Strike ${value}` };
}
function defend(value) {
  return { kind: MOVE.DEFEND, value, label: `Guard ${value}` };
}
function buff(value, name) {
  return { kind: MOVE.BUFF, value, label: `Ignite +${value}`, buff: name };
}
function weaken(value) {
  return { kind: MOVE.DEBUFF, value, label: `Cinder ${value}`, status: 'weak' };
}

/** The bestiary. `rng` in chooseIntent lets a move list carry weights when needed. */
export const ENEMIES = {
  cinder_wisp: {
    id: 'cinder_wisp', name: 'Cinder Wisp', hp: [12, 16], hue: 34, sigil: 'wisp',
    moves: [attack(5), attack(7), weaken(1)],
    chooseIntent: (random, turn) => (turn % 3 === 2 ? weaken(1) : attack(turn % 2 === 0 ? 5 : 7)),
  },
  ash_hound: {
    id: 'ash_hound', name: 'Ash Hound', hp: [20, 25], hue: 12, sigil: 'hound',
    moves: [attack(6), buff(1, 'strength'), attack(9)],
    chooseIntent: (random, turn) => (turn % 3 === 1 ? buff(1, 'strength') : attack(turn % 2 === 0 ? 6 : 9)),
  },
  magma_crab: {
    id: 'magma_crab', name: 'Magma Crab', hp: [28, 34], hue: 8, sigil: 'crab',
    moves: [defend(6), attack(9), attack(6, 2)],
    chooseIntent: (random, turn) => (turn % 3 === 0 ? defend(6) : turn % 3 === 1 ? attack(9) : attack(6, 2)),
  },
  obsidian_sentinel: {
    id: 'obsidian_sentinel', name: 'Obsidian Sentinel', hp: [52, 60], hue: 265, sigil: 'sentinel', elite: true,
    moves: [attack(11), defend(10), attack(7, 2), buff(2, 'strength')],
    chooseIntent: (random, turn) => [attack(11), defend(10), attack(7, 2), buff(2, 'strength')][turn % 4],
  },
  emberling_swarm: {
    id: 'emberling_swarm', name: 'Emberling Swarm', hp: [30, 38], hue: 44, sigil: 'swarm', elite: true,
    moves: [attack(4, 3), weaken(2), defend(8)],
    chooseIntent: (random, turn) => (turn % 3 === 0 ? attack(4, 3) : turn % 3 === 1 ? weaken(2) : defend(8)),
  },
  molten_warden: {
    id: 'molten_warden', name: 'The Molten Warden', hp: [96, 96], hue: 6, sigil: 'warden', boss: true,
    moves: [attack(14), defend(12), attack(9, 2), attack(22)],
    chooseIntent: (random, turn) => [attack(14), defend(12), attack(9, 2), attack(22)][turn % 4],
  },
};

/** Builds a living enemy from its archetype for a fight, with a health rolled from its range. */
export function spawnEnemy(random, id) {
  const def = ENEMIES[id];
  const maxHp = intBetween(random, def.hp[0], def.hp[1]);
  const enemy = {
    id, def, name: def.name, hue: def.hue, sigil: def.sigil,
    hp: maxHp, maxHp, block: 0,
    status: { burn: 0, vulnerable: 0, weak: 0, strength: 0 },
    intent: null, intentTurn: 0, alive: true, flash: 0, bob: random() * Math.PI * 2,
  };
  enemy.intent = def.chooseIntent(random, enemy.intentTurn);
  return enemy;
}

/** The forecast damage an enemy's current intent will deal, after its own Weak and the player's Block. */
export function intentDamage(enemy, playerBlock) {
  const move = enemy.intent;
  if (!move || move.kind !== MOVE.ATTACK) return 0;
  let each = move.value + enemy.status.strength;
  if (enemy.status.weak > 0) each = Math.floor(each * 0.75);
  const total = Math.max(0, each * move.times - playerBlock);
  return total;
}

/** Sizes a fight's enemy list for a map room kind and the depth the player has reached. */
export function encounterFor(random, kind, depth) {
  if (kind === 'boss') return ['molten_warden'];
  if (kind === 'elite') {
    return depth < 8 ? [random() < 0.5 ? 'obsidian_sentinel' : 'emberling_swarm']
      : [random() < 0.5 ? 'obsidian_sentinel' : 'emberling_swarm', 'cinder_wisp'];
  }
  const roll = random();
  if (depth >= 10) {
    if (roll < 0.34) return ['magma_crab', 'cinder_wisp'];
    if (roll < 0.6) return ['ash_hound', 'ash_hound'];
    if (roll < 0.8) return ['magma_crab'];
    return ['ash_hound', 'cinder_wisp'];
  }
  if (roll < 0.4) return ['cinder_wisp', random() < 0.4 ? 'cinder_wisp' : 'ash_hound'];
  if (roll < 0.75) return ['ash_hound'];
  return ['magma_crab'];
}
