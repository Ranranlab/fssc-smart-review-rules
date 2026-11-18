(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const W = window;
  const log = [];
  const click = (el) => {
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: W, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 };
    ['mousedown', 'mouseup', 'click'].forEach((t) => el.dispatchEvent(new W.MouseEvent(t, { ...o, buttons: t === 'mousedown' ? 1 : 0 })));
  };
  const hover = (el) => {
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: W, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 };
    el.dispatchEvent(new W.MouseEvent('mouseover', o));
    el.dispatchEvent(new W.MouseEvent('mousemove', o));
  };
  const byText = (t) => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === t);
  const menus = () => [...document.querySelectorAll('.dropdown-menu')].filter((m) => getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().width > 50);
  const findIn = (menu, t) => [...menu.querySelectorAll('li,a,span')].find((e) => e.offsetParent && (e.innerText || '').trim() === t);

  async function pickFromMenu(group, field) {
    // ensure a menu is open; if root items present, hover 附件影像
    let ms = menus();
    if (!ms.length) { log.push('FAIL no menu for ' + group); return false; }
    let last = ms[ms.length - 1];
    if (findIn(last, '附件影像')) {
      hover(findIn(last, '附件影像'));
      await sleep(800);
      ms = menus();
      last = ms[ms.length - 1];
    }
    const grp = findIn(last, group);
    if (!grp) { log.push('FAIL no group ' + group + ' :: ' + (last.innerText || '').replace(/\s+/g, ' ').slice(0, 60)); return false; }
    hover(grp);
    await sleep(800);
    ms = menus();
    last = ms[ms.length - 1];
    const fld = findIn(last, field);
    if (!fld) { log.push('FAIL no field ' + field + ' :: ' + (last.innerText || '').replace(/\s+/g, ' ').slice(0, 60)); return false; }
    click(fld);
    await sleep(700);
    return (document.body.innerText || '').includes('附件影像.' + group + '.' + field);
  }

  // 1 add condition
  const join = document.querySelector('span.rule-join-container');
  if (!join) return { log: ['FAIL no join'] };
  click(join); await sleep(500);
  let it = findIn(menus()[0] || document.body, '添加条件');
  if (!it) return { log: log.concat(['FAIL no 添加条件']) };
  click(it); await sleep(600);
  log.push('OK add condition');

  // 2 left type
  let ph = byText('请选择类型')[0];
  if (!ph) return { log: log.concat(['FAIL no 请选择类型']) };
  click(ph); await sleep(600);
  it = findIn(menus()[menus().length - 1], '选择单据字段');
  if (!it) return { log: log.concat(['FAIL no 选择单据字段']) };
  click(it); await sleep(700);
  log.push('OK left type');

  // 3 left: open placeholder, choose 附件影像, then drill
  let place = byText('请选择单据字段')[0];
  if (!place) return { log: log.concat(['FAIL no left placeholder']) };
  click(place); await sleep(700);
  let ms = menus();
  let last = ms[ms.length - 1];
  let root = last ? findIn(last, '附件影像') : null;
  if (!root) return { log: log.concat(['FAIL no 附件影像 root']) };
  click(root); await sleep(700);
  const lab = byText('附件影像.未设置变量')[0];
  if (!lab) return { log: log.concat(['FAIL no label after root']) };
  click(lab); await sleep(800);
  const leftOk = await pickFromMenu('付款凭证', '支付时间');
  log.push((leftOk ? 'OK' : 'FAIL') + ' left field');

  // 4 operator
  const op = byText('请选择比较操作符')[0];
  if (!op) return { log: log.concat(['FAIL no operator']) };
  click(op); await sleep(600);
  it = findIn(menus()[menus().length - 1], '小于');
  if (!it) return { log: log.concat(['FAIL no 小于']) };
  click(it); await sleep(600);
  log.push('OK operator');

  // 5 right type
  const vt = byText('选择值类型')[0];
  if (!vt) return { log: log.concat(['FAIL no 选择值类型']) };
  click(vt); await sleep(600);
  it = findIn(menus()[menus().length - 1], '选择单据字段');
  if (!it) return { log: log.concat(['FAIL no right 选择单据字段']) };
  click(it); await sleep(700);
  log.push('OK right type');

  // 6 right: placeholder -> 附件影像 -> 差旅费发票.开票日期
  place = byText('请选择单据字段')[0];
  if (!place) return { log: log.concat(['FAIL no right placeholder']) };
  click(place); await sleep(700);
  ms = menus();
  last = ms[ms.length - 1];
  root = last ? findIn(last, '附件影像') : null;
  if (!root) return { log: log.concat(['FAIL no right 附件影像']) };
  click(root); await sleep(700);
  const lab2 = byText('附件影像.未设置变量')[0];
  if (!lab2) return { log: log.concat(['FAIL no right label']) };
  click(lab2); await sleep(800);
  const rightOk = await pickFromMenu('差旅费发票', '开票日期');
  log.push((rightOk ? 'OK' : 'FAIL') + ' right field');

  return { log, text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 260) };
})()
