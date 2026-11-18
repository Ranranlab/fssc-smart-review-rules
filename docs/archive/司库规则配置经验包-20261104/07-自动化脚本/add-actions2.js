(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const W = window;
  const log = [];
  const click = (el) => {
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: W, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 };
    ['mousedown', 'mouseup', 'click'].forEach((t) => el.dispatchEvent(new W.MouseEvent(t, { ...o, buttons: t === 'mousedown' ? 1 : 0 })));
  };
  const byText = (t) => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === t);
  const menus = () => [...document.querySelectorAll('.dropdown-menu')].filter((m) => getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().width > 50);
  const findIn = (menu, t) => menu ? [...menu.querySelectorAll('li,a,span')].find((e) => e.offsetParent && (e.innerText || '').trim() === t) : null;
  const setTa = (ta, v) => {
    const setter = Object.getOwnPropertyDescriptor(W.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, v);
    ta.dispatchEvent(new W.Event('input', { bubbles: true }));
    ta.dispatchEvent(new W.Event('change', { bubbles: true }));
    ta.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    ta.blur();
  };

  async function addAction(which, message) {
    const spans = [...document.querySelectorAll('span.rule-add-action')].filter((e) => e.offsetParent && /添加动作/.test(e.innerText || ''));
    const span = which === 'else' ? spans[spans.length - 1] : spans[0];
    if (!span) { log.push('FAIL no ' + which + ' span'); return false; }
    click(span); await sleep(700);
    const phs = byText('请选择动作类型');
    if (!phs.length) { log.push('FAIL no action placeholder ' + which); return false; }
    click(phs[phs.length - 1]); await sleep(700);
    let it = findIn(menus()[menus().length - 1], '信息输出');
    if (!it) { log.push('FAIL no 信息输出 ' + which); return false; }
    click(it); await sleep(700);
    const vts = byText('选择值类型');
    if (!vts.length) { log.push('FAIL no action value type ' + which); return false; }
    click(vts[vts.length - 1]); await sleep(700);
    it = findIn(menus()[menus().length - 1], '输入值');
    if (!it) { log.push('FAIL no 输入值 ' + which); return false; }
    click(it); await sleep(700);
    const ins = byText('请输入值');
    if (ins.length) { click(ins[ins.length - 1]); await sleep(500); }
    const tas = [...document.querySelectorAll('textarea')].filter((e) => e.offsetParent);
    const ta = tas[tas.length - 1];
    if (!ta) { log.push('FAIL no textarea ' + which); return false; }
    setTa(ta, message);
    await sleep(600);
    return (document.body.innerText || '').includes(message);
  }

  const elseOk = await addAction('else', '支付时间晚于或等于开票时间，请核实');
  log.push((elseOk ? 'OK' : 'FAIL') + ' else action');
  const thenOk = await addAction('then', '支付时间早于开票时间，检查通过');
  log.push((thenOk ? 'OK' : 'FAIL') + ' then action');
  return { log, text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 340) };
})()
