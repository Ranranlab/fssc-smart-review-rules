// Horizontal wheel over a point: node pw3.cjs <x> <y> <dx>
const PW = 'D:/AI/deepseek-harness-master/apps/web/node_modules/playwright';
const { chromium } = require(PW);
const CDP = process.env.CDP_URL || 'http://127.0.0.1:9333';

(async () => {
  const [x, y, dx] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4] || 600)];
  const browser = await chromium.connectOverCDP(CDP);
  const ctx = browser.contexts()[0];
  const page = ctx.pages().find(p => p.url().includes('CSCPortal')) || ctx.pages()[ctx.pages().length - 1];
  await page.bringToFront();
  await page.mouse.move(x, y);
  await page.mouse.wheel(dx, 0);
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const row = [...document.querySelectorAll('tr.FD26IYC-O-l')][6];
    const c = row ? row.children[9].getBoundingClientRect() : null;
    return c ? { x: Math.round(c.x), y: Math.round(c.y) } : null;
  });
  console.log('after wheel, cell9 at', JSON.stringify(info));
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
