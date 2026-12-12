// cards.js — the card library: what each card is and what playing it does.
// A card is plain data with one `play(ctx)` function; ctx is the combat's act API (see combat.js),
// so a card never touches the piles or the enemies directly. Decks are lists of card ids.

import { RULES } from './config.js';

/** The act API every card's play() receives, documented here so the library reads on its own. */
// ctx.target      the chosen enemy (undefined when the card needs none)
// ctx.enemies()   every living enemy, in draw order
// ctx.strike(enemy, base, times)  deal base damage (plus Strength), times over, with numbers
// ctx.block(n)    gain n Block
// ctx.draw(n)     draw n cards
// ctx.energy(n)   gain n energy this turn
// ctx.burn(enemy, n)      apply n Burn to an enemy
// ctx.vulnerable(enemy, n) mark it Vulnerable for n of its turns
// ctx.weak(enemy, n)      weaken it for n of its turns
// ctx.strength(n)         gain n Strength for the rest of the fight
// ctx.heal(n)     restore n health
// ctx.gold(n)     add n Cinders (used by events and shops)
// ctx.forge()     mark the played card as Forged (an upgrade, from a Vent)

/**
 * The library, keyed by id. `forged` is the upgraded stat line; `sigil` names the glyph render.js
 * paints on the card face; `hue` tints its border. Names, text and art are Ember Depths' own.
 */
export const CARDS = {
  ember_strike: {
    id: 'ember_strike', name: 'Ember Strike', cost: 1, kind: 'attack', sigil: 'blade', hue: 16,
    text: 'Deal 6 damage.',
    forged: 'Deal 9 damage.',
    play: (ctx) => ctx.strike(ctx.target, 6),
  },
  cinder_slash: {
    id: 'cinder_slash', name: 'Cinder Slash', cost: 1, kind: 'attack', sigil: 'blade', hue: 30,
    text: 'Deal 4 damage twice.',
    forged: 'Deal 5 damage twice.',
    play: (ctx) => ctx.strike(ctx.target, 4, 2),
  },
  ash_guard: {
    id: 'ash_guard', name: 'Ash Guard', cost: 1, kind: 'skill', sigil: 'shield', hue: 205,
    text: 'Gain 5 Block.',
    forged: 'Gain 8 Block.',
    play: (ctx) => ctx.block(5),
  },
  slag_wall: {
    id: 'slag_wall', name: 'Slag Wall', cost: 2, kind: 'skill', sigil: 'shield', hue: 205,
    text: 'Gain 12 Block.',
    forged: 'Gain 16 Block.',
    play: (ctx) => ctx.block(12),
  },
  spark: {
    id: 'spark', name: 'Spark', cost: 0, kind: 'attack', sigil: 'spark', hue: 48,
    text: 'Deal 3 damage. Draw 1.',
    forged: 'Deal 5 damage. Draw 1.',
    play: (ctx) => { ctx.strike(ctx.target, 3); ctx.draw(1); },
  },
  kindle: {
    id: 'kindle', name: 'Kindle', cost: 0, kind: 'skill', sigil: 'flame', hue: 28,
    text: 'Gain 1 Energy. Draw 1.',
    forged: 'Gain 1 Energy. Draw 2.',
    play: (ctx) => { ctx.energy(1); ctx.draw(1); },
  },
  smoulder: {
    id: 'smoulder', name: 'Smoulder', cost: 1, kind: 'skill', sigil: 'flame', hue: 12,
    text: 'Apply 3 Burn.',
    forged: 'Apply 5 Burn.',
    play: (ctx) => ctx.burn(ctx.target, 3),
  },
  molten_brand: {
    id: 'molten_brand', name: 'Molten Brand', cost: 1, kind: 'attack', sigil: 'brand', hue: 24,
    text: 'Deal 8 damage. If the foe is Burning, add 4.',
    forged: 'Deal 10 damage. If the foe is Burning, add 6.',
    play: (ctx) => {
      const extra = ctx.target && ctx.target.status.burn > 0 ? 4 : 0;
      ctx.strike(ctx.target, 8 + extra);
    },
  },
  vent_burst: {
    id: 'vent_burst', name: 'Vent Burst', cost: 1, kind: 'attack', sigil: 'burst', hue: 38,
    text: 'Deal 5 damage to all enemies.',
    forged: 'Deal 8 damage to all enemies.',
    play: (ctx) => { for (const e of ctx.enemies()) ctx.strike(e, 5); },
  },
  searing_focus: {
    id: 'searing_focus', name: 'Searing Focus', cost: 1, kind: 'power', sigil: 'rune', hue: 300,
    text: 'Gain 2 Strength.',
    forged: 'Gain 3 Strength.',
    play: (ctx) => ctx.strength(2),
  },
  emberflow: {
    id: 'emberflow', name: 'Emberflow', cost: 1, kind: 'skill', sigil: 'flame', hue: 44,
    text: 'Draw 2 cards.',
    forged: 'Draw 3 cards.',
    play: (ctx) => ctx.draw(2),
  },
  cauterize: {
    id: 'cauterize', name: 'Cauterize', cost: 1, kind: 'skill', sigil: 'heart', hue: 340,
    text: 'Heal 5. Exhaust.',
    forged: 'Heal 8. Exhaust.',
    play: (ctx) => { ctx.heal(5); ctx.exhaust(); },
  },
  obsidian_edge: {
    id: 'obsidian_edge', name: 'Obsidian Edge', cost: 2, kind: 'attack', sigil: 'blade', hue: 265,
    text: 'Deal 14 damage.',
    forged: 'Deal 18 damage.',
    play: (ctx) => ctx.strike(ctx.target, 14),
  },
  pyre: {
    id: 'pyre', name: 'Pyre', cost: 2, kind: 'attack', sigil: 'flame', hue: 20,
    text: 'Deal 12 damage. Apply 2 Burn.',
    forged: 'Deal 16 damage. Apply 3 Burn.',
    play: (ctx) => { ctx.strike(ctx.target, 12); ctx.burn(ctx.target, 2); },
  },
  inferno: {
    id: 'inferno', name: 'Inferno', cost: 3, kind: 'attack', sigil: 'burst', hue: 8,
    text: 'Deal 20 damage to all enemies.',
    forged: 'Deal 26 damage to all enemies.',
    play: (ctx) => { for (const e of ctx.enemies()) ctx.strike(e, 20); },
  },
  ward_rune: {
    id: 'ward_rune', name: 'Ward Rune', cost: 1, kind: 'skill', sigil: 'rune', hue: 190,
    text: 'Gain 4 Block. Draw 1.',
    forged: 'Gain 7 Block. Draw 1.',
    play: (ctx) => { ctx.block(4); ctx.draw(1); },
  },
};

