// hud.js — the combat heads-up display: the energy orb, the End Turn button, the pile counters, the
// Delver's health and Block, the enemy row with their intent bubbles, and the hand along the bottom.
// It also answers where each of those pieces is, so input.js can hit-test a click on them.

import { LAYOUT, PALETTE, FONT, RULES } from './config.js';
import { drawCard, drawButton, drawIntent, drawCreature, text, roundRect, meter, sigil, font } from './render.js';
import { enemyAnchor, canPlay } from './combat.js';
import { costOf } from './cards.js';

/** The x a hand card sits at, for a row of n cards centred in the hand band. */
export function handCardX(index, count) {
  const { card } = LAYOUT;
  const gap = card.gap;
  const total = count * card.w + (count - 1) * gap;
  const start = LAYOUT.handRow.x + (LAYOUT.handRow.w - total) / 2;
  return start + index * (card.w + gap);
}

/** Which hand card a playfield point is over, or -1. Cards fan up as they are hovered. */
export function handHit(px, py, count) {
  for (let i = 0; i < count; i += 1) {
    const x = handCardX(i, count);
    const y = LAYOUT.handRow.y - 14;
    if (px >= x && px <= x + LAYOUT.card.w && py >= y && py <= y + LAYOUT.card.h + 20) return i;
  }
  return -1;
}

/** Which enemy a playfield point is over, or -1. */
export function enemyHit(combat, px, py) {
  for (let i = 0; i < combat.enemies.length; i += 1) {
    const a = enemyAnchor(combat, i);
    const dx = px - a.x; const dy = py - a.y;
    if (dx * dx + dy * dy <= 86 * 86) return i;
  }
  return -1;
}

/** True when a point is over the End Turn button. */
export function endTurnHit(px, py) {
  const b = LAYOUT.endTurn;
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

/** The energy orb: a molten circle with the energy left, and the per-turn cap beside it. */
function drawEnergy(ctx, combat) {
  const { cx, cy, r } = LAYOUT.energyOrb;
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r);
  grad.addColorStop(0, PALETTE.emberHot); grad.addColorStop(1, PALETTE.emberDeep);
  ctx.shadowColor = PALETTE.ember; ctx.shadowBlur = 26;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, String(combat.energy), cx, cy + 2, { size: 40, align: 'center', baseline: 'middle', weight: '800', color: '#1a0d06' });
  text(ctx, 'ENERGY', cx, cy + r + 20, { size: FONT.tiny, align: 'center', color: PALETTE.inkDim, weight: '700' });
}

/** The two small counters for the draw and discard piles. */
function drawPiles(ctx, combat) {
  const { x, y } = LAYOUT.deckCounters;
  text(ctx, `DRAW ${combat.draw.length}`, x, y, { size: FONT.small, weight: '700', color: PALETTE.inkDim });
  text(ctx, `DISCARD ${combat.discard.length}`, x + 120, y, { size: FONT.small, weight: '700', color: PALETTE.inkDim });
  if (combat.exhaust.length > 0) text(ctx, `EXHAUST ${combat.exhaust.length}`, x + 270, y, { size: FONT.small, weight: '700', color: PALETTE.ash });
}

/** The Delver's little avatar, health meter, Block medal and status chips. */
function drawDelver(ctx, run, combat) {
  const zone = LAYOUT.playerZone;
  const cx = zone.x + 48; const cy = zone.y + 52;
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy - 14, 6, cx, cy, 38);
  grad.addColorStop(0, '#ffd9a3'); grad.addColorStop(1, PALETTE.emberDeep);
  ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
  ctx.restore();
  sigil(ctx, 'flame', cx, cy, 38, '#2a1206', 3);
  text(ctx, 'The Delver', zone.x + 96, zone.y + 34, { size: FONT.body, weight: '700', color: PALETTE.ink });
  meter(ctx, zone.x + 96, zone.y + 46, 320, 24, run.hp / run.maxHp, PALETTE.blood, `${run.hp} / ${run.maxHp}`);
  if (combat.block > 0) {
    ctx.save();
    roundRect(ctx, zone.x + 440, zone.y + 38, 66, 44, 10); ctx.fillStyle = 'rgba(127,182,214,0.18)'; ctx.fill();
    ctx.strokeStyle = PALETTE.guard; ctx.lineWidth = 2.4; roundRect(ctx, zone.x + 440, zone.y + 38, 66, 44, 10); ctx.stroke();
    ctx.restore();
    sigil(ctx, 'shield', zone.x + 460, zone.y + 54, 22, PALETTE.guard, 2.4);
    text(ctx, String(combat.block), zone.x + 486, zone.y + 60, { size: FONT.body, align: 'center', weight: '800', color: PALETTE.guard });
  }
  const chips = [];
  if (combat.strength > 0) chips.push([`STR +${combat.strength}`, PALETTE.gain]);
  if (combat.status.vulnerable > 0) chips.push([`VULN ${combat.status.vulnerable}`, PALETTE.violet]);
  if (combat.status.weak > 0) chips.push([`WEAK ${combat.status.weak}`, PALETTE.ash]);
  let chipX = zone.x + 526;
  for (const [label, color] of chips) {
    ctx.save(); roundRect(ctx, chipX, zone.y + 44, 92, 30, 8); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; roundRect(ctx, chipX, zone.y + 44, 92, 30, 8); ctx.stroke(); ctx.restore();
    text(ctx, label, chipX + 46, zone.y + 60, { size: FONT.tiny, align: 'center', baseline: 'middle', weight: '700', color });
    chipX += 100;
  }
}

