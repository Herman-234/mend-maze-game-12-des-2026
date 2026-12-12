// maze.js — maze generation (recursive backtracker + a few knocked-through
// loops so a wrong turn is a choice, not a dead sentence) and BFS routing
// for click-to-walk, guard patrols and the compass.

import { shuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opp: 's' },
  { dx: 1, dy: 0, wall: 'e', opp: 'w' },
  { dx: 0, dy: 1, wall: 's', opp: 'n' },
  { dx: -1, dy: 0, wall: 'w', opp: 'e' },
];

export function key(x, y) { return x + ',' + y; }

export function generateMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, n: true, e: true, s: true, w: true, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = shuffle(rng, DIRS).filter((d) => {
      const n = at(cur.x + d.dx, cur.y + d.dy);
      return n && !n.seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[0];
    const nxt = at(cur.x + d.dx, cur.y + d.dy);
    cur[d.wall] = false;
    nxt[d.opp] = false;
    nxt.seen = true;
    stack.push(nxt);
  }
  // Knock through ~7% of remaining inner walls: loops make chases fair.
  for (const c of cells) {
    for (const d of DIRS) {
      const n = at(c.x + d.dx, c.y + d.dy);
      if (n && c[d.wall] && rng() < 0.07) { c[d.wall] = false; n[d.opp] = false; }
    }
  }
  return { cols, rows, cells, at };
}

export function neighbours(maze, x, y) {
  const c = maze.at(x, y);
  const out = [];
  for (const d of DIRS) {
    if (!c[d.wall]) out.push({ x: x + d.dx, y: y + d.dy });
  }
  return out;
}

export function bfsPath(maze, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of neighbours(maze, cur.x, cur.y)) {
      const k = key(n.x, n.y);
      if (prev.has(k)) continue;
      prev.set(k, cur);
      if (n.x === to.x && n.y === to.y) {
        const path = [];
        let step = n;
        while (step && !(step.x === from.x && step.y === from.y)) {
          path.unshift({ x: step.x, y: step.y });
          step = prev.get(key(step.x, step.y));
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

export function bfsDistances(maze, from) {
  const dist = new Map([[key(from.x, from.y), 0]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    const d0 = dist.get(key(cur.x, cur.y));
    for (const n of neighbours(maze, cur.x, cur.y)) {
      const k = key(n.x, n.y);
      if (dist.has(k)) continue;
      dist.set(k, d0 + 1);
      queue.push(n);
    }
  }
  return dist;
}

export function deadEnds(maze) {
  return maze.cells.filter((c) => neighbours(maze, c.x, c.y).length === 1);
}
