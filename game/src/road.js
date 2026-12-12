// road.js — drawing the map of rooms, both as the big map screen and as the compact road shown
// beside a fight. Layout puts the start at the bottom and the Warden's chamber at the top, so the
// road reads as a climb. It draws nodes and the links between them and nothing else.

import { LAYOUT, PALETTE, ROOM, ROOM_LABEL, FONT } from './config.js';
import { text, roundRect } from './render.js';

const LANES = 4;

/** The centre of a node inside a rectangle, from its floor and lane. */
export function nodeCenter(map, node, rect) {
  const rows = map.floorCount;
  const x = rect.x + ((node.lane + 0.5) / LANES) * rect.w;
  const y = rect.y + rect.h - ((node.floor + 0.5) / rows) * rect.h;
  return { x, y };
}

/** The colour a room kind is drawn in. */
export function roomColor(kind) {
  switch (kind) {
    case ROOM.EMBER: return PALETTE.ember;
    case ROOM.ELITE: return PALETTE.violet;
    case ROOM.VENT: return PALETTE.guard;
    case ROOM.MARKET: return PALETTE.gold;
    case ROOM.HOARD: return '#7ad0c0';
    case ROOM.BOSS: return PALETTE.blood;
    default: return PALETTE.ash;
  }
}

/** A tiny glyph marking a room kind at (cx, cy). */
export function drawRoomGlyph(ctx, kind, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const s = 8;
  if (kind === ROOM.EMBER) { ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s); ctx.lineTo(cx - s, cy + s); ctx.closePath(); ctx.fill(); }
  else if (kind === ROOM.ELITE) { ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s, cy); ctx.closePath(); ctx.fill(); }
  else if (kind === ROOM.VENT) { ctx.beginPath(); ctx.moveTo(cx - s, cy); ctx.lineTo(cx + s, cy); ctx.moveTo(cx, cy - s); ctx.lineTo(cx, cy + s); ctx.stroke(); }
  else if (kind === ROOM.MARKET) { ctx.beginPath(); ctx.arc(cx, cy, s * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.5); ctx.lineTo(cx, cy + s * 0.5); ctx.stroke(); }
  else if (kind === ROOM.HOARD) { roundRect(ctx, cx - s, cy - s * 0.7, s * 2, s * 1.6, 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, s * 0.35, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === ROOM.BOSS) { ctx.beginPath(); for (let i = 0; i < 6; i += 1) { const a = i / 6 * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s, cy + Math.sin(a) * s); } ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

/**
 * Draws the road into `rect`. `state` carries currentId, visited (ids) and reachable (ids); `hover`
 * is a node id under the pointer, or null. `compact` shrinks the labels for the side panel.
 */
export function drawRoad(ctx, map, rect, state, hover, compact = false) {
  const radius = compact ? 13 : LAYOUT.mapNode.r;
  // Links first, so nodes sit on top.
  ctx.save();
  for (const node of map.byId.values()) {
    const from = nodeCenter(map, node, rect);
    for (const toId of node.next) {
      const to = nodeCenter(map, map.byId.get(toId), rect);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = state.visited.includes(node.id) ? 'rgba(255,122,47,0.5)' : 'rgba(140,110,90,0.35)';
      ctx.lineWidth = compact ? 2 : 3; ctx.stroke();
    }
  }
  ctx.restore();
  for (const node of map.byId.values()) {
    const { x, y } = nodeCenter(map, node, rect);
    const color = roomColor(node.kind);
    const visited = state.visited.includes(node.id);
    const reachable = state.reachable.includes(node.id);
    const here = state.currentId === node.id;
    ctx.save();
    if (reachable || here) { ctx.shadowColor = color; ctx.shadowBlur = compact ? 12 : 22; }
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = visited ? 'rgba(30,18,12,0.9)' : reachable || here ? color : 'rgba(24,14,9,0.92)';
    ctx.fill();
    ctx.lineWidth = here ? 4 : 2.4;
    ctx.strokeStyle = visited ? 'rgba(140,110,90,0.6)' : color;
    ctx.stroke();
    ctx.restore();
    drawRoomGlyph(ctx, node.kind, x, y, visited ? 'rgba(150,120,100,0.7)' : '#120a06');
    if (!compact) {
      text(ctx, ROOM_LABEL[node.kind], x, y + radius + 16, { size: FONT.tiny, align: 'center', color: visited ? PALETTE.ash : PALETTE.inkDim });
    }
    if (hover === node.id && !compact) {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 2.4; ctx.setLineDash([6, 6]); ctx.stroke();
      ctx.restore();
    }
  }
}

export { LANES };
