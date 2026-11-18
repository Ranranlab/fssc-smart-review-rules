// Minimal Playwright-over-CDP helper for driving the agent browser.
// Usage: node cdp.cjs <cmd> [args...]
//   list | frames
//   shot <file> [full]
//   eval "<js expr>" | evalfile <file.js>      (last expression is returned)
//   text [maxChars] | html <file>
//   nav <url>
//   click <selector> | clicktext <text> | dblclick <selector>
//   fill <selector> <value> | press <selector> <key>
//   wait <selector> [timeoutMs] | waitms <ms> | va <selector>   (value+attrs)
// Env: CDP_PAGE = page index or url substring (default: last page)
//      CDP_FRAME = frame url substring (default: main frame)
const PW = 'D:/AI/deepseek-harness-master/apps/web/node_modules/playwright';
const { chromium } = require(PW);
const CDP = process.env.CDP_URL || 'http://127.0.0.1:9333';
const fs = require('fs');

(async () => {
  const [cmd, ...args] = process.argv.slice(2);
  const browser = await chromium.connectOverCDP(CDP);
  const ctx = browser.contexts()[0];

  function pickPage() {
    const pages = ctx.pages();
    const sel = process.env.CDP_PAGE;
    if (sel === undefined || sel === '') return pages[pages.length - 1];
    if (/^\d+$/.test(sel)) return pages[Number(sel)] || pages[pages.length - 1];
    const t = sel.toLowerCase();
    return pages.find((p) => p.url().toLowerCase().includes(t)) || pages[pages.length - 1];
  }
  let page;
  function pickFrame() {
    const sel = process.env.CDP_FRAME;
    if (!sel) return page.mainFrame();
    const t = sel.toLowerCase();
    const f = page.frames().find((x) => x.url().toLowerCase().includes(t));
    if (!f) throw new Error('frame not found: ' + sel + ' | have: ' + page.frames().map((x) => x.url()).join(' , '));
    return f;
  }
  const out = (v) => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));

  if (cmd === 'list') {
    for (const [i, p] of ctx.pages().entries()) {
      let title = '';
      try { title = await p.title(); } catch {}
      console.log(`${i}\t${title}\t${p.url()}`);
    }
    await browser.close();
    return;
  }

  page = pickPage();

  if (cmd === 'frames') {
    for (const f of page.frames()) console.log(f.url());
  } else if (cmd === 'shot') {
    try { await page.bringToFront(); } catch {}
    await page.screenshot({ path: args[0], fullPage: args[1] === 'full', timeout: 60000, animations: 'disabled', caret: 'hide' });
    console.log('shot ->', args[0], '| url =', page.url());
  } else if (cmd === 'eval') {
    out(await pickFrame().evaluate(args.join(' ')));
  } else if (cmd === 'evalfile') {
    out(await pickFrame().evaluate(fs.readFileSync(args[0], 'utf8')));
  } else if (cmd === 'text') {
    console.log((await pickFrame().evaluate('document.body.innerText')).slice(0, Number(args[0] || 4000)));
  } else if (cmd === 'html') {
    fs.writeFileSync(args[0], await pickFrame().content(), 'utf8');
    console.log('html ->', args[0]);
  } else if (cmd === 'nav') {
    await page.goto(args[0], { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log('nav ->', page.url());
  } else if (cmd === 'click') {
    const f = pickFrame();
    await f.locator(args[0]).first().click({ timeout: 20000 });
    console.log('clicked', args[0]);
  } else if (cmd === 'dblclick') {
    const f = pickFrame();
    await f.locator(args[0]).first().dblclick({ timeout: 20000 });
    console.log('dblclicked', args[0]);
  } else if (cmd === 'clicktext') {
    const f = pickFrame();
    await f.getByText(args[0], { exact: false }).first().click({ timeout: 20000 });
    console.log('clicked text', args[0]);
  } else if (cmd === 'fill') {
    const f = pickFrame();
    await f.locator(args[0]).first().fill(args[1], { timeout: 20000 });
    console.log('filled', args[0]);
  } else if (cmd === 'press') {
    const f = pickFrame();
    await f.locator(args[0]).first().press(args[1], { timeout: 20000 });
    console.log('pressed', args[1]);
  } else if (cmd === 'wait') {
    const f = pickFrame();
    await f.locator(args[0]).first().waitFor({ state: 'visible', timeout: Number(args[1] || 30000) });
    console.log('visible', args[0]);
  } else if (cmd === 'waitms') {
    await page.waitForTimeout(Number(args[0] || 1000));
    console.log('waited', args[0]);
  } else if (cmd === 'va') {
    const f = pickFrame();
    out(await f.locator(args[0]).first().evaluate((el) => ({
      tag: el.tagName, type: el.type, name: el.name, id: el.id, cls: el.className,
      text: (el.innerText || '').slice(0, 120), value: el.value,
      attrs: Array.from(el.attributes).map((a) => a.name + '=' + a.value).slice(0, 12),
    })));
  } else {
    console.log('unknown cmd:', cmd);
  }
  await browser.close(); // detaches; the real Chrome window keeps running
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
