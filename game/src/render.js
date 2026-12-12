// render.js — all drawing: the lantern-lit maze, the map that fills as
// you go, the timed-and-counted HUD, menu and finish screens.

import { TITLE, SUBTITLE, LEVELS, TOOLS, HAZARDS, COLORS } from './config.js';
import { key } from './maze.js';
import { exploredPercent } from './world.js';

export const VIEW = { w: 1280, h: 720, mazeX: 24, mazeY: 96, mazeW: 856, mazeH: 560, panelX: 904, panelW: 352 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function button(state, ctx, x, y, w, h, label, action, fill) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill || COLORS.panelEdge;
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 19, COLORS.ink, 'center');
  state.buttons.push({ x, y, w, h, action });
}
export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function cellGeom(run) {
  const size = Math.min(VIEW.mazeW / run.maze.cols, VIEW.mazeH / run.maze.rows);
  const ox = VIEW.mazeX + (VIEW.mazeW - size * run.maze.cols) / 2;
  const oy = VIEW.mazeY + (VIEW.mazeH - size * run.maze.rows) / 2;
  return { size, ox, oy };
}
export function cellFromPoint(run, px, py) {
  const g = cellGeom(run);
  const x = Math.floor((px - g.ox) / g.size);
  const y = Math.floor((py - g.oy) / g.size);
  if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) return null;
  return { x, y };
}

function drawMaze(state, ctx, run) {
  const g = cellGeom(run);
  const t = state.now;
  rr(ctx, VIEW.mazeX - 6, VIEW.mazeY - 6, VIEW.mazeW + 12, VIEW.mazeH + 12, 14);
  ctx.fillStyle = '#0b1118';
  ctx.fill();
  ctx.strokeStyle = run.level.hue;
  ctx.lineWidth = 3;
  ctx.stroke();

  for (const c of run.maze.cells) {
    const x = g.ox + c.x * g.size;
    const y = g.oy + c.y * g.size;
    const seen = run.explored.has(key(c.x, c.y));
    ctx.fillStyle = seen ? COLORS.floorSeen : COLORS.floor;
    ctx.fillRect(x, y, g.size, g.size);
    if (run.trail.has(key(c.x, c.y))) {
      ctx.fillStyle = 'rgba(255,215,130,0.20)';
      ctx.fillRect(x + 2, y + 2, g.size - 4, g.size - 4);
    }
    if (!seen) {
      ctx.fillStyle = 'rgba(120,150,180,0.16)';
      ctx.beginPath();
      ctx.arc(x + g.size / 2, y + g.size / 2, g.size * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    if (run.chalkMarks.has(key(c.x, c.y))) {
      text(ctx, '✕', x + g.size / 2, y + g.size / 2, g.size * 0.7, COLORS.pink, 'center');
    }
  }
  // Traps, items, gates.
  for (const trap of run.traps) {
    if (trap.sprung || !run.explored.has(key(trap.x, trap.y))) continue;
    const cx = g.ox + (trap.x + 0.5) * g.size;
    const cy = g.oy + (trap.y + 0.5) * g.size;
    text(ctx, trap.type === 'fog' ? '☁️' : '🟤', cx, cy, g.size * 0.72, COLORS.ink, 'center');
  }
  for (const item of run.items) {
    if (item.taken) continue;
    const cx = g.ox + (item.x + 0.5) * g.size;
    const cy = g.oy + (item.y + 0.5) * g.size;
    const tool = TOOLS.find((x) => x.id === item.type);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + item.x);
    ctx.fillStyle = item.type === 'key' ? 'rgba(255,215,130,' + (0.35 + pulse * 0.3) + ')' : 'rgba(94,200,255,0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, g.size * (item.type === 'key' ? 0.48 : 0.4), 0, Math.PI * 2);
    ctx.fill();
    text(ctx, tool.icon, cx, cy + 1, g.size * 0.68, COLORS.ink, 'center');
  }
  drawGate(ctx, g, run.start, 'MASUK', COLORS.blue, false);
  drawGate(ctx, g, run.exit, run.keysGot >= run.keysNeed ? 'KELUAR ★' : 'KELUAR 🔒', COLORS.gold, true);

  // Walls on top so corridors read instantly.
  ctx.strokeStyle = COLORS.wall;
  ctx.lineWidth = Math.max(3, g.size * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const c of run.maze.cells) {
    const x = g.ox + c.x * g.size;
    const y = g.oy + c.y * g.size;
    if (c.n) { ctx.moveTo(x, y); ctx.lineTo(x + g.size, y); }
    if (c.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + g.size); }
    if (c.y === run.maze.rows - 1 && c.s) { ctx.moveTo(x, y + g.size); ctx.lineTo(x + g.size, y + g.size); }
    if (c.x === run.maze.cols - 1 && c.e) { ctx.moveTo(x + g.size, y); ctx.lineTo(x + g.size, y + g.size); }
  }
  ctx.stroke();

  for (const guard of run.guards) drawGuard(ctx, g, guard);
  drawPlayer(state, ctx, g, run);
}

