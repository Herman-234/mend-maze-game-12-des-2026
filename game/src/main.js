// main.js — game state machine and the run loop: timed, counted, charted.
// Wrong turns cost: guards take a heart and 10 seconds, fog dims the
// lantern, mud slows your steps, and the exit stays locked without keys.

import { LEVELS, TOOLS } from './config.js';
import { makeRng } from './random.js';
import { bfsPath, key } from './maze.js';
import { createRun, revealAround, exploredPercent, stepGuard, itemAt, trapAt } from './world.js';
import { draw } from './render.js';
import { bindInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'menu', // menu | play | paused | finish
  run: null,
  now: 0,
  buttons: [],
  heldDir: null,
  sprinting: false,
  guardRng: makeRng(987654),
  guardTimer: 0,

  startLevel(index) {
    this.run = createRun(index);
    this.screen = 'play';
    this.guardTimer = 0;
  },

  say(msg, seconds = 3.5) {
    this.run.message = msg;
    this.run.messageUntil = this.now + seconds;
  },

  onKey(code) {
    ensureAudio();
    if (this.screen === 'menu') {
      if (code === 'Enter' || code === 'Space') this.startLevel(0);
      const n = Number(code.replace('Digit', ''));
      if (n >= 1 && n <= LEVELS.length) this.startLevel(n - 1);
      return;
    }
    if (code === 'KeyM') { this.screen = 'menu'; return; }
    if (code === 'KeyR' && this.run) { this.startLevel(this.run.levelIndex); return; }
    if (this.screen === 'finish') {
      if (code === 'Enter' && this.run.won && this.run.levelIndex < LEVELS.length - 1) {
        this.startLevel(this.run.levelIndex + 1);
      }
      return;
    }
    if (code === 'KeyP') {
      this.screen = this.screen === 'paused' ? 'play' : 'paused';
      return;
    }
    if (this.screen !== 'play') return;
    if (code === 'KeyC') this.dropChalk();
  },

  onPointer(px, py, cellFromPoint) {
    ensureAudio();
    for (const b of this.buttons) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        this.doAction(b.action);
        return;
      }
    }
    if (this.screen !== 'play' || !this.run) return;
    const cell = cellFromPoint(this.run, px, py);
    if (!cell) return;
    const path = bfsPath(this.run.maze, this.run.player, cell);
    if (path) {
      this.run.walkQueue = path;
      this.say('🚶 Jalan otomatis ke (' + (cell.x + 1) + ',' + (cell.y + 1) + ') — ' + path.length + ' langkah', 2);
    }
  },

  doAction(action) {
    if (action.startsWith('level:')) this.startLevel(Number(action.slice(6)));
    else if (action === 'next') this.startLevel(Math.min(LEVELS.length - 1, this.run.levelIndex + 1));
    else if (action === 'restart') this.startLevel(this.run.levelIndex);
    else if (action === 'menu') this.screen = 'menu';
  },

  dropChalk() {
    const run = this.run;
    if (run.chalkLeft <= 0) { this.say('✏️ Kapur habis! Cari kapur lain di lorong.'); return; }
    const k = key(run.player.x, run.player.y);
    if (run.chalkMarks.has(k)) { this.say('✕ Sel ini sudah ditandai kapur.'); return; }
    run.chalkMarks.add(k);
    run.chalkLeft--;
    this.say('✕ Ditandai kapur — jalan buntu ini jangan diulang. Sisa kapur ' + run.chalkLeft);
    sfx.pickup();
  },

  tryStep(dx, dy) {
    const run = this.run;
    const p = run.player;
    const cell = run.maze.at(p.x, p.y);
    const wall = dy === -1 ? cell.n : dy === 1 ? cell.s : dx === 1 ? cell.e : cell.w;
    if (dx !== 0) p.face = dx;
    if (wall) {
      run.bumps++;
      run.moveCooldown = 0.16;
      sfx.bump();
      this.say('🧱 Dinding! Lorongnya bukan ke situ.', 1.2);
      return;
    }
    p.x += dx;
    p.y += dy;
    run.steps++;
    run.trail.add(key(p.x, p.y));
    revealAround(run, p.x, p.y);
    sfx.step();
    this.onEnterCell();
  },

  onEnterCell() {
    const run = this.run;
    const p = run.player;
    const item = itemAt(run, p.x, p.y);
    if (item) this.collect(item);
    const trap = trapAt(run, p.x, p.y);
    if (trap) this.springTrap(trap);
    if (p.x === run.exit.x && p.y === run.exit.y) {
      if (run.keysGot >= run.keysNeed) this.finishRun(true);
      else this.say('🔒 Gerbang terkunci! Kunci ' + run.keysGot + '/' + run.keysNeed + ' — cari sisanya di jalan buntu.', 4);
    }
    this.checkGuards();
  },

  collect(item) {
    const run = this.run;
    item.taken = true;
    const tool = TOOLS.find((t) => t.id === item.type);
    if (item.type === 'key') {
      run.keysGot++;
      run.score += 300;
      sfx.key();
      this.say(run.keysGot >= run.keysNeed
        ? '🗝 Kunci terakhir! Gerbang emas KELUAR sudah terbuka ★'
        : '🗝 Kunci Perunggu ' + run.keysGot + '/' + run.keysNeed + ' — masih kurang ' + (run.keysNeed - run.keysGot) + '!', 4);
    } else {
      sfx.pickup();
      if (item.type === 'oil') { run.oil = Math.min(1, run.oil + 0.45); }
      if (item.type === 'hourglass') { run.timeLeft += 20; }
      if (item.type === 'boots') { run.bootsUntil = this.now + 12; }
      if (item.type === 'chalk') { run.chalkLeft += 4; }
      if (item.type === 'compass') { run.compassUntil = this.now + 10; }
      if (item.type === 'heart') { run.hearts = Math.min(5, run.hearts + 1); }
      if (item.type === 'coin') { run.score += 100; }
      if (item.type === 'scroll') {
        for (let y = Math.max(0, run.player.y - 5); y <= Math.min(run.maze.rows - 1, run.player.y + 5); y++) {
          for (let x = Math.max(0, run.player.x - 5); x <= Math.min(run.maze.cols - 1, run.player.x + 5); x++) {
            run.explored.add(key(x, y));
          }
        }
      }
      run.score += 25;
      this.say(tool.icon + ' ' + tool.name + '! ' + tool.blurb + '.');
    }
    revealAround(run, run.player.x, run.player.y);
  },

  springTrap(trap) {
    const run = this.run;
    trap.sprung = true;
    if (trap.type === 'fog') {
      run.oil = Math.max(0.15, run.oil - 0.4);
      sfx.fog();
      this.say('☁️ Jebakan Kabut! Lentera meredup — cari Minyak Lentera 🪔', 4);
    } else {
      run.mudUntil = this.now + 3;
      sfx.bump();
      this.say('🟤 Lumpur Sawah! Langkah melambat 3 detik.', 3);
    }
  },

  checkGuards() {
    const run = this.run;
    if (this.now < run.invulnUntil || run.finished) return;
    const hit = run.guards.some((g) => g.x === run.player.x && g.y === run.player.y);
    if (!hit) return;
    run.caught++;
    run.hearts--;
    run.timeLeft -= 10;
    sfx.caught();
    if (run.hearts <= 0) { this.finishRun(false); return; }
    run.player.x = run.start.x;
    run.player.y = run.start.y;
    run.walkQueue = [];
    run.invulnUntil = this.now + 2.5;
    revealAround(run, run.player.x, run.player.y);
    this.say('👮 Ketangkap penjaga! -1 ❤️, -10 detik, balik ke gerbang MASUK. Peta tetap terisi.', 4.5);
  },

  finishRun(won) {
    const run = this.run;
    run.finished = true;
    run.won = won;
    run.message = '';
    if (won) {
      run.score += Math.round(run.timeLeft) * 10 + exploredPercent(run) * 2;
      run.stars = run.caught === 0 && run.timeLeft > run.level.time * 0.35 ? 3
        : run.timeLeft > run.level.time * 0.15 ? 2 : 1;
      sfx.win();
    } else {
      sfx.lose();
    }
    this.screen = 'finish';
  },

  update(dt) {
    if (this.screen !== 'play' || !this.run) return;
    const run = this.run;
    run.elapsed += dt;
    run.timeLeft -= dt;
    run.oil = Math.max(0.15, run.oil - dt * 0.004);
    if (run.timeLeft <= 0) { run.timeLeft = 0; this.finishRun(false); return; }

    // Smooth render positions chase the logical cells.
    const ease = Math.min(1, dt * 14);
    run.player.px += (run.player.x - run.player.px) * ease;
    run.player.py += (run.player.y - run.player.py) * ease;
    for (const g of run.guards) {
      g.px += (g.x - g.px) * Math.min(1, dt * 8);
      g.py += (g.y - g.py) * Math.min(1, dt * 8);
    }

    run.moveCooldown -= dt;
    const sprinting = this.sprinting && run.stamina > 0.05;
    run.stamina = Math.max(0, Math.min(1, run.stamina + (sprinting ? -dt * 0.45 : dt * 0.3)));
    if (run.moveCooldown <= 0) {
      let dir = this.heldDir;
      if (!dir && run.walkQueue.length) {
        const next = run.walkQueue[0];
        dir = { dx: Math.sign(next.x - run.player.x), dy: Math.sign(next.y - run.player.y) };
        run.walkQueue.shift();
      } else if (dir) {
        run.walkQueue = [];
      }
      if (dir) {
        this.tryStep(dir.dx, dir.dy);
        let pace = 0.17;
        if (sprinting) pace = 0.1;
        if (this.now < run.bootsUntil) pace *= 0.65;
        if (this.now < run.mudUntil) pace *= 1.9;
        run.moveCooldown = Math.max(run.moveCooldown, pace);
      }
    }

    this.guardTimer -= dt;
    if (this.guardTimer <= 0) {
      this.guardTimer = 0.5;
      for (const g of run.guards) {
        if (g.wait > 0) { g.wait -= 0.5; continue; }
        stepGuard(run, g, this.guardRng);
      }
      this.checkGuards();
    }
  },
};

