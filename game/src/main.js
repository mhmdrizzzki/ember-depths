// main.js — boot and the one loop. It builds a run, routes between screens (title, map, combat, the
// choose-a-card screen, the Vent, the Market and the run's end), applies what a click means on each,
// and paints the current screen through the playfield's letterbox transform. Opened with ?shot=NAME
// it stages that screenshot scene and paints one still frame instead of running the loop.

import { FIELD, RULES, ROOM } from './config.js';
import { createInput, takeClick, takeEscape, viewOf } from './input.js';
import { newRun, enterNode, addCardToDeck, removeCardFromDeck, forgeCard, forgeableIndices, endRun } from './state.js';
import { reachableNodes } from './map.js';
import { rollRewards, makeCard, CARDS } from './cards.js';
import { encounterFor } from './enemies.js';
import { startCombat, playCard, endTurn, stepCombat, canPlay } from './combat.js';
import { drawCombatScreen } from './screen_combat.js';
import { drawMapScreen, mapHit, enterHit } from './screen_map.js';
import { drawChoiceScreen, choiceHit, skipHit } from './screen_choice.js';
import { drawTitleScreen, drawPlaceScreen, drawOverScreen, ventButtons, marketButtons, marketStock } from './screen_places.js';
import { handHit, enemyHit, endTurnHit } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : ((Date.now() >>> 0) % 2147483647);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = createInput(canvas);

const game = {
  run: null, combat: null, choice: null, market: null,
  hover: { card: -1, enemy: -1, end: false, node: null, choice: -1, button: null },
  t: 0, shotHover: null,
};
window.__ember = game; // a small dev hook: the live game state, handy from the console

/** Sizes the canvas backing store to the element's CSS size in device pixels. */
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.floor((canvas.clientWidth || FIELD.width) * dpr));
  canvas.height = Math.max(1, Math.floor((canvas.clientHeight || FIELD.height) * dpr));
}
window.addEventListener('resize', resize);
resize();

/** The id of the button under a click point, or null. */
function pressedButton(buttons, click) {
  for (const b of buttons) {
    if (!b.enabled) continue;
    const r = b.rect;
    if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) return b.id;
  }
  return null;
}

/** Enters a room: starts its fight, opens its rest, shop or hoard, or its card choice. */
function enterRoom(run, node) {
  enterNode(run, node);
  game.run.roomKind = node.kind;
  if (node.kind === ROOM.EMBER || node.kind === ROOM.ELITE || node.kind === ROOM.BOSS) {
    const kind = node.kind === ROOM.BOSS ? 'boss' : node.kind === ROOM.ELITE ? 'elite' : 'normal';
    game.combat = startCombat(run, encounterFor(run.random, kind, run.floor));
    run.screen = 'combat';
  } else if (node.kind === ROOM.VENT) {
    run.screen = 'vent';
  } else if (node.kind === ROOM.MARKET) {
    game.market = { stock: rollRewards(run.random, 3).map((c, i) => ({ card: c, price: [45, 60, 80][i] })), bought: [false, false, false] };
    run.screen = 'market';
  } else if (node.kind === ROOM.HOARD) {
    run.gold += 40;
    openChoice('reward', 'A Sealed Hoard', 'Cinders and a card spill out. Take one.', rollRewards(run.random, RULES.cardRewardChoices));
  }
}

/** Opens the choose-a-card screen with the given card options. */
function openChoice(kind, title, subtitle, cards) {
  game.choice = { kind, title, subtitle, options: cards.map((c) => ({ card: c })), skip: true };
  game.run.screen = 'choice';
}

/** Applies what the player picked on the choice screen and moves on. */
function resolveChoice(index) {
  const choice = game.choice;
  const run = game.run;
  const option = index >= 0 ? choice.options[index] : null;
  if (choice.kind === 'reward') {
    if (option) addCardToDeck(run, makeCard(option.card.id));
    game.choice = null;
    afterReward(run);
    return;
  }
  if (choice.kind === 'forge') {
    if (option) forgeCard(run, option.index);
    game.choice = null; run.screen = 'map';
    return;
  }
  if (choice.kind === 'purge') {
    if (option) removeCardFromDeck(run, option.index);
    game.choice = null; run.screen = 'market';
    return;
  }
  if (choice.kind === 'buy') {
    if (option && run.gold >= option.price) {
      run.gold -= option.price;
      addCardToDeck(run, makeCard(option.card.id));
      game.market.bought[option.stockIndex] = true;
    }
    game.choice = null; run.screen = 'market';
    return;
  }
  game.choice = null;
}

