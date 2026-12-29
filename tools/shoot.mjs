// Takes the listing's screenshots from the running game: node tools/shoot.mjs (needs Playwright and Chromium).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const MAX_BYTES = 262_144, PORT = 8318;
const root = join(import.meta.dirname, '..');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const server = spawn(process.execPath, [join(root, 'serve.ts'), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready) => server.stdout.once('data', ready));
mkdirSync(join(root, 'screenshots'), { recursive: true });
const browser = await chromium.launch();

await Promise.all(shots.map(async ({ name, query }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`http://localhost:${PORT}/${query}`, { timeout: 90_000 });
  await page.waitForFunction(() => window.inkReady, undefined, { timeout: 90_000 });
  let quality = 94, image;
  do image = await page.screenshot({ type: 'jpeg', quality: quality -= 2 }); while (image.length > MAX_BYTES);
  writeFileSync(join(root, 'screenshots', name), image);
  console.log(`${name}: ${image.length} bytes at quality ${quality}`);
}));
await browser.close();
server.kill();
