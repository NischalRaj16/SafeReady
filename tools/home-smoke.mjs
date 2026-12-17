import { server } from '../server.mjs';
import { stopEmotion } from '../emotion.mjs';
import { once } from 'node:events';
import { chromium } from 'file:///C:/Users/kraj8/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core/index.mjs';

server.listen(0, '127.0.0.1');
console.log('Starting smoke server');
await once(server, 'listening');
console.log('Smoke server ready');
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, timeout: 12000, args: ['--no-sandbox', '--disable-gpu'] });
console.log('Browser ready');
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    console.log('Opening home at', width);
    await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.locator('.home-cat-card img').waitFor();
    if (!(await page.locator('.home-cat-card img').evaluate(image => image.complete && image.naturalWidth > 0))) throw Error('Captain Cat image failed to load');
    if (!(await page.locator('.home-cat-card img').evaluate(image => image.currentSrc.endsWith('/assets/captain-cat-hello.gif')))) throw Error('Captain Cat hello GIF not selected');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Horizontal overflow at ' + width);
    await page.locator('.choice.good').click();
    await page.locator('#weather').waitFor();
    await page.locator('a[href="#home"]').first().click();
    await page.locator('.choice.help').click();
    await page.locator('.more-situations summary').click();
    await page.locator('[data-sample="3"]').click();
    await page.locator('#result-heading').waitFor();
    await page.locator('.more-tools summary').click();
    if (!(await page.locator('#role').isVisible())) throw Error('Optional tools did not open');
    await page.locator('#situation').fill('The building shook and I cannot reach my brother.');
    await page.locator('#situation-form button[type="submit"]').click();
    await page.locator('.cat-reply img').waitFor();
    await page.locator('#result-heading').waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Guide overflow at ' + width);
    if (errors.length) throw Error(errors.join('; '));
    console.log('Home, explore, help, Captain Cat result, layout OK at', width);
    await page.close();
  }
  const stillPage = await browser.newPage({ reducedMotion: 'reduce' });
  await stillPage.goto(base, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await stillPage.locator('.home-cat-card img').waitFor();
  if (!(await stillPage.locator('.home-cat-card img').evaluate(image => image.currentSrc.endsWith('/assets/captain-cat-3d.png')))) throw Error('Reduced-motion still image not selected');
  console.log('Reduced-motion still image OK');
  await stillPage.close();
} finally {
  await browser.close();
  stopEmotion();
  await new Promise(resolve => server.close(resolve));
}
