// screen_places.js — the rooms that are not a fight: the title, a Vent (rest or forge), a Cinder
// Market (buy, purge, salve) and the run's end screen. Each room exposes the buttons it draws as a
// list, so input.js can test a click on exactly the buttons that are shown.

import { FIELD, PALETTE, FONT, RULES } from './config.js';
import { text, panel, drawButton, roundRect, drawCard, sigil } from './render.js';

const BTN = { w: 300, h: 64, gap: 18 };

/** The vertical stack of buttons a place room draws; returns [{id, label, sub, rect, enabled}]. */
function stacked(ids, ix, startY) {
  return ids.map((entry, i) => ({ ...entry, rect: { x: ix, y: startY + i * (BTN.h + BTN.gap), w: BTN.w, h: BTN.h } }));
}

/** The buttons a Vent offers: rest to mend, forge a card, or leave. */
export function ventButtons(run) {
  return stacked([
    { id: 'rest', label: 'Rest at the Vent', sub: 'Mend 30% of your health', enabled: run.hp < run.maxHp },
    { id: 'forge', label: 'Forge a Card', sub: 'Make one card stronger', enabled: run.deck.some((c) => !c.forged) },
    { id: 'leave', label: 'Move On', sub: 'Leave the vent untouched', enabled: true },
  ], 120, 250);
}

/** The buttons a Cinder Market offers, beside its three stock cards. */
export function marketButtons(run) {
  return stacked([
    { id: 'purge', label: 'Purge a Card', sub: 'Remove one card (60 Cinders)', enabled: run.gold >= 60 && run.deck.length > 4 },
    { id: 'salve', label: 'Buy a Salve', sub: 'Mend 14 health (40 Cinders)', enabled: run.gold >= 40 && run.hp < run.maxHp },
    { id: 'leave', label: 'Leave the Market', sub: 'Walk on with your Cinders', enabled: true },
  ], 120, 452);
}

/** The three stock cards a Cinder Market offers, with where each is drawn and whether it is sold. */
export function marketStock(run) {
  const market = run.market;
  if (!market) return [];
  const out = [];
  for (let i = 0; i < market.stock.length; i += 1) {
    const rect = { x: 620 + i * 176, y: 250, w: 158, h: 230 };
    out.push({ index: i, card: market.stock[i].card, price: market.stock[i].price, rect });
  }
  return out;
}

/** Draws the title screen. `t` is seconds, for the ember pulse behind the name. */
export function drawTitleScreen(ctx, run, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#1a0c05'); grad.addColorStop(0.55, '#0a0503'); grad.addColorStop(1, '#200e06');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 197.3) % FIELD.width;
    const y = (FIELD.height - ((i * 131.7 + t * (30 + (i % 4) * 20)) % FIELD.height));
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 2 + i);
    ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2); ctx.fillStyle = PALETTE.emberHot; ctx.fill();
  }
  ctx.globalAlpha = 1;
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.5);
  text(ctx, 'EMBER DEPTHS', FIELD.width / 2, 240, { size: 84, align: 'center', weight: '800', color: PALETTE.ember, shadow: PALETTE.emberDeep, blur: 24 + pulse * 20 });
  text(ctx, 'A roguelike deckbuilder in a dying mine', FIELD.width / 2, 300, { size: FONT.heading, align: 'center', color: PALETTE.inkDim });
  sigil(ctx, 'flame', FIELD.width / 2, 400, 96, `rgba(255,150,60,${0.5 + pulse * 0.5})`, 6);
  drawButton(ctx, FIELD.width / 2 - 170, 500, 340, 74, 'Descend', { hover: true, size: 34 });
  text(ctx, 'Play cards with energy \u00b7 read each foe\u2019s intent \u00b7 climb to the Warden', FIELD.width / 2, 610, { size: FONT.body, align: 'center', color: PALETTE.inkDim });
  text(ctx, 'Click or press Space to begin', FIELD.width / 2, 662, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
}

