// screen_map.js — the map screen between rooms: the road, the room under the pointer and its promise,
// the Delver's standing, and the button that enters the chosen room. The map itself is drawn by road.js.

import { FIELD, LAYOUT, PALETTE, FONT, ROOM } from './config.js';
import { text, panel, roundRect, font } from './render.js';
import { drawRoad, nodeCenter, roomColor, drawRoomGlyph } from './road.js';
import { reachableNodes, describeRoom } from './map.js';
import { ROOM_LABEL } from './config.js';

/** Picks the map node a playfield point is over, or null. */
export function mapHit(run, px, py) {
  const rect = { x: 120, y: 150, w: 720, h: 500 };
  for (const node of run.map.byId.values()) {
    const c = nodeCenter(run.map, node, rect);
    if ((px - c.x) ** 2 + (py - c.y) ** 2 <= 40 * 40) return node;
  }
  return null;
}

/** True when a point is over the Enter button. */
export function enterHit(px, py) {
  return px >= 940 && px <= 1190 && py >= 560 && py <= 620;
}

/** The right-hand panel: what the hovered (or next) room is, and the Delver's status. */
function drawInfoPanel(ctx, run, hovered) {
  const x = 900; const y = 150; const w = 320; const h = 470;
  panel(ctx, x, y, w, h, { r: 16 });
  text(ctx, 'THE DELVER', x + 24, y + 40, { size: FONT.small, weight: '800', color: PALETTE.gold });
  text(ctx, `Health  ${run.hp} / ${run.maxHp}`, x + 24, y + 72, { size: FONT.body, color: PALETTE.ink });
  text(ctx, `Cinders ${run.gold}`, x + 24, y + 100, { size: FONT.body, color: PALETTE.ink });
  text(ctx, `Deck    ${run.deck.length} cards`, x + 24, y + 128, { size: FONT.body, color: PALETTE.ink });
  text(ctx, `Fights  ${run.fights}  \u00b7  Slain ${run.kills}`, x + 24, y + 156, { size: FONT.body, color: PALETTE.inkDim });
  ctx.save();
  ctx.strokeStyle = 'rgba(140,110,90,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 20, y + 180); ctx.lineTo(x + w - 20, y + 180); ctx.stroke();
  ctx.restore();
  if (hovered) {
    const color = roomColor(hovered.kind);
    drawRoomGlyph(ctx, hovered.kind, x + 40, y + 216, color);
    text(ctx, ROOM_LABEL[hovered.kind], x + 62, y + 224, { size: FONT.heading, weight: '800', color });
    wrapText(ctx, describeRoom(hovered), x + 24, y + 268, w - 48, FONT.body, PALETTE.inkDim);
  } else {
    text(ctx, 'Hover a room to read it.', x + 24, y + 220, { size: FONT.body, color: PALETTE.inkDim });
  }
  text(ctx, 'Click a lit room to travel', x + w / 2, y + h - 30, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
}

function wrapText(ctx, value, x, y, width, size, color) {
  ctx.save();
  ctx.font = font(size);
  const words = String(value).split(' ');
  let line = '';
  let ty = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > width) { text(ctx, line, x, ty, { size, color }); line = word; ty += size + 5; }
    else line = trial;
  }
  if (line) text(ctx, line, x, ty, { size, color });
  ctx.restore();
}

/** Paints the map screen. `hovered` is the node under the pointer, or null. */
export function drawMapScreen(ctx, run, hovered, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#140b06'); grad.addColorStop(1, '#0a0503');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'Ember Depths', 40, 58, { size: FONT.title, weight: '800', color: PALETTE.ember, shadow: PALETTE.emberDeep, blur: 18 });
  text(ctx, 'Choose the next room on the road to the Warden', 44, 90, { size: FONT.body, color: PALETTE.inkDim });

  // The hero banner along the bottom-left, echoing the fight screen's Delver.
  ctx.save();
  ctx.beginPath(); ctx.arc(96, 560, 34, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(96, 546, 8, 96, 560, 34);
  g.addColorStop(0, '#ffd9a3'); g.addColorStop(1, PALETTE.emberDeep);
  ctx.fillStyle = g; ctx.fill(); ctx.restore();

  const rect = { x: 120, y: 150, w: 720, h: 500 };
  const reach = reachableNodes(run.map, run.currentId).map((n) => n.id);
  drawRoad(ctx, run.map, rect, { currentId: run.currentId, visited: run.visited, reachable: reach }, hovered ? hovered.id : null, false);
  drawInfoPanel(ctx, run, hovered);
}