/** After a battle's reward: the Warden's fall ends the run, any other fight returns to the map. */
function afterReward(run) {
  if (run.roomKind === ROOM.BOSS) endRun(run, true, 'The Molten Warden is broken. The depths go quiet.');
  else run.screen = 'map';
}

/** Resolves the end of a fight: a win opens its reward, a loss ends the run. */
function finishCombat() {
  const run = game.run;
  const combat = game.combat;
  if (combat.phase === 'won') {
    const cards = rollRewards(run.random, RULES.cardRewardChoices);
    if (run.roomKind === ROOM.ELITE) cards[0].forged = true; // an elite's reward comes Forged
    openChoice('reward', 'Claim a Card', 'The depths give up one card.', cards);
  } else {
    endRun(run, false, 'The depths close over you. The run ends here.');
  }
  game.combat = null;
}

/** A click on the current screen, routed by screen. */
function handleClick() {
  const run = game.run;
  const click = input.pointer;
  const screen = run.screen;
  if (screen === 'title') { startRun(seed); return; }
  if (screen === 'combat' && game.combat) {
    const combat = game.combat;
    if (combat.phase !== 'fight') { finishCombat(); return; }
    if (endTurnHit(click.x, click.y)) { endTurn(combat); return; }
    const enemy = enemyHit(combat, click.x, click.y);
    if (enemy >= 0) { combat.selected = enemy; return; }
    const card = handHit(click.x, click.y, combat.hand.length);
    if (card >= 0 && canPlay(combat, card)) playCard(combat, card, combat.selected);
    return;
  }
  if (screen === 'map') {
    const node = mapHit(run, click.x, click.y);
    const reachable = reachableNodes(run.map, run.currentId);
    if (node && reachable.some((n) => n.id === node.id)) enterRoom(run, node);
    else if (node) { game.hover.node = node; }
    return;
  }
  if (screen === 'choice') {
    if (skipHit(click.x, click.y)) { resolveChoice(-1); return; }
    const index = choiceHit(game.choice, click.x, click.y);
    if (index >= 0) resolveChoice(index);
    return;
  }
  if (screen === 'vent') {
    const id = pressedButton(ventButtons(run), click);
    if (id === 'rest') { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * RULES.restHeal)); run.screen = 'map'; }
    else if (id === 'forge') {
      const indices = forgeableIndices(run);
      game.choice = { kind: 'forge', title: 'Forge a Card', subtitle: 'Choose a card to make stronger.', skip: true, options: indices.map((i) => ({ card: run.deck[i], index: i })) };
      run.screen = 'choice';
    } else if (id === 'leave') run.screen = 'map';
    return;
  }
  if (screen === 'market') {
    const stock = marketStock(run);
    for (const entry of stock) {
      const r = entry.rect;
      if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h + 6 && run.gold >= entry.price) {
        run.gold -= entry.price;
        addCardToDeck(run, makeCard(entry.card.id));
        run.market.stock.splice(entry.index, 1);
        return;
      }
    }
    const id = pressedButton(marketButtons(run), click);
    if (id === 'purge') {
      game.choice = { kind: 'purge', title: 'Purge a Card', subtitle: 'Choose a card to burn away.', skip: true, options: run.deck.map((card, i) => ({ card, index: i })) };
      run.screen = 'choice';
    } else if (id === 'salve') { if (run.gold >= 40 && run.hp < run.maxHp) { run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 14); } }
    else if (id === 'leave') run.screen = 'map';
    return;
  }
  if (screen === 'over') startRun(seed + 1);
}

