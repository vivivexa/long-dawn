// Keyboard and mouse: A/D drive, SPACE scans, E samples, a click sets the
// route target, P pauses and R restarts the dawn run.

import { VIEW_W, ZOOM } from './config.js';

export function makeInput() {
  return { drive: 0, keys: new Set(), clickedX: null, pressed: new Set() };
}

export function bindInput(state, canvas, hooks) {
  const input = state.input;
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
    hooks.onKey(key);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (event.clientX - rect.left) * (VIEW_W / rect.width);
    input.clickedX = state.camX + sx / ZOOM;
    hooks.onClick(input.clickedX);
  });
}

export function readDrive(input) {
  let drive = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) drive -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) drive += 1;
  input.drive = drive;
  return drive;
}

export function takePress(input, key) {
  if (input.pressed.has(key)) { input.pressed.delete(key); return true; }
  return false;
}
