// screen_combat.js — the fight screen: the arena backdrop, the enemies and the Delver (drawn by
// hud.js), the road panel down the right so the whole climb stays visible, and the floating numbers
// and sparks that make a hit land. It reads a combat and paints it; the rules live in combat.js.

import { FIELD, LAYOUT, PALETTE, FONT, ROOM } from './config.js';
import { text, panel, roundRect } from './render.js';
import { drawCombatHud } from './hud.js';
import { drawRoad } from './road.js';
import { reachableNodes } from './map.js';

/** A fixed scatter of drifting embers for the backdrop, so the render is deterministic. */
const EMBERS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 137.5) % FIELD.width,
  y: (i * 89.7) % FIELD.height,
  r: 1 + (i % 3) * 0.9,
  speed: 8 + (i % 5) * 5,
  phase: i * 0.7,
}));

/** The dark mine with a warm floor glow and slow-rising embers. `t` is seconds for the drift. */
function drawArena(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#160b06');
  grad.addColorStop(0.6, '#0b0503');
  grad.addColorStop(1, '#1a0c05');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const floor = ctx.createRadialGradient(430, 560, 40, 430, 560, 940);
  floor.addColorStop(0, 'rgba(255,110,40,0.22)');
  floor.addColorStop(0.6, 'rgba(255,110,40,0.08)');
  floor.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const ember of EMBERS) {
    const y = (ember.y - t * ember.speed) % FIELD.height;
    const yy = y < 0 ? y + FIELD.height : y;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + ember.phase);
    ctx.beginPath(); ctx.arc(ember.x, yy, ember.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.emberHot; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The floating numbers and sparks pushed by combat.js. */
function drawEffects(ctx, effects) {
  for (const s of effects.sparks) {
    const a = s.life / s.max;
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(s.x, s.y, 2 + a * 2, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${s.hue} 90% 62%)`; ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const n of effects.numbers) {
    const a = Math.max(0, n.life / n.max);
    const color = n.kind === 'damage' ? PALETTE.emberHot : n.kind === 'hurt' ? PALETTE.blood
      : n.kind === 'block' ? PALETTE.guard : n.kind === 'heal' ? PALETTE.gain : n.kind === 'buff' ? PALETTE.gold : PALETTE.ember;
    ctx.globalAlpha = a;
    text(ctx, n.text, n.x, n.y, { size: n.big ? 40 : 26, align: 'center', baseline: 'middle', weight: '800', color, shadow: '#000', blur: 8 });
  }
  ctx.globalAlpha = 1;
}

/** The road panel down the right: the whole map, compact, with the player's place lit. */
function drawRoadPanel(ctx, run) {
  const rect = LAYOUT.sideMap;
  panel(ctx, rect.x, rect.y, rect.w, rect.h, { r: 16, top: '#20130b', bottom: '#0d0604' });
  text(ctx, 'THE ROAD', rect.x + rect.w / 2, rect.y + 26, { size: FONT.small, align: 'center', weight: '800', color: PALETTE.gold });
  const inner = { x: rect.x + 26, y: rect.y + 40, w: rect.w - 52, h: rect.h - 76 };
  const next = reachableNodes(run.map, run.currentId).map((n) => n.id);
  drawRoad(ctx, run.map, inner, { currentId: run.currentId, visited: run.visited, reachable: next }, null, true);
  text(ctx, `Floor ${run.floor} / ${run.map.floorCount - 1}`, rect.x + rect.w / 2, rect.y + rect.h - 18, { size: FONT.tiny, align: 'center', color: PALETTE.inkDim });
}

/** The victory / defeat overlay over a finished fight, with how to go on. */
function drawOutcomeOverlay(ctx, combat) {
  const won = combat.phase === 'won';
  ctx.save();
  ctx.fillStyle = 'rgba(6,3,2,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();
  const w = 620; const h = 220; const x = (FIELD.width - w) / 2; const y = 220;
  panel(ctx, x, y, w, h, { r: 18 });
  text(ctx, won ? 'The Foes Fall' : 'You Have Fallen', x + w / 2, y + 62, { size: 46, align: 'center', weight: '800', color: won ? PALETTE.gold : PALETTE.blood });
  text(ctx, won ? 'Claim what the depths give up.' : 'The depths close over you. The run ends here.',
    x + w / 2, y + 108, { size: FONT.body, align: 'center', color: PALETTE.inkDim });
  ctx.save();
  roundRect(ctx, x + w / 2 - 140, y + 140, 280, 58, 12);
  ctx.fillStyle = won ? PALETTE.ember : '#3a1a12'; ctx.fill();
  ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 2.4; roundRect(ctx, x + w / 2 - 140, y + 140, 280, 58, 12); ctx.stroke();
  ctx.restore();
  text(ctx, won ? 'Claim Reward' : 'See the Fall', x + w / 2, y + 170, { size: 26, align: 'center', baseline: 'middle', weight: '800', color: PALETTE.ink });
  text(ctx, 'Press Space', x + w / 2, y + h - 12, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
}

/** Paints the fight screen. `t` drives the ember drift and `hover` the pointer highlights. */
export function drawCombatScreen(ctx, run, combat, hover, t) {
  drawArena(ctx, t);
  const roomName = run.currentId ? run.map.byId.get(run.currentId) : null;
  const title = roomName && roomName.kind === ROOM.BOSS ? "The Warden's Chamber" : 'Ember Depths';
  text(ctx, title, 40, 54, { size: FONT.heading, weight: '800', color: PALETTE.ember });
  text(ctx, `Floor ${run.floor} \u00b7 Cinders ${run.gold}`, 42, 80, { size: FONT.small, color: PALETTE.inkDim });
  drawCombatHud(ctx, combat, hover);
  drawRoadPanel(ctx, run);
  drawEffects(ctx, combat.effects);
  if (combat.phase !== 'fight') drawOutcomeOverlay(ctx, combat);
}
