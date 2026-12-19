/* Renders the two real-template interfaces (storefront, dashboard) to images the film draws, plus the
   positions of every element the film animates over them (values, buttons, nav items), as JSON.
   node tools/capture_ui.js   -> assets/ui/*.png + assets/ui/ui.json */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const { start } = require('./server');
const OUT = path.resolve(__dirname, '../assets/ui');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { srv, url } = await start(path.resolve(__dirname, '../../..'));      // root: selmo-ad
  const b = await chromium.launch();
  const meta = {};
  const rect = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height]; };

  // ---- storefront: one tall page at 3x
  {
    const p = await b.newPage({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 3 });
    await p.goto(url + '/advert02/ui/store.html'); await p.waitForSelector('body[data-ready="1"]');
    const m = await p.evaluate(() => {
      const R = el => { const r = el.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height]; };
      const q = s => R(document.querySelector(s));
      const cards = {};
      document.querySelectorAll('.card').forEach(c => { cards[c.id.slice(5)] = { card: R(c), im: R(c.querySelector('.im')), t: R(c.querySelector('.t')), p: R(c.querySelector('.pr')), add: R(c.querySelector('.add')) }; });
      return { w: 412, h: document.documentElement.scrollHeight, ticker: q('#ticker'), hero: q('#hero'), shop: q('#shop'), cart: q('#cart'), sec: q('#secTop'), cards };
    });
    await p.screenshot({ path: path.join(OUT, 'store@3x.png'), fullPage: true });
    // the same page without the ticker's text, so the film can scroll the ticker itself
    await p.addStyleTag({ content: '.ticker span{visibility:hidden}' });
    await p.screenshot({ path: path.join(OUT, 'store_noticker@3x.png'), fullPage: true });
    meta.store = Object.assign(m, { scale: 3 });
    await p.close();
  }
  // ---- dashboard: the real Overview layout at 2x, with Nkem Studio's demo figures
  {
    const thumbs = JSON.stringify({ black: '../assets/gen/product/tote_black.jpg', tan: '../assets/gen/product/tote_tan.jpg', brown: '../assets/gen/product/tote_brown.jpg', scarf: '../assets/gen/product/scarf_indigo.jpg' });
    const p = await b.newPage({ viewport: { width: 1918, height: 945 }, deviceScaleFactor: 2 });
    await p.goto(url + '/advert02/ui/dashboard.html?thumbs=' + encodeURIComponent(thumbs)); await p.waitForSelector('body[data-ready="1"]');
    const m = await p.evaluate(() => {
      const R = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
      const st = el => { const c = getComputedStyle(el); return { size: parseFloat(c.fontSize), wt: +c.fontWeight, color: c.color, ls: c.letterSpacing }; };
      const vals = {};
      ['c1', 'c2', 'c3', 'c4'].forEach(id => { const v = document.querySelector('#' + id + ' .v'); vals[id] = { r: R(v), text: v.textContent, f: st(v), card: R(document.getElementById(id)) }; });
      const rb = document.getElementById('revBig'); vals.rev = { r: R(rb), text: rb.textContent, f: st(rb) };
      const nav = {}; document.querySelectorAll('aside nav a').forEach(a => { nav[a.textContent.trim().replace(/\s+/g, ' ')] = R(a); });
      const svg = document.getElementById('chart'); const path = svg.querySelectorAll('path'); const line = path[path.length - 1];
      const orders = [...document.querySelectorAll('#orders .ord')].map(R);
      return { w: 1918, h: 945, vals, nav, chart: { r: R(svg), vb: [640, 200], d: line.getAttribute('d'), area: path[0].getAttribute('d'), dot: [+svg.querySelector('circle').getAttribute('cx'), +svg.querySelector('circle').getAttribute('cy')] }, orders, ordersCard: R(document.getElementById('orders')), rev: R(document.getElementById('rev')) };
    });
    await p.screenshot({ path: path.join(OUT, 'dash_full@2x.png') });
    await p.evaluate(() => { document.querySelectorAll('#orders .ord')[0].style.visibility = 'hidden'; });
    await p.screenshot({ path: path.join(OUT, 'dash_norow@2x.png') });
    await p.evaluate(() => { document.querySelectorAll('#orders .ord')[0].style.visibility = 'visible'; });
    // base layer: the numbers, the trend line and the newest order are drawn by the film (count-ups, line draw, arrival)
    await p.addStyleTag({ content: '.stat .v,#revBig{visibility:hidden}#chart path,#chart circle{visibility:hidden}' });
    await p.screenshot({ path: path.join(OUT, 'dash_base@2x.png') });
    await p.addStyleTag({ content: '#orders .ord:nth-of-type(1){visibility:hidden}' });
    await p.evaluate(() => { const o = document.querySelectorAll('#orders .ord'); o[0].style.visibility = 'hidden'; });
    meta.dash = Object.assign(m, { scale: 2 });
    // the newest order row on its own, for its arrival animation
    const r0 = m.orders[0];
    await p.addStyleTag({ content: '#orders .ord:first-of-type{visibility:visible!important}' });
    await p.evaluate(() => { document.querySelectorAll('#orders .ord')[0].style.visibility = 'visible'; });
    await p.screenshot({ path: path.join(OUT, 'dash_order0@2x.png'), clip: { x: r0[0], y: r0[1], width: r0[2], height: r0[3] } });
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, 'ui.json'), JSON.stringify(meta, null, 1));
  await b.close(); srv.close();
  console.log('ok', Object.keys(meta));
})().catch(e => { console.error(e); process.exit(1); });