/** Recomputes what the pointer is over, per screen, for hover highlights. */
function updateHover() {
  const run = game.run; const p = input.pointer;
  game.hover = { card: -1, enemy: -1, end: false, node: null, choice: -1, button: null };
  if (run.screen === 'combat' && game.combat) {
    game.hover.card = handHit(p.x, p.y, game.combat.hand.length);
    game.hover.enemy = enemyHit(game.combat, p.x, p.y);
    game.hover.end = endTurnHit(p.x, p.y);
  } else if (run.screen === 'map') {
    game.hover.node = mapHit(run, p.x, p.y);
  } else if (run.screen === 'choice') {
    game.hover.choice = choiceHit(game.choice, p.x, p.y);
  } else if (run.screen === 'vent' || run.screen === 'market') {
    const buttons = run.screen === 'vent' ? ventButtons(run) : marketButtons(run);
    for (const b of buttons) { const r = b.rect; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) game.hover.button = b.id; }
  }
}

/** Advances one frame of the live game. */
function update(dt) {
  game.t += dt;
  const run = game.run;
  if (game.combat) stepCombat(game.combat, dt);
  if (takeEscape(input) && run.screen === 'choice' && game.choice) resolveChoice(-1);
  updateHover();
  if (takeClick(input)) handleClick();
  statusLine.textContent = describe(run);
}

/** A short spoken summary of the current screen for assistive tech. */
function describe(run) {
  if (run.screen === 'combat' && game.combat) {
    const foes = game.combat.enemies.filter((e) => e.alive).map((e) => `${e.name} ${e.hp}`).join(', ');
    return `Fight. Health ${run.hp}. Energy ${game.combat.energy}. Hand ${game.combat.hand.length}. Foes: ${foes}.`;
  }
  if (run.screen === 'map') return `Map. Floor ${run.floor} of ${run.map.floorCount - 1}. Health ${run.hp}. Choose a room.`;
  return `Ember Depths. ${run.screen}.`;
}

/** Paints whatever the game (or a staged shot) currently is. */
function paintScene(run, scene) {
  const v = viewOf(canvas);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a0503';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  switch (run.screen) {
    case 'title': drawTitleScreen(ctx, run, scene.t); break;
    case 'combat': drawCombatScreen(ctx, run, scene.combat, scene.hover, scene.t); break;
    case 'map': drawMapScreen(ctx, run, scene.hover.node, scene.t); break;
    case 'choice': drawChoiceScreen(ctx, run, scene.choice, scene.hover.choice, scene.t); break;
    case 'vent': drawPlaceScreen(ctx, run, 'vent', ventButtons(run), scene.hover.button); break;
    case 'market': drawPlaceScreen(ctx, run, 'market', marketButtons(run), scene.hover.button); break;
    case 'over': drawOverScreen(ctx, run); break;
    default: drawTitleScreen(ctx, run, scene.t);
  }
}

/** Paints one frame of the live game. */
function render() {
  paintScene(game.run, { combat: game.combat, choice: game.choice, hover: game.hover, t: game.t });
}

/** Starts a fresh run at the map's first row. */
function startRun(runSeed) {
  game.run = newRun(runSeed);
  game.combat = null; game.choice = null; game.market = null;
  game.run.screen = 'map';
  game.hover = { card: -1, enemy: -1, end: false, node: null, choice: -1, button: null };
}

// ---- boot --------------------------------------------------------------------------------------

if (shotName) {
  const shot = stageShot(shotName === 'play' ? 'combat' : shotName, seed);
  game.run = shot.run;
  game.combat = shot.combat ?? null;
  game.choice = shot.choice ?? null;
  game.market = shot.market ?? null;
  game.t = shot.t ?? 1;
  game.shotHover = shot.hover
    ? { node: shot.hover, card: -1, enemy: -1, end: false, choice: -1, button: null }
    : { card: -1, enemy: -1, end: false, node: null, choice: -1, button: null };
  if (game.combat) for (let i = 0; i < 3; i += 1) stepCombat(game.combat, 1 / 60);
  let frames = 0;
  const paintShot = () => {
    paintScene(game.run, { combat: game.combat, choice: game.choice, hover: game.shotHover, t: game.t, market: game.market });
    frames += 1;
    if (frames < 6) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  resize();
  paintShot();
  statusLine.textContent = 'Screenshot scene staged.';
} else {
  startRun(seed);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
