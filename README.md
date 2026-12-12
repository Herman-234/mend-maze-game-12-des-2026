# Lorong Lentera — 12 Gerbang, 9 Kunci Perunggu, 18 Jebakan Kabut: Maze Pasar Malam

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Herman-234/mend-maze-game-12-des-2026/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Herman-234/mend-maze-game-12-des-2026/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Entry for [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) — $100, 50 paid places.

## The game

The night market is about to close. Carry your lantern through its alleys,
collect the bronze keys hidden in dead ends, chart the maze on your map as
you walk, dodge the market guards, and get out through the golden gate
before the clock runs out. A complete maze game: a maze you can see, a way
out marked and locked until it is worth finding, a map that fills as you
go, and every run timed and counted (clock, steps, wall bumps, captures,
explored %, score, stars).

- **5 levels**: Gerbang Bambu, Gang Warung Kopi, Pasar Kembang, Gudang
  Rempah, Menara Lentera — bigger mazes, more keys, more guards.
- **12 named gates**: Gerbang Bambu, Kopi, Melati, Cengkeh, Lentera, Becak,
  Layangan, Ketupat, Suling, Angklung, Batik, Fajar.
- **9 bronze keys** across the campaign, hidden in far dead ends; the exit
  gate stays locked (🔒 KELUAR) until every key of the level is yours.
- **9 tools**: Kunci Perunggu, Minyak Lentera (lantern oil — wider light,
  faster mapping), Jam Pasir (+20s), Sepatu Lari (speed), Kapur Jalan
  (chalk marks for dead ends), Kompas Bambu (exit arrow), Jantung Berani
  (+1 heart), Koin Pasar (score), Gulungan Peta (reveals a map patch).
- **6 hazards**: Penjaga Pasar (guards patrol; caught = −1 heart, −10s,
  back to the entrance, map kept), 18 Jebakan Kabut (fog traps dim the
  lantern), Lumpur Sawah (mud slows steps), locked gate, dark uncharted
  alleys, and the closing-time clock.
- Seeded mazes (same on every machine), loops knocked through walls so a
  wrong turn is a choice, click-any-cell BFS auto-walk, sprint stamina,
  synthesised WebAudio sounds — no assets, no network.

## Controls

Move: WASD / arrow keys · Click a cell: walk there automatically ·
SHIFT: sprint (stamina) · C: chalk-mark this cell · P: pause · R: restart ·
M: menu. Menu: click a level card or press 1–5, ENTER starts level 1.

## Play

Open `game/index.html` in a desktop browser. No network needed. `main.ts`
hands the game in: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` — run
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
