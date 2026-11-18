// Extra Playwright-over-CDP helpers: press / clickxy / clickforce / drag / wheel / typexy
// Usage: node pw2.cjs <cmd> [args...]
const PW = 'D:/AI/deepseek-harness-master/apps/web/node_modules/playwright';
const { chromium } = require(PW);
const CDP = process.env.CDP_URL || 'http://127.0.0.1:9333';

(async () => {
  const [cmd, ...args] = process.argv.slice(2);
  const browser = await chromium.connectOverCDP(CDP);
  const ctx = browser.contexts()[0];
  const pages = ctx.pages();
  const sel = process.env.CDP_PAGE;
  let page = pages[pages.length - 1];
  if (sel) page = /^\d+$/.test(sel) ? pages[Number(sel)] : (pages.find(p => p.url().includes(sel)) || page);

  if (cmd === 'press') {
    if (process.env.CDP_FRAME) {
      const f = page.frames().find(x => x.url().toLowerCase().includes(process.env.CDP_FRAME.toLowerCase())) || page.mainFrame();
      await f.press(args[0], args[1] || 'Escape');
    } else {
      await page.keyboard.press(args[0]);
    }
    console.log('pressed', args[0]);
  } else if (cmd === 'clickxy') {
    await page.mouse.click(Number(args[0]), Number(args[1]));
    console.log('clicked at', args[0], args[1]);
  } else if (cmd === 'dblclickxy') {
    await page.mouse.dblclick(Number(args[0]), Number(args[1]));
    console.log('dblclicked at', args[0], args[1]);
  } else if (cmd === 'clickforce') {
    const f = process.env.CDP_FRAME
      ? (page.frames().find(x => x.url().toLowerCase().includes(process.env.CDP_FRAME.toLowerCase())) || page.mainFrame())
      : page.mainFrame();
    await f.locator(args[0]).first().click({ force: true, timeout: 15000 });
    console.log('force-clicked', args[0]);
  } else if (cmd === 'typexy') {
    await page.mouse.click(Number(args[0]), Number(args[1]));
    await page.keyboard.type(args[2]);
    console.log('typed at', args[0], args[1]);
  } else if (cmd === 'typestr') {
    await page.keyboard.type(args[0]);
    console.log('typed string');
  } else if (cmd === 'wheel') {
    await page.mouse.move(Number(args[0]), Number(args[1]));
    await page.mouse.wheel(0, Number(args[2] || 200));
    console.log('wheel');
  } else {
    console.log('unknown', cmd);
  }
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
