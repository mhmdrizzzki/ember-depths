// config.js — every tuning number, colour and layout rectangle for Ember Depths, in one place.
// The playfield is a fixed 1280x720 logical area; render scales it to the window, so no rule below
// depends on the screen size. Nothing here draws or simulates; it is read by every other module.

/** The logical playfield. Everything is authored against this and scaled to fit the window. */
export const FIELD = { width: 1280, height: 720 };

/** The fixed simulation step, in seconds: floating damage numbers advance at 60 Hz. */
export const STEP = 1 / 60;

/** Fonts are drawn on the canvas with the system stack, so the game loads no font file. */
export const FONT = {
  family: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
  title: 68,
  heading: 30,
  body: 19,
  small: 15,
  tiny: 13,
  card: 17,
};

/** The ember palette: a cold dark mine lit by molten orange and ash. */
export const PALETTE = {
  bg: '#0a0503',
  bgDeep: '#140a06',
  panel: '#1d1108',
  panelEdge: '#5a3520',
  ink: '#f6e9dc',
  inkDim: '#b39a86',
  ember: '#ff7a2f',
  emberHot: '#ffb455',
  emberDeep: '#a83a12',
  gold: '#ffd27a',
  blood: '#e2453a',
  ash: '#8d8579',
  guard: '#7fb6d6',
  gain: '#8fdc7a',
  violet: '#b483e6',
  shadow: 'rgba(0,0,0,0.55)',
};

/** Deckbuilding rules that shape a run. */
export const RULES = {
  handSize: 5,
  energyPerTurn: 3,
  startingHp: 72,
  startingGold: 55,
  drawPerTurn: 5,
  maxHand: 10,
  restHeal: 0.3,
  burnTick: 2,        // damage per Burn stack at the end of the owner's turn
  vulnerable: 1.5,    // a vulnerable target takes this much damage
  weak: 0.75,         // a weakened attacker deals this fraction
  cardRewardChoices: 3,
};

/** Rectangles the combat and map screens draw into, in playfield units. */
export const LAYOUT = {
  enemyZone: { x: 60, y: 120, w: 900, h: 230 },
  playerZone: { x: 60, y: 372, w: 900, h: 104 },
  handRow: { x: 196, y: 476, w: 812, h: 224 },
  energyOrb: { cx: 96, cy: 604, r: 44 },
  deckCounters: { x: 28, y: 694 },
  sideMap: { x: 1020, y: 96, w: 236, h: 444 },
  endTurn: { x: 1020, y: 580, w: 236, h: 62 },
  card: { w: 150, h: 220, gap: 13 },
  mapNode: { r: 26 },
};

/** Room kinds on the map, with the short label and colour the map screen draws. */
export const ROOM = {
  EMBER: 'ember',
  ELITE: 'elite',
  VENT: 'vent',
  MARKET: 'market',
  HOARD: 'hoard',
  BOSS: 'boss',
};

export const ROOM_LABEL = {
  [ROOM.EMBER]: 'Ember',
  [ROOM.ELITE]: 'Elite',
  [ROOM.VENT]: 'Vent',
  [ROOM.MARKET]: 'Market',
  [ROOM.HOARD]: 'Hoard',
  [ROOM.BOSS]: 'Warden',
};
