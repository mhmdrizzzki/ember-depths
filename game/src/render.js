// render.js — the drawing kit: primitives and the reusable parts of the game's look (card faces,
// intent glyphs, creature sigils, health bars). It reads state and paints; it holds no rules. Every
// screen module draws with these, so the whole game shares one palette and one card face.

import { PALETTE, FONT, RULES } from './config.js';
import { CARDS, nameOf, textOf, costOf } from './cards.js';
import { MOVE } from './enemies.js';

export function font(size, weight = '') {
  return `${weight ? weight + ' ' : ''}${size}px ${FONT.family}`.trim();
}

/** A rounded rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Filled text with sensible defaults. Returns nothing; callers set the colour they want. */
export function text(ctx, value, x, y, opts = {}) {
  ctx.save();
  ctx.font = font(opts.size ?? FONT.body, opts.weight ?? '');
  ctx.fillStyle = opts.color ?? PALETTE.ink;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.shadow) { ctx.shadowColor = opts.shadow; ctx.shadowBlur = opts.blur ?? 6; ctx.shadowOffsetY = opts.offsetY ?? 2; }
  ctx.fillText(value, x, y);
  ctx.restore();
}

/** A framed panel with the palette's edge and a soft top highlight. */
export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, opts.r ?? 14);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, opts.top ?? PALETTE.panel);
  grad.addColorStop(1, opts.bottom ?? PALETTE.bgDeep);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.strokeStyle = opts.edge ?? PALETTE.panelEdge;
  ctx.stroke();
  ctx.restore();
}

/** A horizontal meter (health or block): a trough, a fill and a centred label. */
export function meter(ctx, x, y, w, h, ratio, fill, label) {
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#2a1710';
  ctx.fill();
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, ratio))), h - 4, (h - 4) / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 1, { size: FONT.small, align: 'center', baseline: 'middle', weight: '600' });
  ctx.restore();
}

/** The sigil glyph for a card or creature, drawn centred in a w x h box at (x, y). */
export function sigil(ctx, name, cx, cy, size, color, lineWidth = 3) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const s = size;
  switch (name) {
    case 'blade':
      ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.5); ctx.lineTo(s * 0.32, -s * 0.5);
      ctx.moveTo(s * 0.1, -s * 0.5); ctx.lineTo(s * 0.42, -s * 0.32); ctx.lineTo(s * 0.2, -s * 0.18);
      ctx.moveTo(-s * 0.45, s * 0.28); ctx.lineTo(-s * 0.2, s * 0.55); ctx.stroke(); break;
    case 'shield':
      ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.45, -s * 0.32);
      ctx.lineTo(s * 0.45, s * 0.1); ctx.quadraticCurveTo(s * 0.45, s * 0.5, 0, s * 0.6);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.5, -s * 0.45, s * 0.1);
      ctx.lineTo(-s * 0.45, -s * 0.32); ctx.closePath(); ctx.stroke(); break;
    case 'spark':
      ctx.beginPath(); for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2; const r = i % 2 ? s * 0.22 : s * 0.55;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      } ctx.closePath(); ctx.fill(); break;
    case 'flame':
      ctx.beginPath(); ctx.moveTo(0, -s * 0.6);
      ctx.bezierCurveTo(s * 0.5, -s * 0.1, s * 0.32, s * 0.4, 0, s * 0.6);
      ctx.bezierCurveTo(-s * 0.32, s * 0.4, -s * 0.5, -s * 0.1, 0, -s * 0.6);
      ctx.fill(); break;
    case 'brand':
      ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.5); ctx.lineTo(0, -s * 0.55); ctx.lineTo(s * 0.4, s * 0.5);
      ctx.moveTo(-s * 0.28, s * 0.1); ctx.lineTo(s * 0.28, s * 0.1); ctx.stroke(); break;
    case 'burst':
      ctx.beginPath(); for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2; const r = i % 2 ? s * 0.32 : s * 0.58;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      } ctx.closePath(); ctx.stroke(); break;
    case 'rune':
      ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(0, s * 0.3); ctx.moveTo(-s * 0.3, 0); ctx.lineTo(s * 0.3, 0); ctx.stroke(); break;
    case 'heart':
      ctx.beginPath(); ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 0.7, -s * 0.05, -s * 0.3, -s * 0.6, 0, -s * 0.2);
      ctx.bezierCurveTo(s * 0.3, -s * 0.6, s * 0.7, -s * 0.05, 0, s * 0.45); ctx.fill(); break;
    default: ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** The intent bubble drawn above an enemy: a glyph for what it will do and the number it carries. */
export function drawIntent(ctx, move, cx, cy) {
  if (!move) return;
  ctx.save();
  roundRect(ctx, cx - 30, cy - 30, 60, 60, 14);
  ctx.fillStyle = 'rgba(12,6,4,0.82)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = move.kind === MOVE.ATTACK ? PALETTE.blood : move.kind === MOVE.DEFEND ? PALETTE.guard : move.kind === MOVE.DEBUFF ? PALETTE.violet : PALETTE.gain;
  ctx.stroke();
  const col = move.kind === MOVE.ATTACK ? PALETTE.emberHot : move.kind === MOVE.DEFEND ? PALETTE.guard : move.kind === MOVE.DEBUFF ? PALETTE.violet : PALETTE.gain;
  sigil(ctx, move.kind === MOVE.ATTACK ? 'blade' : move.kind === MOVE.DEFEND ? 'shield' : move.kind === MOVE.DEBUFF ? 'rune' : 'spark', cx, cy - 4, 34, col, 2.6);
  text(ctx, move.times > 1 ? `${move.value}x${move.times}` : String(move.value), cx, cy + 24, { size: FONT.small, align: 'center', baseline: 'middle', weight: '700', color: PALETTE.ink });
  ctx.restore();
}