// Screenshot scenes (?scene=menu|play|deep|win): real renders of this same
// code with a run staged mid-flight, used for the hand-in screenshots.
function stageScene(name) {
  if (name === 'menu') { game.screen = 'menu'; return; }
  if (name === 'play') {
    game.startLevel(1);
    walkStaged(46);
    game.run.keysGot = 1;
    const firstKey = game.run.items.find((i) => i.type === 'key');
    if (firstKey) firstKey.taken = true;
    game.run.elapsed = 58;
    game.run.timeLeft = game.run.level.time - 58;
    game.run.score = 425;
    game.say('🗝 Kunci Perunggu 1/2 — masih kurang 1! Peta terisi selagi jalan.', 999);
  } else if (name === 'deep') {
    game.startLevel(3);
    walkStaged(150);
    game.run.keysGot = game.run.keysNeed;
    game.run.items.forEach((i) => { if (i.type === 'key') i.taken = true; });
    const toExit = bfsPath(game.run.maze, game.run.start, game.run.exit) || [];
    const nearExit = toExit[Math.max(0, toExit.length - 9)] || game.run.player;
    game.run.player.x = nearExit.x;
    game.run.player.y = nearExit.y;
    game.run.player.px = nearExit.x;
    game.run.player.py = nearExit.y;
    game.run.trail.add(key(nearExit.x, nearExit.y));
    revealAround(game.run, nearExit.x, nearExit.y);
    game.run.steps = 132;
    game.run.compassUntil = 9999;
    game.run.elapsed = 141;
    game.run.timeLeft = game.run.level.time - 141;
    game.run.score = 1180;
    game.say('★ Semua kunci terkumpul — ikuti panah kompas ke gerbang KELUAR!', 999);
  } else if (name === 'win') {
    game.startLevel(2);
    walkStaged(120);
    game.run.keysGot = game.run.keysNeed;
    game.run.elapsed = 96;
    game.run.timeLeft = 124;
    game.run.score = 940;
    game.finishRun(true);
  }
}
function walkStaged(steps) {
  const run = game.run;
  let target = run.items.find((i) => i.type === 'key');
  let path = bfsPath(run.maze, run.player, target) || [];
  let done = 0;
  while (done < steps && path.length) {
    const next = path.shift();
    run.player.x = next.x;
    run.player.y = next.y;
    run.steps++;
    run.trail.add(key(next.x, next.y));
    revealAround(run, next.x, next.y);
    done++;
    if (!path.length && done < steps) {
      target = done < steps / 2 ? run.exit : run.start;
      path = bfsPath(run.maze, run.player, target) || [];
    }
  }
  run.player.px = run.player.x;
  run.player.py = run.player.y;
  for (const g of run.guards) { g.px = g.x; g.py = g.y; }
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) stageScene(scene);
bindInput(canvas, game);

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  game.now = t / 1000;
  if (!scene) game.update(dt);
  draw(game, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
