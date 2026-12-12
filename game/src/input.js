// input.js — keyboard + mouse. Held keys steer step by step; a click on a
// maze cell queues a BFS walk there; clicks on drawn buttons fire actions.

import { cellFromPoint } from './render.js';

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
  ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
  ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
};

export function bindInput(canvas, game) {
  const held = new Set();
  window.addEventListener('keydown', (ev) => {
    if (KEY_DIRS[ev.code]) {
      held.add(ev.code);
      game.heldDir = KEY_DIRS[ev.code];
      ev.preventDefault();
    }
    if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') game.sprinting = true;
    if (!ev.repeat) game.onKey(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    held.delete(ev.code);
    if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') game.sprinting = false;
    const still = [...held].filter((c) => KEY_DIRS[c]);
    game.heldDir = still.length ? KEY_DIRS[still[still.length - 1]] : null;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    game.onPointer(px, py, cellFromPoint);
  });
}