function drawGate(ctx, g, cell, label, color, isExit) {
  const x = g.ox + cell.x * g.size;
  const y = g.oy + cell.y * g.size;
  ctx.fillStyle = isExit ? 'rgba(255,215,130,0.30)' : 'rgba(94,200,255,0.25)';
  ctx.fillRect(x + 2, y + 2, g.size - 4, g.size - 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 3, y + 3, g.size - 6, g.size - 6);
  text(ctx, isExit ? '⛩️' : '🚪', x + g.size / 2, y + g.size / 2 - 2, g.size * 0.66, COLORS.ink, 'center');
  ctx.font = '700 14px system-ui, sans-serif';
  const w = ctx.measureText(label).width;
  const labelW = Math.max(76, w + 28);
  const labelX = Math.max(g.ox + 6, Math.min(g.ox + VIEW.mazeW - labelW - 6, x + g.size / 2 - labelW / 2));
  const labelY = cell.y === 0 ? y + g.size + 2 : y - 24;
  ctx.fillStyle = 'rgba(10,16,22,0.92)';
  rr(ctx, labelX, labelY, labelW, 22, 7);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, labelX + labelW / 2, labelY + 12, 14, color, 'center');
}

function drawGuard(ctx, g, guard) {
  const cx = g.ox + (guard.px + 0.5) * g.size;
  const cy = g.oy + (guard.py + 0.5) * g.size;
  const r = g.size * 0.34;
  ctx.fillStyle = '#2c5f9e';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.25, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#173a63';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.62, r * 0.66, Math.PI, Math.PI * 2); ctx.fill();
  text(ctx, '!', cx, cy - r * 1.25, g.size * 0.5, COLORS.red, 'center');
}

