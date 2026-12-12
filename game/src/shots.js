// shots.js — the screenshot scenes behind ?shot=start|combat|map|market|end. Each is the real game
// staged to a moment worth photographing: a fixed seed replays the same state every time, so a
// screenshot is repeatable. Nothing here fakes a screen; it builds a genuine run and combat and lets
// the normal renderer paint it. Used by main.js when the page is opened with ?shot=NAME.

import { RULES } from './config.js';
import { createRandom } from './rng.js';
import { newRun, enterNode, forgeCard } from './state.js';
import { makeCard, rollRewards } from './cards.js';
import { reachableNodes } from './map.js';
import { startCombat, playCard, endTurn, strikeEnemy, gainBlock, enemyAnchor } from './combat.js';
import { addNumber, addSparks } from './effects.js';

/** A run advanced to a mid-climb floor with a deck worth showing. */
function stageRun(seed, floor, deckAdds) {
  const run = newRun(seed);
  run.random = createRandom(seed);
  // Walk the road up to `floor` along the first reachable path, so the map shows a travelled route.
  let current = null;
  for (let f = 0; f < floor; f += 1) {
    const options = reachableNodes(run.map, current ? current.id : null);
    current = options[0];
    enterNode(run, current);
  }
  run.hp = Math.round(run.maxHp * 0.72);
  run.gold = 78;
  for (const id of deckAdds) run.deck.push(makeCard(id));
  forgeCard(run, 0);
  return { run, node: current };
}

/** The fight shown on the cover: two foes, a full hand, energy left, and a hit landing. */
function stageCombat(seed) {
  const { run, node } = stageRun(seed, 6, ['molten_brand', 'obsidian_edge', 'pyre']);
  const ids = ['magma_crab', 'cinder_wisp'];
  const combat = startCombat(run, ids);
  // Play a card for real so its damage number is genuine, then add a second spark of numbers.
  combat.energy = 3;
  const idx = combat.hand.findIndex((c) => c.id === 'ember_strike' || c.id === 'molten_brand');
  if (idx >= 0) playCard(combat, idx, 0);
  strikeEnemy(combat, combat.enemies[0], 7);
  gainBlock(combat, 5);
  combat.energy = 2;
  combat.selected = 0;
  combat.enemies[1].intent = combat.enemies[1].def.chooseIntent(run.random, 1);
  // Settle the numbers so they sit visibly over the foes in the still frame.
  const anchor = enemyAnchor(combat, 0);
  addNumber(combat.effects, anchor.x + 30, anchor.y - 6, 12, 'damage', true);
  addSparks(combat.effects, anchor.x, anchor.y - 18, 20, 12);
  for (const n of combat.effects.numbers) { n.life = n.max * 0.85; }
  run.currentId = node.id;
  run.visited = run.visited.slice();
  return { run, combat, node };
}

/** Builds the scene a shot name asks for: { screen, run, combat?, ... }. */
export function stageShot(name, seed) {
  if (name === 'start') {
    const run = newRun(seed);
    run.screen = 'title';
    return { screen: 'title', run, t: 2.4 };
  }
  if (name === 'map') {
    const { run, node } = stageRun(seed, 8, ['inferno', 'cinder_slash', 'slag_wall']);
    run.hp = 54; run.gold = 96;
    run.screen = 'map';
    return { screen: 'map', run, hover: reachableNodes(run.map, node.id)[0] || null, t: 1.0 };
  }
  if (name === 'market') {
    const { run } = stageRun(seed, 9, ['obsidian_edge', 'emberflow', 'searing_focus']);
    run.gold = 132;
    run.screen = 'market';
    run.market = { stock: rollRewards(run.random, 3).map((c, i) => ({ card: c, price: [45, 60, 75][i] })), bought: [false, false, false] };
    return { screen: 'market', run, t: 0.5 };
  }
  if (name === 'end') {
    const { run } = stageRun(seed, 14, ['inferno', 'obsidian_edge', 'pyre', 'molten_brand']);
    run.runOver = true; run.won = true; run.floor = 14; run.kills = 11; run.fights = 12; run.cardsPlayed = 63;
    run.message = 'The Molten Warden is broken. The depths go quiet.';
    run.screen = 'over';
    return { screen: 'over', run, t: 0.2 };
  }
  // Default: the combat cover.
  const staged = stageCombat(seed);
  staged.run.screen = 'combat';
  return { screen: 'combat', run: staged.run, combat: staged.combat, t: 1.2 };
}

export { RULES };
