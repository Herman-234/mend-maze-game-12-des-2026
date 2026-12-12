// world.js — one run of one level: placement of keys, tools, traps and
// guards, the explored-map bookkeeping, and guard patrol steps.

import { LEVELS } from './config.js';
import { makeRng, shuffle } from './random.js';
import { generateMaze, bfsPath, bfsDistances, deadEnds, key } from './maze.js';

const TOOL_PLAN = ['oil', 'hourglass', 'boots', 'chalk', 'compass', 'scroll', 'coin', 'coin', 'coin', 'heart'];

export function createRun(levelIndex) {
  const level = LEVELS[levelIndex];
  const rng = makeRng(level.seed);
  const maze = generateMaze(level.cols, level.rows, rng);
  const start = { x: 0, y: level.rows - 1 };
  const exit = { x: level.cols - 1, y: 0 };
  const dist = bfsDistances(maze, start);
  const far = maze.cells
    .filter((c) => dist.get(key(c.x, c.y)) > 8)
    .sort((a, b) => dist.get(key(b.x, b.y)) - dist.get(key(a.x, a.y)));
  const ends = shuffle(rng, deadEnds(maze).filter((c) =>
    !(c.x === start.x && c.y === start.y) && !(c.x === exit.x && c.y === exit.y)));

  const taken = new Set([key(start.x, start.y), key(exit.x, exit.y)]);
  const claim = (cell) => { taken.add(key(cell.x, cell.y)); return { x: cell.x, y: cell.y }; };
  const freeEnds = () => ends.filter((c) => !taken.has(key(c.x, c.y)));
  const freeFar = () => far.filter((c) => !taken.has(key(c.x, c.y)));

  const items = [];
  // Bronze keys hide in dead ends far from the entrance — worth finding.
  for (let i = 0; i < level.keys; i++) {
    const pool = freeEnds().length ? freeEnds() : freeFar();
    if (pool.length) items.push({ ...claim(pool[Math.floor(pool.length / 3)]), type: 'key', taken: false });
  }
  for (const type of TOOL_PLAN) {
    const pool = freeEnds().length ? freeEnds() : freeFar();
    if (pool.length) items.push({ ...claim(pool[0]), type, taken: false });
  }
  const traps = [];
  for (let i = 0; i < level.fogTraps; i++) {
    const pool = freeFar();
    if (pool.length) traps.push({ ...claim(pool[Math.floor(pool.length / 2)]), type: 'fog', sprung: false });
  }
  for (let i = 0; i < level.mud; i++) {
    const pool = freeFar();
    if (pool.length) traps.push({ ...claim(pool[Math.floor(pool.length * 0.7)]), type: 'mud', sprung: false });
  }
  const guards = [];
  for (let i = 0; i < level.guards; i++) {
    const pool = freeFar();
    if (!pool.length) break;
    const home = claim(pool[Math.floor(pool.length * (0.25 + 0.2 * i)) % pool.length]);
    guards.push({ x: home.x, y: home.y, px: home.x, py: home.y, path: [], wait: i * 0.7, home });
  }

  const run = {
    levelIndex, level, maze, start, exit, items, traps, guards,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, face: 1 },
    explored: new Set(), trail: new Set([key(start.x, start.y)]),
    chalkMarks: new Set(), chalkLeft: 6,
    keysGot: 0, keysNeed: level.keys,
    hearts: 3, score: 0, steps: 0, bumps: 0, caught: 0,
    elapsed: 0, timeLeft: level.time,
    oil: 0.65, stamina: 1, bootsUntil: -1, compassUntil: -1, mudUntil: -1,
    invulnUntil: -1, walkQueue: [], moveCooldown: 0,
    message: 'Ambil ' + level.keys + ' Kunci Perunggu, lalu keluar lewat gerbang emas!',
    messageUntil: 6, finished: false, won: false, stars: 0,
  };
  revealAround(run, start.x, start.y);
  return run;
}

// The map fills as you go: cells inside the lantern's light get charted.
export function revealAround(run, cx, cy) {
  const radius = 1.6 + run.oil * 2.6;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= radius) run.explored.add(key(x, y));
    }
  }
}

export function exploredPercent(run) {
  return Math.round((run.explored.size / (run.maze.cols * run.maze.rows)) * 100);
}

export function stepGuard(run, guard, rng) {
  if (!guard.path.length) {
    const target = {
      x: Math.floor(rng() * run.maze.cols),
      y: Math.floor(rng() * run.maze.rows),
    };
    guard.path = bfsPath(run.maze, guard, target) || [];
    if (!guard.path.length) return;
  }
  const next = guard.path.shift();
  guard.x = next.x;
  guard.y = next.y;
}

export function itemAt(run, x, y) {
  return run.items.find((i) => !i.taken && i.x === x && i.y === y) || null;
}

export function trapAt(run, x, y) {
  return run.traps.find((t) => !t.sprung && t.x === x && t.y === y) || null;
}