/** A creature: a tinted body with its sigil, a health meter and a flash when it is hit. */
export function drawCreature(ctx, enemy, cx, cy, scale, bob = 0) {
  const hue = enemy.hue;
  const body = enemy.alive ? `hsl(${hue} 78% 52%)` : `hsl(${hue} 12% 30%)`;
  const dark = `hsl(${hue} 70% 26%)`;
  const r = 62 * scale;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(bob) * 4 * scale);
  if (enemy.flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 26 * enemy.flash; }
  const grad = ctx.createRadialGradient(0, -r * 0.4, r * 0.2, 0, 0, r);
  grad.addColorStop(0, body); grad.addColorStop(1, dark);
  ctx.fillStyle = enemy.alive ? grad : dark;
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.05, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  sigil(ctx, enemy.sigil, 0, -2, r * 0.9, 'rgba(10,5,3,0.82)', 4);
  ctx.restore();
  // Name and health.
  const barW = 150 * scale;
  text(ctx, enemy.name, cx, cy + r + 22 * scale, { size: FONT.small, align: 'center', weight: '700', color: enemy.alive ? PALETTE.ink : PALETTE.ash });
  meter(ctx, cx - barW / 2, cy + r + 30 * scale, barW, 16, enemy.hp / enemy.maxHp, PALETTE.blood, `${enemy.hp}/${enemy.maxHp}`);
  if (enemy.block > 0) {
    ctx.save();
    roundRect(ctx, cx + barW / 2 + 6, cy + r + 30 * scale, 34, 16, 8);
    ctx.fillStyle = PALETTE.guard; ctx.fill();
    text(ctx, String(enemy.block), cx + barW / 2 + 23, cy + r + 38 * scale, { size: FONT.small, align: 'center', baseline: 'middle', weight: '700', color: '#08151d' });
    ctx.restore();
  }
}

/** A card face: border tinted by the card's hue, a cost medal, the sigil, the name and the text. */
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = CARDS[card.id];
  const hue = def.hue;
  const affordable = opts.affordable !== false;
  ctx.save();
  ctx.globalAlpha = opts.dim ? 0.55 : 1;
  const lift = opts.hover ? -14 : 0;
  ctx.translate(0, lift);
  if (opts.hover) { ctx.shadowColor = `hsla(${hue} 90% 60% / 0.8)`; ctx.shadowBlur = 22; }
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, `hsl(${hue} 30% 20%)`);
  grad.addColorStop(0.32, PALETTE.panel);
  grad.addColorStop(1, '#120a06');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = card.forged ? 3.4 : 2.4;
  ctx.strokeStyle = card.forged ? PALETTE.gold : `hsl(${hue} 72% 58%)`;
  ctx.stroke();
  // Cost medal, top-left.
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 16, 0, Math.PI * 2);
  ctx.fillStyle = affordable ? PALETTE.emberHot : PALETTE.ash; ctx.fill();
  text(ctx, String(costOf(card)), x + 22, y + 23, { size: 20, align: 'center', baseline: 'middle', weight: '800', color: '#1a0d06' });
  // Sigil plate.
  roundRect(ctx, x + 12, y + 46, w - 24, 74, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
  sigil(ctx, def.sigil, x + w / 2, y + 83, 50, `hsl(${hue} 88% 66%)`, 3);
  // Name and text.
  text(ctx, nameOf(card), x + w / 2, y + 146, { size: FONT.card, align: 'center', weight: '700', color: PALETTE.ink });
  ctx.font = font(FONT.small);
  const words = textOf(card).split(' ');
  let line = '';
  let ty = y + 176;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > w - 22) { text(ctx, line, x + w / 2, ty, { size: FONT.small, align: 'center', color: PALETTE.inkDim }); line = word; ty += 19; }
    else line = trial;
  }
  if (line) text(ctx, line, x + w / 2, ty, { size: FONT.small, align: 'center', color: PALETTE.inkDim });
  // Kind tag.
  text(ctx, def.kind.toUpperCase(), x + w / 2, y + h - 12, { size: FONT.tiny, align: 'center', color: `hsl(${hue} 60% 62%)` });
  if (card.forged) text(ctx, 'FORGED', x + w - 12, y + 22, { size: FONT.tiny, align: 'right', weight: '800', color: PALETTE.gold });
  ctx.restore();
}

/** A button: a framed label that brightens when hovered. */
export function drawButton(ctx, x, y, w, h, label, opts = {}) {
  const hot = opts.hover;
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, hot ? PALETTE.ember : PALETTE.emberDeep);
  grad.addColorStop(1, hot ? PALETTE.emberDeep : '#4a1e0b');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = hot ? PALETTE.emberHot : PALETTE.panelEdge; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size: opts.size ?? FONT.heading, align: 'center', baseline: 'middle', weight: '800', color: PALETTE.ink });
}

/** The title banner drawn across the top of most screens. */
export function banner(ctx, title, subtitle) {
  text(ctx, title, 40, 58, { size: FONT.title, weight: '800', color: PALETTE.ember, shadow: PALETTE.emberDeep, blur: 18 });
  if (subtitle) text(ctx, subtitle, 44, 88, { size: FONT.body, color: PALETTE.inkDim });
}

export { RULES };