function drawPlayer(state, ctx, g, run) {
  const p = run.player;
  const cx = g.ox + (p.px + 0.5) * g.size;
  const cy = g.oy + (p.py + 0.5) * g.size;
  const r = g.size * 0.34;
  const glowR = g.size * (2.2 + run.oil * 2.4);
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
  grad.addColorStop(0, 'rgba(255,215,130,0.42)');
  grad.addColorStop(1, 'rgba(255,215,130,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, Math.PI * 2); ctx.fill();
  if (state.now < run.invulnUntil && Math.floor(state.now * 8) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#d94f30';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.3, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24303c';
  ctx.beginPath();
  ctx.arc(cx - r * 0.22, cy - r * 0.4, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.22, cy - r * 0.4, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, swinging at the player's side.
  const lx = cx + p.face * r * 1.25;
  const ly = cy + r * 0.45 + Math.sin(state.now * 5) * 2;
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, lx - r * 0.3, ly - r * 0.42, r * 0.6, r * 0.84, 4);
  ctx.fill();
  ctx.strokeStyle = COLORS.wallDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (state.now < run.compassUntil) {
    const target = run.keysGot >= run.keysNeed ? run.exit
      : (run.items.find((i) => i.type === 'key' && !i.taken) || run.exit);
    const ang = Math.atan2(target.y - p.y, target.x - p.x);
    const ax = cx + Math.cos(ang) * g.size * 1.1;
    const ay = cy + Math.sin(ang) * g.size * 1.1;
    text(ctx, '➤', ax, ay, 30, COLORS.green, 'center');
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = COLORS.green;
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(-10, -8); ctx.lineTo(-10, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawPanel(state, ctx, run) {
  const x = VIEW.panelX;
  rr(ctx, x, VIEW.mazeY - 6, VIEW.panelW, VIEW.mazeH + 12, 14);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, '⏰ ' + fmtTime(run.timeLeft), x + 20, VIEW.mazeY + 30, 40, run.timeLeft < 30 ? COLORS.red : COLORS.gold);
  text(ctx, 'langkah ' + run.steps, x + VIEW.panelW - 20, VIEW.mazeY + 30, 24, COLORS.ink, 'right');
  text(ctx, '🗝 Kunci ' + run.keysGot + '/' + run.keysNeed + '   ❤️ ' + run.hearts + '   🪙 ' + run.score,
    x + 20, VIEW.mazeY + 72, 23, COLORS.ink);

  // Minimap: only charted cells are filled — it fills as you go.
  const mapY = VIEW.mazeY + 96;
  const mapH = 218;
  text(ctx, '🗺️ PETA TERISI ' + exploredPercent(run) + '%', x + 20, mapY, 21, COLORS.blue);
  const ms = Math.min((VIEW.panelW - 40) / run.maze.cols, mapH / run.maze.rows);
  const mx = x + (VIEW.panelW - ms * run.maze.cols) / 2;
  const my = mapY + 20;
  ctx.fillStyle = '#0b1118';
  ctx.fillRect(mx - 4, my - 4, ms * run.maze.cols + 8, ms * run.maze.rows + 8);
  for (const c of run.maze.cells) {
    if (!run.explored.has(key(c.x, c.y))) continue;
    ctx.fillStyle = run.trail.has(key(c.x, c.y)) ? '#57d38c' : '#3d5a73';
    ctx.fillRect(mx + c.x * ms, my + c.y * ms, Math.max(1, ms - 0.5), Math.max(1, ms - 0.5));
  }
  for (const item of run.items) {
    if (item.taken || item.type !== 'key' || !run.explored.has(key(item.x, item.y))) continue;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(mx + (item.x + 0.5) * ms, my + (item.y + 0.5) * ms, Math.max(3, ms * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, '★', mx + (run.exit.x + 0.5) * ms, my + (run.exit.y + 0.5) * ms, 20, COLORS.gold, 'center');
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.arc(mx + (run.player.x + 0.5) * ms, my + (run.player.y + 0.5) * ms, Math.max(3.5, ms * 0.5), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let ly = my + ms * run.maze.rows + 34;
  const bar = (label, frac, color) => {
    text(ctx, label, x + 20, ly, 17, COLORS.muted);
    rr(ctx, x + 150, ly - 8, VIEW.panelW - 170, 16, 8);
    ctx.fillStyle = '#0b1118'; ctx.fill();
    rr(ctx, x + 150, ly - 8, Math.max(0, (VIEW.panelW - 170) * Math.min(1, frac)), 16, 8);
    ctx.fillStyle = color; ctx.fill();
    ly += 30;
  };
  bar('🪔 Minyak', run.oil, COLORS.gold);
  bar('🏃 Stamina', run.stamina, COLORS.green);
  text(ctx, '✏️ Kapur ' + run.chalkLeft + ' (C)   👮 Tertangkap ' + run.caught + '×', x + 20, ly + 2, 18, COLORS.ink);
  ly += 36;
  text(ctx, 'Alat di lorong ini:', x + 20, ly, 18, COLORS.blue);
  ly += 26;
  const counts = {};
  for (const i of run.items) if (!i.taken) counts[i.type] = (counts[i.type] || 0) + 1;
  for (const tool of TOOLS.slice(0, 6)) {
    text(ctx, tool.icon + ' ' + tool.name + (counts[tool.id] ? ' ×' + counts[tool.id] : ' ✓'),
      x + 20, ly, 16, counts[tool.id] ? COLORS.ink : COLORS.muted, 'left', '500');
    ly += 22;
  }
}

function drawHeader(state, ctx) {
  const run = state.run;
  text(ctx, '🏮 ' + TITLE, 24, 38, 40, COLORS.gold);
  text(ctx, SUBTITLE, 24, 74, 19, COLORS.muted, 'left', '500');
  if (run && state.screen !== 'menu') {
    text(ctx, 'Level ' + (run.levelIndex + 1) + '/5 — ' + run.level.name + ' · ' + run.level.place,
      VIEW.w - 24, 38, 24, COLORS.ink, 'right');
    text(ctx, 'WASD/←↑↓→ jalan · klik sel = jalan otomatis · SHIFT lari · C kapur · P jeda · R ulang · M menu',
      VIEW.w - 24, 74, 16, COLORS.muted, 'right', '500');
  }
}

function drawMessage(state, ctx, run) {
  if (state.now > run.messageUntil || !run.message) return;
  const w = Math.min(840, 30 + run.message.length * 11);
  rr(ctx, VIEW.mazeX + (VIEW.mazeW - w) / 2, VIEW.mazeY + VIEW.mazeH + 16, w, 42, 10);
  ctx.fillStyle = 'rgba(10,16,22,0.92)';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, run.message, VIEW.mazeX + VIEW.mazeW / 2, VIEW.mazeY + VIEW.mazeH + 38, 20, COLORS.gold, 'center');
}

function drawMenu(state, ctx) {
  text(ctx, 'Pasar malam sudah mau tutup. Bawa lentera, kumpulkan kunci perunggu,', 640, 128, 24, COLORS.ink, 'center', '500');
  text(ctx, 'petakan lorongnya selagi jalan, dan keluar sebelum jam habis!', 640, 160, 24, COLORS.ink, 'center', '500');
  LEVELS.forEach((level, i) => {
    const x = 40 + i * 244;
    const y = 196;
    rr(ctx, x, y, 228, 176, 14);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = level.hue;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, 'LEVEL ' + (i + 1), x + 114, y + 30, 19, COLORS.muted, 'center');
    text(ctx, level.name, x + 114, y + 62, 23, COLORS.gold, 'center');
    text(ctx, level.place, x + 114, y + 92, 15, COLORS.muted, 'center', '500');
    text(ctx, '🗝 ' + level.keys + ' kunci · 👮 ' + level.guards + ' penjaga', x + 114, y + 120, 16, COLORS.ink, 'center', '500');
    text(ctx, '☁️ ' + level.fogTraps + ' kabut · ⏰ ' + fmtTime(level.time), x + 114, y + 144, 16, COLORS.ink, 'center', '500');
    state.buttons.push({ x, y, w: 228, h: 176, action: 'level:' + i });
  });
  text(ctx, 'Klik kartu level atau tekan 1–5 · ENTER = mulai Level 1', 640, 404, 20, COLORS.blue, 'center');

  const col = (title, list, x) => {
    text(ctx, title, x, 442, 22, COLORS.gold);
    list.forEach((item, i) => {
      text(ctx, item.icon + ' ' + item.name + ' — ' + item.blurb, x, 470 + i * 23, 15.5, COLORS.ink, 'left', '500');
    });
  };
  col('🧰 9 ALAT DI LORONG', TOOLS, 40);
  col('⚠️ 6 BAHAYA PASAR MALAM', HAZARDS, 680);
  text(ctx, 'Jalan: WASD / panah · Klik sel mana pun: jalan otomatis ke sana · SHIFT: lari · C: kapur · P: jeda · R: ulang',
    640, 692, 18, COLORS.muted, 'center', '500');
}

function drawFinish(state, ctx, run) {
  ctx.fillStyle = 'rgba(8,12,18,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 290, y = 120, w = 700, h = 470;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = run.won ? COLORS.gold : COLORS.red;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (run.won) {
    text(ctx, '🎉 KELUAR! ' + run.level.name + ' selesai', 640, y + 56, 31, COLORS.gold, 'center');
    text(ctx, '★'.repeat(run.stars) + '☆'.repeat(3 - run.stars), 640, y + 112, 52, COLORS.gold, 'center');
  } else {
    text(ctx, '🌙 Pasar sudah tutup…', 640, y + 56, 36, COLORS.red, 'center');
    text(ctx, run.hearts <= 0 ? 'Nyawa habis ditangkap penjaga.' : 'Waktu habis di tengah lorong.', 640, y + 112, 22, COLORS.ink, 'center', '500');
  }
  const rows = [
    ['⏰ Waktu run', fmtTime(run.elapsed) + '  (sisa ' + fmtTime(run.timeLeft) + ')'],
    ['👣 Langkah', String(run.steps) + ' langkah · ' + run.bumps + ' nabrak dinding'],
    ['🗺️ Peta terisi', exploredPercent(run) + '% lorong terpetakan'],
    ['🗝 Kunci', run.keysGot + '/' + run.keysNeed + ' kunci perunggu'],
    ['👮 Tertangkap', run.caught + '× oleh penjaga pasar'],
    ['🪙 Skor akhir', String(run.score)],
  ];
  rows.forEach((row, i) => {
    text(ctx, row[0], x + 70, y + 168 + i * 38, 21, COLORS.muted);
    text(ctx, row[1], x + w - 70, y + 168 + i * 38, 21, COLORS.ink, 'right');
  });
  if (run.won && run.levelIndex < LEVELS.length - 1) {
    button(state, ctx, x + 40, y + h - 76, 210, 52, '▶ Level berikutnya', 'next', '#2e7d6b');
  } else if (run.won) {
    text(ctx, '🏆 Semua 5 level tamat — Raja Lentera!', x + 145, y + h - 50, 20, COLORS.gold, 'center');
  }
  button(state, ctx, x + w - 250, y + h - 76, 210, 52, run.won ? '↻ Main lagi' : '↻ Coba lagi', 'restart');
  button(state, ctx, x + w / 2 - 80, y + h - 76, 160, 52, 'Menu (M)', 'menu');
}

export function draw(state, ctx) {
  state.buttons = [];
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // String lights across the top, like the real pasar malam.
  for (let i = 0; i < 32; i++) {
    const lx = 20 + i * 40;
    const ly = 8 + Math.sin(i * 1.7) * 4;
    ctx.fillStyle = ['#ffd782', '#ff8fb3', '#5ec8ff', '#57d38c'][i % 4];
    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHeader(state, ctx);
  if (state.screen === 'menu') {
    drawMenu(state, ctx);
    return;
  }
  drawMaze(state, ctx, state.run);
  drawPanel(state, ctx, state.run);
  drawMessage(state, ctx, state.run);
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(8,12,18,0.7)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, '⏸ JEDA', 640, 320, 54, COLORS.gold, 'center');
    text(ctx, 'Tekan P untuk lanjut · R ulang · M menu', 640, 380, 22, COLORS.ink, 'center', '500');
  }
  if (state.screen === 'finish') drawFinish(state, ctx, state.run);
}