/** The enemy row: each creature with its intent bubble and hit test colour. */
function drawEnemies(ctx, combat, hoverEnemy, selected) {
  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    const a = enemyAnchor(combat, i);
    if (!enemy.alive) {
      ctx.save(); ctx.globalAlpha = 0.35;
      drawCreature(ctx, enemy, a.x, a.y, 0.9, enemy.bob);
      text(ctx, 'fallen', a.x, a.y, { size: FONT.body, align: 'center', baseline: 'middle', color: PALETTE.ash, weight: '700' });
      ctx.restore();
      continue;
    }
    const ring = selected === i ? PALETTE.gold : hoverEnemy === i ? PALETTE.emberHot : null;
    if (ring) {
      ctx.save(); ctx.beginPath(); ctx.arc(a.x, a.y, 74, 0, Math.PI * 2);
      ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.stroke(); ctx.restore();
    }
    drawIntent(ctx, enemy.intent, a.x, a.y - 96);
    drawCreature(ctx, enemy, a.x, a.y, 1, enemy.bob);
    if (enemy.status.burn > 0) {
      ctx.save(); roundRect(ctx, a.x - 76, a.y + 44, 44, 24, 8); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
      ctx.strokeStyle = PALETTE.ember; ctx.lineWidth = 1.6; roundRect(ctx, a.x - 76, a.y + 44, 44, 24, 8); ctx.stroke(); ctx.restore();
      text(ctx, `\u25B2${enemy.status.burn}`, a.x - 54, a.y + 56, { size: FONT.small, align: 'center', baseline: 'middle', weight: '700', color: PALETTE.emberHot });
    }
  }
}

/** The hand row, drawn last so a hovered card lifts over its neighbours. */
function drawHand(ctx, combat, hover, selectedIndex) {
  const count = combat.hand.length;
  for (let i = 0; i < count; i += 1) {
    const card = combat.hand[i];
    const x = handCardX(i, count);
    const y = LAYOUT.handRow.y;
    drawCard(ctx, card, x, y, LAYOUT.card.w, LAYOUT.card.h, {
      hover: hover === i, dim: !canPlay(combat, i), affordable: costOf(card) <= combat.energy,
    });
    if (selectedIndex === i) {
      ctx.save(); roundRect(ctx, x - 4, y - 4, LAYOUT.card.w + 8, LAYOUT.card.h + 8, 14);
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
  }
}

/** The turn banner and the End Turn button. */
function drawTurnBar(ctx, combat, hoverEnd) {
  const label = combat.phase === 'won' ? 'Foes Down' : combat.phase === 'lost' ? 'You Have Fallen'
    : combat.turn === 'player' ? `Your Turn ${combat.turnCount}` : 'Foes Act';
  text(ctx, label, LAYOUT.endTurn.x + LAYOUT.endTurn.w / 2, LAYOUT.endTurn.y - 26, { size: FONT.heading, align: 'center', weight: '800', color: combat.turn === 'player' ? PALETTE.ember : PALETTE.ash });
  drawButton(ctx, LAYOUT.endTurn.x, LAYOUT.endTurn.y, LAYOUT.endTurn.w, LAYOUT.endTurn.h, combat.turn === 'player' ? 'End Turn' : '\u2026', { hover: hoverEnd, size: 26 });
}

/** Paints the whole combat HUD into the playfield. */
export function drawCombatHud(ctx, combat, hover) {
  drawEnemies(ctx, combat, hover.enemy, combat.selected);
  drawDelver(ctx, combat.run, combat);
  drawHand(ctx, combat, hover.card, -1);
  drawEnergy(ctx, combat);
  drawPiles(ctx, combat);
  drawTurnBar(ctx, combat, hover.end);
}
