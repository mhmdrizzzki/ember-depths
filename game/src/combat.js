// combat.js — one fight: the piles, energy, Block, statuses, enemy intents and the act API cards use.
// A fight is built from the run (startCombat), advanced by playing cards and ending the turn, and writes
// its result back to the run when it is won or lost. The engine is deterministic given the run's seed.

import { RULES, LAYOUT } from './config.js';
import { makeCard, costOf, CARDS } from './cards.js';
import { spawnEnemy, MOVE } from './enemies.js';
import { shuffled } from './rng.js';
import { createEffects, addNumber, addSparks, addShake, stepEffects } from './effects.js';

/** Where on the playfield an enemy stands, so its number and sparks land on its body. */
export function enemyAnchor(combat, index) {
  const zone = LAYOUT.enemyZone;
  const n = combat.enemies.length;
  const slot = zone.w / Math.max(1, n);
  return { x: zone.x + slot * index + slot / 2, y: zone.y + zone.h * 0.42 };
}

/** Begins a fight against a list of enemy ids, drawing the opening hand. */
export function startCombat(run, enemyIds) {
  const enemies = enemyIds.map((id) => spawnEnemy(run.random, id));
  const combat = {
    run,
    enemies,
    draw: shuffled(run.random, run.deck.map((c) => ({ id: c.id, forged: c.forged }))),
    discard: [],
    hand: [],
    exhaust: [],
    energy: RULES.energyPerTurn,
    energyMax: RULES.energyPerTurn,
    block: 0,
    strength: 0,
    status: { vulnerable: 0, weak: 0, burn: 0 },
    turn: 'player',
    turnCount: 0,
    selected: enemies.length ? 0 : -1,
    effects: createEffects(),
    log: [],
    phase: 'fight',
    heal: 0,
  };
  run.fights += 1;
  beginPlayerTurn(combat, true);
  return combat;
}

function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.alive);
}

/** Draws n cards, reshuffling the discard pile when the draw pile runs dry. */
export function drawCards(combat, n) {
  for (let i = 0; i < n; i += 1) {
    if (combat.hand.length >= RULES.maxHand) break;
    if (combat.draw.length === 0) {
      if (combat.discard.length === 0) break;
      combat.draw = shuffled(combat.run.random, combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.draw.pop());
  }
}

/** Starts the player's turn: Block resets, energy refills, the hand fills, enemies pick intents. */
export function beginPlayerTurn(combat, first) {
  combat.turn = 'player';
  combat.turnCount += 1;
  combat.block = 0;
  combat.energy = combat.energyMax;
  if (!first) combat.status.vulnerable = 0; // the player's own Vulnerable fades with their turn
  drawCards(combat, RULES.drawPerTurn);
  if (!first) return;
  for (const enemy of combat.enemies) enemy.intent = enemy.def.chooseIntent(combat.run.random, enemy.intentTurn);
}

/** Deals damage to one enemy: Strength already added, Weak and Vulnerable applied, Block absorbed. */
export function strikeEnemy(combat, enemy, base, times = 1) {
  if (!enemy || !enemy.alive) return 0;
  let dealt = 0;
  for (let i = 0; i < times; i += 1) {
    if (!enemy.alive) break;
    let amount = base + combat.strength;
    if (combat.status.weak > 0) amount = Math.floor(amount * RULES.weak);
    if (enemy.status.vulnerable > 0) amount = Math.floor(amount * RULES.vulnerable);
    amount = Math.max(0, amount);
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    const through = amount - absorbed;
    enemy.hp -= through;
    dealt += amount;
    const anchor = enemyAnchor(combat, combat.enemies.indexOf(enemy));
    if (absorbed > 0) addNumber(combat.effects, anchor.x, anchor.y - 10, absorbed, 'block');
    if (through > 0) addNumber(combat.effects, anchor.x + 18, anchor.y - 26, through, 'damage', through >= 12);
    addSparks(combat.effects, anchor.x, anchor.y - 12, enemy.hue, 10);
    addShake(combat.effects, Math.min(0.9, through / 24));
    enemy.flash = 1;
    if (enemy.hp <= 0) { enemy.hp = 0; enemy.alive = false; combat.run.kills += 1; }
  }
  return dealt;
}

/** Deals damage to the player from an enemy attack. */
function strikePlayer(combat, enemy, base, times) {
  for (let i = 0; i < times; i += 1) {
    let amount = base + enemy.status.strength;
    if (enemy.status.weak > 0) amount = Math.floor(amount * RULES.weak);
    if (combat.status.vulnerable > 0) amount = Math.floor(amount * RULES.vulnerable);
    amount = Math.max(0, amount);
    const absorbed = Math.min(combat.block, amount);
    combat.block -= absorbed;
    const through = amount - absorbed;
    combat.run.hp = Math.max(0, combat.run.hp - through);
    if (absorbed > 0) addNumber(combat.effects, LAYOUT.playerZone.x + 120, LAYOUT.playerZone.y + 20, absorbed, 'block');
    if (through > 0) addNumber(combat.effects, LAYOUT.playerZone.x + 150, LAYOUT.playerZone.y, through, 'hurt', through >= 12);
    addSparks(combat.effects, LAYOUT.playerZone.x + 130, LAYOUT.playerZone.y + 10, 350, 10);
    addShake(combat.effects, Math.min(1, through / 18));
  }
}

/** Gains Block for the player, with a small number. */
export function gainBlock(combat, n) {
  combat.block += n;
  addNumber(combat.effects, LAYOUT.playerZone.x + 110, LAYOUT.playerZone.y + 30, n, 'block');
}

/** Ticks Burn on an enemy at the end of its turn, then fades Vulnerable and Weak by one. */
function tickEnemyStatus(combat, enemy) {
  if (enemy.status.burn > 0) {
    enemy.hp = Math.max(0, enemy.hp - enemy.status.burn);
    const anchor = enemyAnchor(combat, combat.enemies.indexOf(enemy));
    addNumber(combat.effects, anchor.x, anchor.y - 30, enemy.status.burn, 'burn');
    addSparks(combat.effects, anchor.x, anchor.y, 20, 8);
    if (enemy.hp <= 0) { enemy.alive = false; combat.run.kills += 1; }
    enemy.status.burn = Math.max(0, enemy.status.burn - 1);
  }
  if (enemy.status.vulnerable > 0) enemy.status.vulnerable -= 1;
}

/** The act API handed to a card's play() — the only way a card changes the fight. */
function makeContext(combat, card, target, exhausted) {
  return {
    target,
    enemies: () => aliveEnemies(combat),
    strike: (enemy, base, times = 1) => strikeEnemy(combat, enemy, base, times),
    block: (n) => gainBlock(combat, n),
    draw: (n) => drawCards(combat, n),
    energy: (n) => { combat.energy += n; },
    burn: (enemy, n) => {
      if (!enemy) return;
      enemy.status.burn += n;
      const anchor = enemyAnchor(combat, combat.enemies.indexOf(enemy));
      addNumber(combat.effects, anchor.x, anchor.y - 50, `+${n} Burn`, 'burn');
    },
    vulnerable: (enemy, n) => { if (enemy) enemy.status.vulnerable += n; },
    weak: (enemy, n) => { if (enemy) enemy.status.weak += n; },
    strength: (n) => { combat.strength += n; addNumber(combat.effects, LAYOUT.playerZone.x + 110, LAYOUT.playerZone.y, `+${n} Str`, 'buff'); },
    heal: (n) => { combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + n); combat.heal += n; addNumber(combat.effects, LAYOUT.playerZone.x + 150, LAYOUT.playerZone.y, `+${n}`, 'heal'); },
    gold: (n) => { combat.run.gold += n; },
    exhaust: () => { exhausted.value = true; },
  };
}

