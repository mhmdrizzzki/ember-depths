// map.js — the run's road: a branching map of rooms that ends a run.
// The map is generated from the run's seed as a stack of floors, each holding a few rooms at lanes,
// joined to the next floor's nearby lanes. It ends at the Warden's chamber: reaching it and winning
// ends the run in victory, and falling anywhere ends it in defeat. This module builds the road and
// answers "where may I go next"; it draws nothing.

import { ROOM } from './config.js';
import { chance, intBetween, pick, sample } from './rng.js';

const FLOORS = 15;
const LANES = 4;

/** The kind a room of this floor gets, before special floors override it. */
function rollKind(random, floor) {
  const roll = random();
  if (floor >= 1 && floor <= 2) return roll < 0.7 ? ROOM.EMBER : ROOM.VENT;
  if (roll < 0.54) return ROOM.EMBER;
  if (roll < 0.66) return ROOM.ELITE;
  if (roll < 0.78) return ROOM.VENT;
  if (roll < 0.9) return ROOM.MARKET;
  return ROOM.HOARD;
}

/** Builds the whole map for a run: a list of floors, each a list of nodes, with forward edges. */
export function generateMap(random) {
  const floors = [];
  for (let floor = 0; floor < FLOORS; floor += 1) {
    const count = floor === 0 ? 3 : floor === FLOORS - 1 ? 1 : intBetween(random, 2, LANES);
    const lanes = floor === FLOORS - 1 ? [Math.floor(LANES / 2)] : sample(random, [0, 1, 2, 3], count).sort((a, b) => a - b);
    const nodes = [];
    for (let i = 0; i < lanes.length; i += 1) {
      const kind = floor === 0 ? ROOM.EMBER : floor === FLOORS - 1 ? ROOM.BOSS : rollKind(random, floor);
      nodes.push({ id: `${floor}-${i}`, floor, lane: lanes[i], kind, next: [] });
    }
    floors.push(nodes);
  }

  // Join each floor to the next: a node reaches the next floor's rooms within one lane of it, and any
  // room with no parent is wired to the nearest one, so every room can be entered and none is orphaned.
  const byId = new Map();
  for (const nodes of floors) for (const node of nodes) byId.set(node.id, node);
  for (let floor = 0; floor < FLOORS - 1; floor += 1) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const reachable = above.filter((n) => Math.abs(n.lane - node.lane) <= 1);
      const picks = reachable.length > 0 ? reachable : [above[Math.floor(above.length / 2)]];
      const chosen = reachable.length > 1 && chance(random, 0.45) ? sample(random, picks, 2) : picks.slice(0, 1);
      for (const target of chosen) if (!node.next.includes(target.id)) node.next.push(target.id);
    }
    for (const node of above) {
      const hasParent = here.some((n) => n.next.includes(node.id));
      if (!hasParent) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.lane - node.lane) - Math.abs(b.lane - node.lane))[0];
        nearest.next.push(node.id);
      }
    }
  }

  return {
    floors,
    byId,
    floorCount: FLOORS,
    startIds: floors[0].map((n) => n.id),
    bossId: floors[FLOORS - 1][0].id,
  };
}

/** Every room the player may enter from where they stand: the start row, or a current room's exits. */
export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0];
  const node = map.byId.get(currentId);
  if (!node) return [];
  return node.next.map((id) => map.byId.get(id)).filter(Boolean);
}

/** The room kind at a floor's centre, for the compact road drawn beside a fight. */
export function bossNode(map) {
  return map.byId.get(map.bossId);
}

/** A one-line description of a room, shown when the player hovers it on the map. */
export function describeRoom(node) {
  switch (node.kind) {
    case ROOM.EMBER: return 'A nest of ember creatures. Fight for a card reward.';
    case ROOM.ELITE: return 'An elite guardian. Harder, and rewards a Forged card.';
    case ROOM.VENT: return 'A cool vent. Rest to mend, or forge a card stronger.';
    case ROOM.MARKET: return 'A cinder market. Spend Cinders on cards, a purge, or a salve.';
    case ROOM.HOARD: return 'A sealed hoard. Cinders, and a card to take.';
    case ROOM.BOSS: return 'The Warden\'s chamber. Win to end the run in victory.';
    default: return '';
  }
}
