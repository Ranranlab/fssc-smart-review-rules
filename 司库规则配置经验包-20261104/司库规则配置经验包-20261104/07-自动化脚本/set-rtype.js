(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const W = window;
  const log = [];
  const click = (el) => {
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: W, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 };
    ['mousedown', 'mouseup', 'click'].forEach((t) => el.dispatchEvent(new W.MouseEvent(t, { ...o, buttons: t === 'mousedown' ? 1 : 0 })));
  };
  const rows = () => [...document.querySelectorAll('tr.FD26IYC-O-l')];
  const row = rows()[6];
  const cell = row.children[9];
  const cr = cell.getBoundingClientRect();
  // click the cell
  const target = document.elementFromPoint(cr.x + 20, cr.y + cr.height / 2) || cell;
  click(target);
  await sleep(600);
  let inp = cell.querySelector('input') || [...document.querySelectorAll('input.FD26IYC-K-d')].find((e) => e.offsetParent);
  if (!inp) {
    const el = document.elementFromPoint(cr.x + 20, cr.y + cr.height / 2);
    log.push('no input after click; hit=' + (el ? el.tagName + '.' + el.className : 'null'));
    return { log };
  }
  log.push('input found, val=' + inp.value);
  const setter = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value').set;
  inp.focus();
  setter.call(inp, '业务合规性规则');
  inp.dispatchEvent(new W.Event('input', { bubbles: true }));
  inp.dispatchEvent(new W.Event('change', { bubbles: true }));
  await sleep(300);
  inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true }));
  inp.dispatchEvent(new W.KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, which: 13, bubbles: true }));
  await sleep(300);
  inp.blur();
  await sleep(400);
  return { log, cell9: (row.children[9].innerText || '').trim(), val: inp.value };
})()