/** Plays the card at hand index i. Returns true when it was played; false when it could not be. */
export function playCard(combat, index, targetIndex) {
  if (combat.phase !== 'fight' || combat.turn !== 'player') return false;
  const card = combat.hand[index];
  if (!card) return false;
  if (costOf(card) > combat.energy) return false;
  combat.energy -= costOf(card);
  const target = combat.enemies[combat.selected] && combat.enemies[combat.selected].alive
    ? combat.enemies[combat.selected] : aliveEnemies(combat)[0];
  const exhausted = { value: false };
  combat.hand.splice(index, 1);
  const ctx = makeContext(combat, card, target, exhausted);
  combat.run.cardsPlayed += 1;
  const definition = CARDS[card.id];
  definition.play(ctx, card.forged);
  if (exhausted.value) combat.exhaust.push(card); else combat.discard.push(card);
  checkEnd(combat);
  return true;
}

/** Ends the player's turn: the enemies act, then a fresh player turn begins. */
export function endTurn(combat) {
  if (combat.phase !== 'fight' || combat.turn !== 'player') return;
  combat.turn = 'enemy';
  combat.discard.push(...combat.hand.splice(0, combat.hand.length));
  for (const enemy of combat.enemies) {
    if (!enemy.alive) continue;
    if (enemy.block > 0) enemy.block = 0;
    const move = enemy.intent ?? { kind: MOVE.ATTACK, value: 0 };
    if (move.kind === MOVE.ATTACK) strikePlayer(combat, enemy, move.value, move.times ?? 1);
    else if (move.kind === MOVE.DEFEND) enemy.block += move.value;
    else if (move.kind === MOVE.BUFF) enemy.status.strength += move.value;
    else if (move.kind === MOVE.DEBUFF) combat.status[move.status] = (combat.status[move.status] ?? 0) + move.value;
    tickEnemyStatus(combat, enemy);
    enemy.intentTurn += 1;
  }
  checkEnd(combat);
  if (combat.phase === 'fight') beginPlayerTurn(combat, false);
}

/** After any change, decides whether the fight is won (all enemies down) or lost (the Delver down). */
export function checkEnd(combat) {
  if (aliveEnemies(combat).length === 0) combat.phase = 'won';
  else if (combat.run.hp <= 0) combat.phase = 'lost';
}

/** Ages the fight's animations. */
export function stepCombat(combat, dt) {
  stepEffects(combat.effects, dt);
  for (const enemy of combat.enemies) { if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt * 4); enemy.bob += dt * 1.6; }
}

/** Whether a card at hand index i can be played right now (enough energy, fight live). */
export function canPlay(combat, index) {
  const card = combat.hand[index];
  return Boolean(card) && combat.phase === 'fight' && combat.turn === 'player' && costOf(card) <= combat.energy;
}
