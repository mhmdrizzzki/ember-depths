// state.js — the run: who the Delver is, the deck they carry, the road they walk and where they are on
// it. The run is one plain object (created by newRun) that the screens mutate; combat.js builds a
// fight from it and writes its result back. No drawing and no browser in here.

import { RULES } from './config.js';
import { STARTER_DECK, makeCard } from './cards.js';
import { createRandom } from './rng.js';
import { generateMap } from './map.js';

/** A fresh run: a Delver at the mouth of the depths with the starter deck and a fresh road. */
export function newRun(seed) {
  const random = createRandom(seed);
  return {
    seed,
    random,
    hp: RULES.startingHp,
    maxHp: RULES.startingHp,
    gold: RULES.startingGold,
    deck: STARTER_DECK.map(makeCard),
    map: generateMap(random),
    currentId: null,
    visited: [],
    floor: 0,
    screen: 'title',
    message: '',
    runOver: false,
    won: false,
    // What a run accumulates for the summary screen.
    kills: 0,
    fights: 0,
    cardsPlayed: 0,
  };
}

/** Adds a card instance to the deck. */
export function addCardToDeck(run, card) {
  run.deck.push(card);
}

/** Removes one card from the deck by index (a market purge returns it). */
export function removeCardFromDeck(run, index) {
  if (index < 0 || index >= run.deck.length) return;
  run.deck.splice(index, 1);
}

/** Forges a card: the Forged line replaces its base line for the rest of the run. */
export function forgeCard(run, index) {
  const card = run.deck[index];
  if (card) card.forged = true;
}

/** Every deck index that is not yet Forged, for the Vent and market forge screens. */
export function forgeableIndices(run) {
  return run.deck.map((_, i) => i).filter((i) => !run.deck[i].forged);
}

/** Moves to a room: records it visited and sets the player's place on the road. */
export function enterNode(run, node) {
  run.currentId = node.id;
  run.visited.push(node.id);
  run.floor = node.floor;
}

/** Ends the run. `won` true is a victory at the Warden's chamber; false is falling in the depths. */
export function endRun(run, won, message) {
  run.runOver = true;
  run.won = won;
  run.screen = 'over';
  run.message = message;
}
