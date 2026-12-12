// shots.mjs — real screenshots of game/ via headless Chromium (not shipped
// in game/; the hand-in copies only game/ and screenshots/).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('/home/hatch/workspace/makefun-game/node_modules/');
const { chromium } = require('playwright-core');
const shots = [
  ['1-play.jpg', '?scene=play'],
  ['2-menu.jpg', '?scene=menu'],
  ['3-deep.jpg', '?scene=deep'],
  ['4-win.jpg', '?scene=win'],
];
const browser = await chromium.launch({
  executablePath: '/opt/hatch/bin/hatch-chromium-sandbox',
  args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGEERR:', m.text().slice(0, 300)); });
page.on('pageerror', (e) => console.log('PAGEEXC:', String(e).slice(0, 300)));
for (const [name, query] of shots) {
  await page.goto('file:///home/hatch/workspace/makefun-best-maze-game-20261212-1200/game/index.html' + query, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  let q = 92, buf;
  do { buf = await page.screenshot({ type: 'jpeg', quality: q }); q -= 10; } while (buf.length > 250000 && q >= 40);
  writeFileSync('screenshots/' + name, buf);
  console.log(name, buf.length, 'final-q=' + (q + 10));
}
await browser.close();
console.log('shots done');
