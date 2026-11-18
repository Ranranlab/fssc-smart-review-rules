(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const W = window;
  const log = [];
  // dismiss dialog if any
  const okBtn = [...document.querySelectorAll('div.FD26IYC-D-c')].find((e) => (e.innerText || '').trim() === '确定');
  if (okBtn) {
    const r = okBtn.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: W, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 };
    ['mousedown', 'mouseup', 'click'].forEach((t) => okBtn.dispatchEvent(new W.MouseEvent(t, { ...o, buttons: t === 'mousedown' ? 1 : 0 })));
    await sleep(600);
    log.push('dismissed dialog');
  }
  return { log, dialogsLeft: [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /不存在|不能为空/.test(e.innerText || '')).length };
})()
