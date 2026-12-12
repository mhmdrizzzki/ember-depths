// screen_choice.js — the one "choose a card" screen used everywhere it comes up: a battle's card
// reward, a hoard's pick, a Vent's forge, a market's buy or purge. The choice object says what the
// options are and what picking one means; the caller (main.js) applies the picked effect.

import { FIELD, LAYOUT, PALETTE, FONT } from './config.js';
import { text, panel, drawCard, drawButton, roundRect } from './render.js';

const CARD_W = 190;
const CARD_H = 264;

/** The x of choice option i of n, centred. */
export function choiceX(i, n) {
  const gap = 26;
  const total = n * CARD_W + (n - 1) * gap;
  const start = (FIELD.width - total) / 2;
  return start + i * (CARD_W + gap);
}

const CHOICE_Y = 210;

/** Which option a playfield point is over, or -1. */
export function choiceHit(choice, px, py) {
  const n = choice.options.length;
  for (let i = 0; i < n; i += 1) {
    const x = choiceX(i, n);
    if (px >= x && px <= x + CARD_W && py >= CHOICE_Y && py <= CHOICE_Y + CARD_H) return i;
  }
  return -1;
}

/** True when a point is over the skip button. */
export function skipHit(px, py) {
  return px >= FIELD.width / 2 - 90 && px <= FIELD.width / 2 + 90 && py >= 540 && py <= 592;
}

/** Paints the choice screen. `hover` is the option index under the pointer, or -1. */
export function drawChoiceScreen(ctx, run, choice, hover, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#160b06'); grad.addColorStop(1, '#0a0503');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, choice.title, FIELD.width / 2, 96, { size: 44, align: 'center', weight: '800', color: PALETTE.ember, shadow: PALETTE.emberDeep, blur: 16 });
  text(ctx, choice.subtitle, FIELD.width / 2, 136, { size: FONT.body, align: 'center', color: PALETTE.inkDim });
  const n = choice.options.length;
  for (let i = 0; i < n; i += 1) {
    const option = choice.options[i];
    const x = choiceX(i, n);
    drawCard(ctx, option.card, x, CHOICE_Y, CARD_W, CARD_H, { hover: hover === i });
    if (option.price !== undefined) {
      ctx.save();
      roundRect(ctx, x + CARD_W / 2 - 42, CHOICE_Y + CARD_H - 34, 84, 30, 8);
      ctx.fillStyle = run.gold >= option.price ? 'rgba(255,210,122,0.9)' : 'rgba(120,90,70,0.9)';
      ctx.fill(); ctx.restore();
      text(ctx, `${option.price} Cinders`, x + CARD_W / 2, CHOICE_Y + CARD_H - 19, { size: FONT.small, align: 'center', baseline: 'middle', weight: '800', color: '#1a0d06' });
    }
    if (option.note) text(ctx, option.note, x + CARD_W / 2, CHOICE_Y + CARD_H + 26, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
  }
  if (choice.skip) drawButton(ctx, FIELD.width / 2 - 90, 540, 180, 52, 'Skip', { hover: skipHit(0, 0) && false });
  text(ctx, 'Click a card to take it.', FIELD.width / 2, 620, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
  text(ctx, `Cinders ${run.gold}`, FIELD.width - 40, 60, { size: FONT.body, align: 'right', weight: '700', color: PALETTE.gold });
}