/** The id of every card that may appear as a battle reward, with how often. */
const REWARD_POOL = [
  ['cinder_slash', 3], ['slag_wall', 3], ['molten_brand', 3], ['vent_burst', 2],
  ['searing_focus', 3], ['emberflow', 2], ['obsidian_edge', 3], ['pyre', 3],
  ['smoulder', 3], ['ward_rune', 3], ['inferno', 1], ['cauterize', 2],
];

/** The deck a run starts with: many strikes, a few guards, and two Sparks for tempo. */
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'spark', 'spark',
];

/** A copy of a card by id (plain data, safe to hold many instances of). */
export function makeCard(id) {
  return { id, forged: false };
}

/** The cost a card instance costs once Forged (a Forged card is cheaper never; it just hits harder). */
export function costOf(instance) {
  return CARDS[instance.id].cost;
}

/** The text a card instance shows: its base line, or its Forged line. */
export function textOf(instance) {
  const def = CARDS[instance.id];
  return instance.forged && def.forged ? def.forged : def.text;
}

/** The damage a simple attack reads as, for the card face, using the instance's forging. */
export function nameOf(instance) {
  return CARDS[instance.id].name;
}

/** A weighted sample of `n` distinct reward cards. `random` is the run's seeded generator. */
export function rollRewards(random, n) {
  const pool = [];
  for (const [id, weight] of REWARD_POOL) for (let i = 0; i < weight; i += 1) pool.push(id);
  const chosen = [];
  let guard = 0;
  while (chosen.length < n && guard < 200) {
    guard += 1;
    const id = pool[Math.floor(random() * pool.length)];
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map(makeCard);
}

/** How many cards a full hand holds before extra draws are wasted. */
export const HAND_LIMIT = RULES.maxHand;