/** Draws a place room (Vent or Market): a title, a picture, its buttons and its aside. */
export function drawPlaceScreen(ctx, run, kind, buttons, hoverId) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#140b06'); grad.addColorStop(1, '#0a0503');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const isVent = kind === 'vent';
  text(ctx, isVent ? 'A Cool Vent' : 'The Cinder Market', 120, 110, { size: 56, weight: '800', color: isVent ? PALETTE.guard : PALETTE.gold, shadow: '#000', blur: 12 });
  text(ctx, isVent ? 'A breath of clear air before the climb goes on.' : 'A trader of embers barters in the dark.', 122, 148, { size: FONT.body, color: PALETTE.inkDim });
  // A simple emblem for the room.
  ctx.save();
  ctx.beginPath(); ctx.arc(340, 300, 110, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(340, 260, 20, 340, 300, 110);
  g.addColorStop(0, isVent ? '#9fd6f0' : '#ffe0a3'); g.addColorStop(1, isVent ? '#1c3a4a' : '#5a3a12');
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  sigil(ctx, isVent ? 'shield' : 'rune', 340, 300, 110, 'rgba(12,7,4,0.8)', 7);
  text(ctx, `Health ${run.hp} / ${run.maxHp}`, 340, 448, { size: FONT.body, align: 'center', weight: '700', color: PALETTE.ink });
  text(ctx, `Cinders ${run.gold}`, 340, 480, { size: FONT.body, align: 'center', weight: '700', color: PALETTE.gold });
  text(ctx, `Deck ${run.deck.length} cards`, 340, 512, { size: FONT.body, align: 'center', color: PALETTE.inkDim });
  for (const button of buttons) {
    const r = button.rect;
    const hover = hoverId === button.id;
    drawButton(ctx, r.x, r.y, r.w, r.h, button.label, { hover: hover && button.enabled, size: 24 });
    if (!button.enabled) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#0a0503'; roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.restore(); }
    text(ctx, button.sub, r.x + 16, r.y + r.h + 16, { size: FONT.small, color: PALETTE.inkDim });
  }
  if (kind === 'market') {
    text(ctx, 'ON OFFER', 700, 224, { size: FONT.small, weight: '800', color: PALETTE.gold });
    for (const entry of marketStock(run)) {
      const sold = run.gold < entry.price;
      drawCard(ctx, entry.card, entry.rect.x, entry.rect.y, entry.rect.w, entry.rect.h, { dim: sold });
      ctx.save();
      roundRect(ctx, entry.rect.x + entry.rect.w / 2 - 46, entry.rect.y + entry.rect.h - 34, 92, 30, 8);
      ctx.fillStyle = sold ? 'rgba(120,90,70,0.9)' : 'rgba(255,210,122,0.92)'; ctx.fill(); ctx.restore();
      text(ctx, `${entry.price} \u00b7 buy`, entry.rect.x + entry.rect.w / 2, entry.rect.y + entry.rect.h - 19, { size: FONT.small, align: 'center', baseline: 'middle', weight: '800', color: '#1a0d06' });
    }
    text(ctx, 'Click an offered card to buy it.', 700, 520, { size: FONT.small, color: PALETTE.inkDim });
  }
}

/** The run's end screen: whether the Warden fell and a tally of the run. */
export function drawOverScreen(ctx, run) {
  const won = run.won;
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, won ? '#2a1706' : '#1a0605'); grad.addColorStop(1, '#0a0503');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, won ? 'THE WARDEN FALLS' : 'THE DEPTHS TAKE YOU', FIELD.width / 2, 200, { size: 76, align: 'center', weight: '800', color: won ? PALETTE.gold : PALETTE.blood, shadow: '#000', blur: 20 });
  text(ctx, run.message, FIELD.width / 2, 262, { size: FONT.heading, align: 'center', color: PALETTE.inkDim });
  // The tally.
  const rows = [
    ['Floors climbed', run.floor],
    ['Fights won', run.kills],
    ['Cards played', run.cardsPlayed],
    ['Deck size', run.deck.length],
    ['Cinders left', run.gold],
  ];
  let y = 340;
  for (const [label, value] of rows) {
    text(ctx, label, FIELD.width / 2 - 40, y, { size: FONT.heading, align: 'right', color: PALETTE.ink });
    text(ctx, String(value), FIELD.width / 2 + 40, y, { size: FONT.heading, align: 'left', weight: '800', color: PALETTE.emberHot });
    y += 44;
  }
  drawButton(ctx, FIELD.width / 2 - 160, 590, 320, 70, 'New Run', { hover: true, size: 30 });
  text(ctx, 'Press Space for a fresh seed', FIELD.width / 2, 692, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
}
