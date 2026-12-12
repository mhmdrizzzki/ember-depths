// input.js — keyboard and pointer, in playfield coordinates. The game is drawn into a 1280x720
// logical area letterboxed inside the canvas, so this computes that scale and offset and maps every
// pointer position back into playfield units. One-shot presses (Space, Enter) are queued as flags and
// taken once per frame, so a press between two frames is never lost and never counted twice.

import { FIELD } from './config.js';

const CONFIRM = new Set(['Space', 'Enter']);
const CANCEL = new Set(['Escape']);

/** The letterbox transform for a canvas of the given CSS size. */
export function viewOf(canvas) {
  const w = canvas.clientWidth || FIELD.width;
  const h = canvas.clientHeight || FIELD.height;
  const scale = Math.min(w / FIELD.width, h / FIELD.height);
  return { scale, ox: (w - FIELD.width * scale) / 2, oy: (h - FIELD.height * scale) / 2, w, h };
}

/** Turns a client point into playfield coordinates using a view transform. */
export function toField(view, rect, clientX, clientY) {
  return { x: (clientX - rect.left - view.ox) / view.scale, y: (clientY - rect.top - view.oy) / view.scale };
}

/** Creates the input state bound to a canvas. */
export function createInput(canvas) {
  const state = {
    view: viewOf(canvas),
    pointer: { x: 0, y: 0 },
    inside: false,
    clickQueued: false,
    escaped: false,
    keys: new Set(),
  };
  window.addEventListener('resize', () => { state.view = viewOf(canvas); });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer = toField(state.view, rect, event.clientX, event.clientY);
    state.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { state.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    state.pointer = toField(state.view, rect, event.clientX, event.clientY);
    state.clickQueued = true;
    event.preventDefault();
  });
  window.addEventListener('keydown', (event) => {
    state.keys.add(event.code);
    if (CONFIRM.has(event.code) && !event.repeat) state.clickQueued = true;
    if (CANCEL.has(event.code) && !event.repeat) state.escaped = true;
    if (CONFIRM.has(event.code) || CANCEL.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => { state.keys.delete(event.code); });
  return state;
}

/** Takes the queued click (it can be a mouse press or Space/Enter) and clears it. */
export function takeClick(state) {
  if (state.clickQueued) { state.clickQueued = false; return true; }
  return false;
}

/** Takes the queued cancel (Escape) and clears it. */
export function takeEscape(state) {
  if (state.escaped) { state.escaped = false; return true; }
  return false;
}
