/* Selmo's interfaces, redrawn for the film from the product's own screens and the site's interface cards
   (fonts, card style, wording and numbers as Selmo shows them). Each function draws one screen or panel into
   a canvas from a plain state object; film.js decides the state from t. Navy/lime only; the only third-party logos are the five courier logos useselmo.com shows. */
const UI = (() => {
  let A = null, PM = null;
  const cache = new Map();
  let PFX = '';
  // a canvas with a logical size (w x h) drawn at k x resolution (PFX keeps a second copy apart, e.g. the carousel's)
  function surf(key, w, h, k = 2) {
    key = PFX + key;
    let s = cache.get(key);
    if (!s) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); s = { c, ctx: c.getContext('2d'), w, h, k }; cache.set(key, s); }
    s.ctx.setTransform(s.k, 0, 0, s.k, 0, 0); s.ctx.globalAlpha = 1; s.ctx.filter = 'none'; shadow(s.ctx, 0);
    return s;
  }
  const naira = v => '₦' + v.toLocaleString('en-US');
  const line = (c, x0, y0, x1, y1, col = C.s2, w = 1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const stroke = (c, x, y, w, h, r, col = C.s2, lw = 1.5) => { rr(c, x, y, w, h, r); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  function bag(c, key, cx, by, h, sh = .8) {
    const m = PM[key], k = h / PM['tote-black'].h;
    if (sh) { c.save(); c.beginPath(); c.ellipse(cx + h * .03, by - h * .005, (m.baseR[0] - m.baseL[0]) * k * .5, h * .045, 0, 0, Math.PI * 2); c.fillStyle = `rgba(11,20,55,${.16 * sh})`; c.fill(); c.restore(); }
    c.drawImage(A.bags[key], cx - m.baseC[0] * k, by - m.baseC[1] * k, m.w * k, m.h * k);
  }
  function tap(c, x, y, d, r0 = 10, r1 = 30) {             // a finger tap: press shade + ring
    if (d < -.05 || d > .7) return;
    const f = clamp((d + .05) / .15) * (1 - clamp((d - .25) / .3));
    circle(c, x, y, r1 * .75, `rgba(11,20,55,${(.12 * f).toFixed(3)})`);
    if (d > 0) { c.save(); c.globalAlpha = .9 * (1 - d / .7); c.beginPath(); c.arc(x, y, lerp(r0, r1 * 1.4, E.out3(d / .7)), 0, Math.PI * 2); c.strokeStyle = C.l; c.lineWidth = 3; c.stroke(); c.restore(); }
  }
  function pin(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-7, 0, -7, -3, -7, -4); c.arc(0, -4, 7, Math.PI, 0); c.bezierCurveTo(7, -3, 7, 0, 0, 9); c.fillStyle = col; c.fill();
    circle(c, 0, -4, 2.6, '#fff'); c.restore();
  }
  function check(c, x, y, r, bg = C.l, fg = C.m) {
    circle(c, x, y, r, bg); c.beginPath(); c.moveTo(x - r * .42, y + r * .02); c.lineTo(x - r * .1, y + r * .34); c.lineTo(x + r * .45, y - r * .3);
    c.strokeStyle = fg; c.lineWidth = Math.max(2, r * .22); c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function chatIcon(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.roundRect(-11, -9, 22, 16, 6); c.moveTo(-5, 7); c.lineTo(-8, 12); c.lineTo(1, 7);
    c.fillStyle = col; c.fill(); c.restore();
  }
  function statusBar(c, w, tm, dark) {
    const f = dark ? '#fff' : C.m;
    text(c, tm, 26, 30, 15, { fill: f, wt: 700, ls: 0 });
    for (let i = 0; i < 4; i++) c.fillStyle = f, c.fillRect(w - 86 + i * 6, 26 - i * 3, 4, 4 + i * 3);
    fillRR(c, w - 52, 17, 26, 13, 4, f); fillRR(c, w - 50, 19, 18, 9, 2, dark ? '#000' : '#fff'); fillRR(c, w - 50, 19, 16, 9, 2, f);
  }

  // ---------------------------------------------------------------- chat (the storefront chat, Tobi's side)
  const bubbleH = n => 22 + n * 22;
  function chatPanel(c, x, y, w, h, s) {
    fillRR(c, x, y, w, h, 22, '#fff');
    // header: the shop
    circle(c, x + 34, y + 36, 18, C.l); text(c, 'N', x + 34, y + 42, 17, { an: 'center', ls: 0 });
    text(c, 'Nkem Studio', x + 62, y + 33, 16, { ls: 0 }); text(c, s.sub || 'Chat', x + 62, y + 52, 12, { wt: 600, fill: C.s5, ls: 0 });
    c.beginPath(); c.moveTo(x + w - 34, y + 28); c.lineTo(x + w - 22, y + 40); c.moveTo(x + w - 22, y + 28); c.lineTo(x + w - 34, y + 40); c.strokeStyle = C.s5; c.lineWidth = 2; c.stroke();
    line(c, x, y + 70, x + w, y + 70);
    // messages, bottom-up
    c.save(); c.beginPath(); c.rect(x, y + 71, w, h - 71 - 64); c.clip();
    let by = y + h - 76;
    for (let i = s.msgs.length - 1; i >= 0; i--) {
      const m = s.msgs[i], a = m.a === undefined ? 1 : m.a; if (a <= 0) continue;
      let bh, bw;
      if (m.k === 'prod') { bw = 210; bh = 70; }
      else if (m.k === 'typ') { bw = 62; bh = 36; }
      else { setFont(c, 14.5, 500, 0); bw = Math.max(...m.lines.map(l => c.measureText(l).width)) + 26; bh = bubbleH(m.lines.length); }
      const tmh = m.tm ? 16 : 0, me = m.who === 'c';
      const bx = me ? x + w - 14 - bw : x + 14, top = by - tmh - bh;
      c.save(); c.globalAlpha *= clamp(a * 1.6); c.translate(0, (1 - E.out3(a)) * 14);
      if (m.k === 'prod') {
        fillRR(c, bx, top, bw, bh, 14, C.st); stroke(c, bx, top, bw, bh, 14);
        fillRR(c, bx + 8, top + 8, 54, 54, 10, '#fff'); bag(c, 'tote-black', bx + 35, top + 58, 44, .5);
        text(c, 'Èkó Tote', bx + 72, top + 30, 14, { ls: 0 }); text(c, '₦35,000', bx + 72, top + 52, 14, { wt: 600, fill: C.s6, ls: 0 });
      } else if (m.k === 'typ') {
        fillRR(c, bx, top, bw, bh, 18, C.s1);
        for (let k = 0; k < 3; k++) { const ph = ((m.ph || 0) * 2.1 - k * .17) % 1, b = ph > 0 && ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0; c.globalAlpha = clamp(a * 1.6) * (.45 + .55 * b); circle(c, bx + 17 + k * 14, top + 18 - 3 * b, 4.5, C.s5); }
      } else {
        fillRR(c, bx, top, bw, bh, 18, me ? C.m : C.s1);
        m.lines.forEach((l, k) => text(c, l, bx + 13, top + 26 + k * 22, 14.5, { wt: 500, fill: me ? '#fff' : C.m, ls: 0 }));
      }
      if (m.tm) text(c, m.tm, me ? x + w - 16 : x + 16, top + bh + 13, 10.5, { an: me ? 'right' : 'left', wt: 600, fill: C.s5, ls: 0 });
      c.restore();
      by -= (bh + tmh + 10) * E.out3(Math.min(1, a * 1.4));
    }
    c.restore();
    // composer
    fillRR(c, x + 12, y + h - 52, w - 70, 40, 20, C.s1);
    if (s.composer) {
      text(c, s.composer, x + 28, y + h - 26, 14, { wt: 500, ls: 0 });
      if (s.cursor) { setFont(c, 14, 500, 0); c.fillStyle = C.m; c.fillRect(x + 30 + c.measureText(s.composer).width, y + h - 41, 1.6, 19); }
    } else text(c, 'Type a message', x + 28, y + h - 26, 14, { wt: 500, fill: C.s5, ls: 0 });
    circle(c, x + w - 32, y + h - 32, 20, s.composer ? C.l : C.s2);
    c.beginPath(); c.moveTo(x + w - 40, y + h - 32); c.lineTo(x + w - 24, y + h - 32); c.moveTo(x + w - 31, y + h - 39); c.lineTo(x + w - 24, y + h - 32); c.lineTo(x + w - 31, y + h - 25);
    c.strokeStyle = C.m; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke();
    if (s.sendTap !== undefined) tap(c, x + w - 32, y + h - 32, s.sendTap);
  }

  // ---------------------------------------------------------------- the storefront (Tobi's phone): grid -> product -> chat
  const GRID = [
    { key: 'tote-black', name: 'Èkó Tote', price: '₦35,000' }, { key: 'bag-mini', name: 'Mini Bag', price: '₦22,000' },
    { key: 'bag-bucket', name: 'Bucket Bag', price: '₦28,000' }, { key: 'bag-shopper', name: 'Shopper', price: '₦30,000' },
  ];
  function storePage(c, w, s) {
    const so = s.scroll || 0;
    // shop header (store name in the store's colour)
    pin(c, 26, 102, 1.1, C.m); text(c, 'Nkem Studio', 40, 108, 18, { ls: 0 });
    c.save(); c.translate(w - 34, 98); c.beginPath(); c.moveTo(-10, -8); c.lineTo(-7, 6); c.lineTo(8, 6); c.lineTo(10, -4); c.lineTo(-8, -4); c.strokeStyle = C.m; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); circle(c, -5, 11, 2, C.m); circle(c, 6, 11, 2, C.m); c.restore();
    c.save(); c.beginPath(); c.rect(0, 124, w, 800); c.clip(); c.translate(0, -so);
    // banner
    fillRR(c, 16, 132, w - 32, 140, 18, C.m);
    text(c, 'New in', 34, 172, 13, { wt: 700, fill: C.l, ls: 0 }); text(c, 'The Èkó Tote', 34, 200, 22, { fill: '#fff', ls: 0 }); text(c, 'Black · Tan · Brown', 34, 224, 12, { wt: 600, fill: C.s7, ls: 0 });
    bag(c, 'tote-tan', w - 92, 262, 116, 0);
    // categories
    [['tote-black', 'Totes'], ['bag-mini', 'Minis'], ['bag-bucket', 'Buckets'], ['bag-shopper', 'Shoppers']].forEach(([k, n], i) => {
      const cx = 52 + i * 85; circle(c, cx, 318, 30, C.st); c.beginPath(); c.arc(cx, 318, 30, 0, 7); c.strokeStyle = C.s2; c.lineWidth = 1.5; c.stroke();
      c.save(); c.beginPath(); c.arc(cx, 318, 29, 0, 7); c.clip(); bag(c, k, cx, 340, 44, 0); c.restore();
      text(c, n, cx, 366, 11.5, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    });
    text(c, 'Featured Products', 18, 404, 16, { ls: 0 });
    GRID.forEach((g, i) => {
      const gx = 16 + (i % 2) * ((w - 44) / 2 + 12), gy = 420 + Math.floor(i / 2) * 232, gw = (w - 44) / 2;
      if (i === 0 && s.hide0) return;
      fillRR(c, gx, gy, gw, 222, 16, '#fff'); stroke(c, gx, gy, gw, 222, 16);
      fillRR(c, gx + 6, gy + 6, gw - 12, 150, 12, C.st); bag(c, g.key, gx + gw / 2, gy + 146, 112, .6);
      text(c, g.name, gx + 10, gy + 180, 13.5, { ls: 0 }); text(c, g.price, gx + 10, gy + 202, 13, { wt: 600, fill: C.s6, ls: 0 });
    });
    c.restore();
    return so;
  }
  const tileRect = (w, so) => [16, 420 - so, (w - 44) / 2, 222];
  function productPage(c, w, h) {
    fillRR(c, 16, 128, w - 32, 330, 18, C.st); bag(c, 'tote-black', w / 2, 438, 260, .9);
    text(c, 'Èkó Tote', 20, 494, 24, { ls: 0 }); text(c, '₦35,000', 20, 528, 22, { wt: 700, fill: C.m, ls: 0 });
    text(c, 'Colour', 20, 566, 12.5, { wt: 700, fill: C.s5, ls: 0 });
    [C.bk, C.tn, '#7A4A2A'].forEach((cl, i) => circle(c, 34 + i * 38, 594, 13, cl));
    c.beginPath(); c.arc(34, 594, 18, 0, 7); c.strokeStyle = C.m; c.lineWidth = 2; c.stroke();
    text(c, 'Hand-finished leather tote. Fits a 15" laptop.', 20, 640, 13, { wt: 500, fill: C.s6, ls: 0 });
    fillRR(c, 16, 668, w - 104, 50, 25, C.l); text(c, 'Add to cart', (w - 88) / 2, 699, 16, { an: 'center', ls: 0 });
  }
  /* s: {tm, scroll, open (0..1), tileTap (s since), chat (0..1), chatTap (s since), msgs, composer, cursor, sendTap} */
  function shopperScreen(s) {
    const S = surf('shopper', 360, 800), c = S.ctx, w = 360, h = 800;
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    statusBar(c, w, s.tm || '11:47', false);
    fillRR(c, 14, 44, w - 28, 32, 16, C.s1); text(c, 'nkemstudio.com.ng', w / 2, 65, 12.5, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    const op = s.open || 0;
    let so = 0;
    if (op < 1) { c.save(); c.globalAlpha = 1 - clamp(op * 2.2); so = storePage(c, w, Object.assign({}, s, { hide0: op > 0 })); c.restore(); } else storePage(c, w, { scroll: 0, hide0: true }), c.clearRect(0, 0, 0, 0);
    if (op >= 1) { c.fillStyle = '#fff'; c.fillRect(0, 84, w, h); pin(c, 26, 102, 1.1, C.m); text(c, 'Nkem Studio', 40, 108, 18, { ls: 0 }); }
    if (op > 0 && op < 1) {         // the chosen tile grows into the product photo
      const [tx, ty, tw0, th0] = tileRect(w, so), u = E.io3(op);
      c.fillStyle = `rgba(255,255,255,${clamp(op * 2).toFixed(3)})`; c.fillRect(0, 124, w, h);
      const R = [lerp(tx + 6, 16, u), lerp(ty + 6, 128, u), lerp(tw0 - 12, w - 32, u), lerp(150, 330, u)];
      fillRR(c, ...R, lerp(12, 18, u), C.st); bag(c, 'tote-black', R[0] + R[2] / 2, R[1] + R[3] * lerp(140 / 150, 310 / 330, u), lerp(112, 260, u), .9);
      c.save(); c.globalAlpha = clamp((op - .55) / .45); productPage(c, w, h); c.restore();
    }
    if (op >= 1) productPage(c, w, h);
    if (s.tileTap !== undefined && op < .3) { const [tx, ty, tw0] = tileRect(w, so); tap(c, tx + tw0 / 2, ty + 90, s.tileTap, 12, 34); }
    // the chat bubble in the corner
    const ch = s.chat || 0;
    if (ch < 1) {
      const d = s.chatTap === undefined ? -1 : s.chatTap, pr = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0;
      c.save(); c.translate(w - 42, h - 92); c.scale(1 - .1 * pr, 1 - .1 * pr); shadow(c, 1, .4); circle(c, 0, 0, 26, C.l); shadow(c, 0); chatIcon(c, 0, 0, 1, C.m); c.restore();
      if (d > -1) tap(c, w - 42, h - 92, d, 12, 30);
    }
    if (ch > 0) {
      const u = E.io3(ch);
      c.fillStyle = `rgba(11,20,55,${(.35 * u).toFixed(3)})`; c.fillRect(0, 0, w, h);
      shadow(c, 1); chatPanel(c, 8, lerp(h, 300, u), w - 16, h - 308, s); shadow(c, 0);
    }
    return S.c;
  }
  // Tobi's phone at 11:52: the same chat, full screen
  function tobiChatScreen(s) {
    const S = surf('tobichat', 360, 800), c = S.ctx, w = 360, h = 800;
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    statusBar(c, w, s.tm || '11:52', false);
    fillRR(c, 14, 44, w - 28, 32, 16, C.s1); text(c, 'nkemstudio.com.ng', w / 2, 65, 12.5, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    c.fillStyle = `rgba(11,20,55,.35)`; c.fillRect(0, 84, w, h);
    chatPanel(c, 8, 92, w - 16, h - 100, s);
    if (s.dim) { c.fillStyle = `rgba(5,10,30,${(.55 * s.dim).toFixed(3)})`; c.fillRect(0, 0, w, h); }
    return S.c;
  }

  // ---------------------------------------------------------------- lock screens (her phone)
  function lockScreen(s) {
    const S = surf('lock', 360, 800), c = S.ctx, w = 360, h = 800;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, s.day ? '#2a3a80' : '#0B1437'); g.addColorStop(1, s.day ? '#7d8fd0' : '#16225A'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    statusBar(c, w, '', true);
    text(c, s.date || 'Tuesday 12 May', w / 2, 120, 16, { an: 'center', wt: 600, fill: 'rgba(255,255,255,.8)', ls: 0 });
    text(c, s.time, w / 2, 200, 76, { an: 'center', wt: 700, fill: '#fff', ls: -2 });
    (s.notes || []).forEach((n, i) => {
      const a = n.a === undefined ? 1 : n.a; if (a <= 0) return;
      const y = 250 + i * 96 + (1 - E.out3(a)) * -30;
      c.save(); c.globalAlpha = clamp(a * 1.5);
      fillRR(c, 14, y, w - 28, 84, 20, 'rgba(255,255,255,.92)');
      if (n.selmo) c.drawImage(A.logo, 26, y + 14, 26, 26); else { circle(c, 39, y + 27, 13, C.m2); text(c, n.ini || 'T', 39, y + 32, 13, { an: 'center', fill: '#fff', ls: 0 }); }
      text(c, n.app, 62, y + 32, 13, { wt: 700, fill: C.s6, ls: 0 }); text(c, 'now', w - 28, y + 32, 12, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
      text(c, n.title, 26, y + 56, 14.5, { ls: 0 }); text(c, n.body, 26, y + 74, 13.5, { wt: 500, fill: C.s6, ls: 0 });
      c.restore();
    });
    return S.c;
  }

  // ---------------------------------------------------------------- where Amaka lives: three chat surfaces (no third-party logos)
  function channelScreen(i, s) {
    const S = surf('chan' + i, 360, 800), c = S.ctx, w = 360, h = 800;
    c.fillStyle = i === 2 ? '#fff' : C.st; c.fillRect(0, 0, w, h);
    const names = [['Nkem Studio', 'WhatsApp chat'], ['nkemstudio', 'Instagram DM'], ['Nkem Studio', 'Store chat']];
    fillRR(c, 0, 0, w, 150, 0, C.m); statusBar(c, w, '11:53', true);
    circle(c, 46, 100, 26, C.l); text(c, 'N', 46, 109, 24, { an: 'center', ls: 0 });
    text(c, names[i][0], 84, 96, 22, { fill: '#fff', ls: 0 }); text(c, names[i][1], 84, 122, 16, { wt: 600, fill: C.s7, ls: 0 });
    const M = [
      [{ who: 'c', lines: ['Do you deliver', 'to Ikeja?'] }, { who: 'a', lines: ['Yes! Delivery to', 'Ikeja is ₦2,000 🚚'] }],
      [{ who: 'c', lines: ['Is the mini bag', 'in stock?'] }, { who: 'a', lines: ['Yes, 3 left', 'in black 👌🏾'] }],
      [{ who: 'c', lines: ['How much is', 'the Èkó Tote?'] }, { who: 'a', lines: ["It's ₦35,000 💛"] }],
    ][i];
    let y = 190;
    M.forEach((m, k) => {
      const a = k === 0 ? 1 : (s.reply || 0); if (a <= 0) return;
      setFont(c, 24, 500, 0); const bw = Math.max(...m.lines.map(l => c.measureText(l).width)) + 36, bh = 30 + m.lines.length * 32;
      const me = m.who === 'c', bx = me ? w - 18 - bw : 18;
      c.save(); c.globalAlpha = clamp(a * 1.6); c.translate(0, (1 - E.out3(a)) * 14);
      fillRR(c, bx, y, bw, bh, 22, me ? C.m : (i === 2 ? C.s1 : '#fff'));
      m.lines.forEach((l, j) => text(c, l, bx + 18, y + 38 + j * 32, 24, { wt: 500, fill: me ? '#fff' : C.m, ls: 0 }));
      c.restore(); y += bh + 16;
    });
    fillRR(c, 16, h - 76, w - 32, 56, 28, i === 2 ? C.s1 : '#fff');
    return S.c;
  }

  // ---------------------------------------------------------------- platform panels (S9)
  // A. domain: "nkemstudio" + ".com.ng" -> Registered & connected
  function domainPanel(s) {
    const S = surf('domain', 820, 470, 1.6), c = S.ctx, w = 820, h = 470;
    fillRR(c, 0, 0, w, h, 36, '#fff');
    text(c, 'YOUR DOMAIN', 52, 86, 24, { wt: 600, fill: C.s5, ls: 1.5 });
    fillRR(c, 48, 118, w - 96, 96, 28, C.st); stroke(c, 48, 118, w - 96, 96, 28, C.s2, 2);
    const typed = 'nkemstudio'.slice(0, s.n === undefined ? 10 : s.n);
    text(c, typed, 84, 180, 36, { wt: 500, ls: 0 });
    setFont(c, 36, 500, 0); const tx = 84 + c.measureText(typed).width;
    if (s.cursor) { c.fillStyle = C.m; c.fillRect(tx + 3, 148, 2.5, 42); }
    text(c, '.com.ng', Math.max(tx + 22, 300), 180, 36, { wt: 600, ls: 0 });
    const r = s.reg || 0;
    if (r > 0) {
      c.save(); c.globalAlpha = clamp(r * 2); const p = pop(r, 0, 9, .6) || 0;
      fillRR(c, 48, 254, w - 96, 110, 30, '#fff'); stroke(c, 48, 254, w - 96, 110, 30, C.m, 4);
      c.save(); c.translate(116, 309); c.scale(lerp(.5, 1, clamp(p)), lerp(.5, 1, clamp(p))); check(c, 0, 0, 26); c.restore();
      text(c, 'Registered & connected', 166, 322, 34, { wt: 600, ls: 0 });
      c.restore();
    }
    return S.c;
  }
  // B. the store assembling itself (b: 0..1), with its address
  function storeBuildPanel(s) {
    const S = surf('storebuild', 400, 800, 2), c = S.ctx, w = 400, h = 800;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    const b = s.build || 0, part = (i, n = 6) => clamp((b * (n + 1) - i) / 1.2);
    fillRR(c, 16, 18, w - 32, 36, 18, C.s1); text(c, 'nkemstudio.com.ng', w / 2, 42, 14, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    if (s.live > 0) { c.save(); c.globalAlpha = clamp(s.live * 3); circle(c, 44, 36, 5, '#3BB273'); c.restore(); }
    const seg = (i, fn) => { const u = part(i); if (u <= 0) return; c.save(); c.globalAlpha = clamp(u * 1.5); c.translate(0, (1 - E.out3(u)) * 24); fn(); c.restore(); };
    seg(0, () => { pin(c, 28, 84, 1.2, C.m); text(c, 'Nkem Studio', 44, 92, 20, { ls: 0 }); fillRR(c, w - 136, 72, 120, 26, 13, C.ls); check(c, w - 120, 85, 8, C.m, C.l); text(c, 'Verified business', w - 106, 90, 10.5, { wt: 700, ls: 0 }); });
    seg(1, () => { fillRR(c, 16, 116, w - 32, 150, 20, C.m); text(c, 'New in', 36, 158, 14, { wt: 700, fill: C.l, ls: 0 }); text(c, 'The Èkó Tote', 36, 190, 24, { fill: '#fff', ls: 0 }); bag(c, 'tote-tan', w - 96, 256, 124, 0); });
    seg(2, () => [['tote-black', 'Totes'], ['bag-mini', 'Minis'], ['bag-bucket', 'Buckets'], ['bag-shopper', 'Shoppers']].forEach(([k, n], i) => {
      const cx = 56 + i * 96; circle(c, cx, 314, 32, C.st); c.save(); c.beginPath(); c.arc(cx, 314, 31, 0, 7); c.clip(); bag(c, k, cx, 338, 48, 0); c.restore(); text(c, n, cx, 364, 12, { an: 'center', wt: 600, fill: C.s6, ls: 0 }); }));
    seg(3, () => text(c, 'Featured Products', 20, 404, 18, { ls: 0 }));
    GRID.forEach((g, i) => seg(4 + (i > 1 ? 1 : 0) + (i % 2) * .5, () => {
      const gw = (w - 44) / 2, gx = 16 + (i % 2) * (gw + 12), gy = 420 + Math.floor(i / 2) * 186;
      fillRR(c, gx, gy, gw, 176, 16, '#fff'); stroke(c, gx, gy, gw, 176, 16);
      fillRR(c, gx + 6, gy + 6, gw - 12, 112, 12, C.st); bag(c, g.key, gx + gw / 2, gy + 110, 90, .5);
      text(c, g.name, gx + 10, gy + 142, 14, { ls: 0 }); text(c, g.price, gx + 10, gy + 163, 13, { wt: 600, fill: C.s6, ls: 0 });
    }));
    return S.c;
  }
  // C. inventory: stock left, units sold, revenue, a date range, most bought, a sale log
  const INV = [
    { k: 'tote-black', n: 'Èkó Tote · Black', st: [6, 5], sold: [11, 12], rev: [374000, 406000] },
    { k: 'tote-tan', n: 'Èkó Tote · Tan', st: [4, 4], sold: [7, 7], rev: [245000, 245000] },
    { k: 'tote-brown', n: 'Èkó Tote · Brown', st: [0, 10], sold: [9, 9], rev: [315000, 315000], restock: 1 },
    { k: 'bag-mini', n: 'Mini Bag', st: [9, 9], sold: [5, 5], rev: [110000, 110000] },
  ];
  function inventoryPanel(s) {
    const S = surf('inventory', 860, 1040, 1.5), c = S.ctx, w = 860, h = 1040;
    fillRR(c, 0, 0, w, h, 36, '#fff');
    text(c, 'Inventory', 48, 82, 40, { ls: 0 });
    const R = ['Today', 'Yesterday', 'Last week', 'Last month', '3 months'];
    let x = 48; R.forEach((r, i) => { setFont(c, 18, 700, 0); const tw0 = c.measureText(r).width + 36; fillRR(c, x, 112, tw0, 42, 21, i === 2 ? C.m : C.s1); text(c, r, x + 18, 140, 18, { wt: 700, fill: i === 2 ? '#fff' : C.s6, ls: 0 }); x += tw0 + 10; });
    text(c, 'PRODUCT', 48, 206, 15, { wt: 700, fill: C.s5, ls: 1 }); text(c, 'IN STOCK', 520, 206, 15, { an: 'right', wt: 700, fill: C.s5, ls: 1 });
    text(c, 'SOLD', 650, 206, 15, { an: 'right', wt: 700, fill: C.s5, ls: 1 }); text(c, 'REVENUE', 812, 206, 15, { an: 'right', wt: 700, fill: C.s5, ls: 1 });
    line(c, 48, 224, w - 48, 224, C.s2, 2);
    INV.forEach((r, i) => {
      const y = 236 + i * 118, a = clamp(((s.rows || 0) * 6 - i) / 1.5); if (a <= 0) return;
      c.save(); c.globalAlpha = clamp(a * 1.4); c.translate((1 - E.out3(a)) * 30, 0);
      const live = i === 0 ? (s.sale || 0) : r.restock ? (s.restock || 0) : 0;
      if (live > 0 && live < 1) fillRR(c, 32, y + 6, w - 64, 104, 22, mix('#ffffff', C.ls, Math.sin(live * Math.PI)));
      fillRR(c, 48, y + 16, 84, 84, 16, C.st); bag(c, r.k, 90, y + 94, 70, .5);
      text(c, r.n, 156, y + 54, 24, { ls: 0 });
      // stock count rolls
      const roll = (v0, v1, u, rx, ry, sz, o = {}) => {
        if (v0 === v1 || u <= 0) return text(c, String(u >= 1 ? v1 : v0), rx, ry, sz, Object.assign({ an: 'right' }, o));
        const e = E.io3(clamp(u)); c.save(); c.beginPath(); c.rect(rx - 120, ry - sz, 124, sz * 1.3); c.clip();
        c.globalAlpha *= 1 - e; text(c, String(v0), rx, ry - sz * 1.1 * e, sz, Object.assign({ an: 'right' }, o));
        c.globalAlpha = (c.globalAlpha / Math.max(1e-3, 1 - e)) * e; text(c, String(v1), rx, ry + sz * 1.1 * (1 - e), sz, Object.assign({ an: 'right' }, o)); c.restore();
      };
      const su = i === 0 ? s.sale || 0 : r.restock ? s.restock || 0 : 0;
      roll(r.st[0], r.st[1], su, 520, y + 66, 34);
      if (i === 0) { roll(r.sold[0], r.sold[1], su, 650, y + 66, 30, { wt: 600, fill: C.s6 }); }
      else text(c, String(r.sold[0]), 650, y + 66, 30, { an: 'right', wt: 600, fill: C.s6 });
      text(c, naira(i === 0 && su > .5 ? r.rev[1] : r.rev[0]), 812, y + 64, 22, { an: 'right', wt: 700, ls: 0 });
      line(c, 48, y + 116, w - 48, y + 116);
      c.restore();
    });
    // most bought, and the sale log
    const la = clamp((s.rows || 0) * 1.2 - .6);
    if (la > 0) {
      c.save(); c.globalAlpha = la;
      fillRR(c, 48, 728, w - 96, 112, 24, C.ls); text(c, 'MOST BOUGHT', 76, 772, 15, { wt: 700, fill: C.s6, ls: 1 });
      text(c, '1. Èkó Tote · Black', 76, 810, 24, { ls: 0 }); text(c, '12 sold', w - 76, 810, 22, { an: 'right', wt: 700, ls: 0 });
      text(c, 'SALE LOG', 48, 890, 15, { wt: 700, fill: C.s5, ls: 1 });
      const sl = s.sale || 0;
      const log = [['Èkó Tote · Black', 'Tobi A. · Online store', '₦32,000', sl], ['Èkó Tote · Tan', 'POS', '₦35,000', 1]];
      let yy = 930;
      log.forEach(([p, who, amt, a]) => { if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a * 2); text(c, p, 48, yy, 21, { ls: 0 }); text(c, who, 300, yy, 18, { wt: 600, fill: C.s5, ls: 0 }); text(c, amt, w - 48, yy, 21, { an: 'right', ls: 0 }); c.restore(); yy += 44 * clamp(a * 2); });
      c.restore();
    }
    return S.c;
  }
  // D. the Selmo inbox conversation + "Create an invoice" (exactly the product's screen, for one Tan Èkó Tote)
  function inboxPanel(s) {
    const S = surf('inbox', 620, 900, 1.6), c = S.ctx, w = 620, h = 900;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    circle(c, 56, 60, 24, C.m2); text(c, 'C', 56, 68, 22, { an: 'center', fill: '#fff', ls: 0 });
    text(c, 'Chioma E.', 94, 56, 22, { ls: 0 }); text(c, 'Instagram DM', 94, 80, 15, { wt: 600, fill: C.s5, ls: 0 });
    line(c, 0, 108, w, 108);
    const B = (who, lines, y, a = 1, k) => {
      if (a <= 0) return y; setFont(c, 19, 500, 0); const bw = k ? 380 : Math.max(...lines.map(l => c.measureText(l).width)) + 36, bh = k ? 128 : 30 + lines.length * 28;
      const me = who === 'm', bx = me ? w - 24 - bw : 24;
      c.save(); c.globalAlpha = clamp(a * 1.6); c.translate(0, (1 - E.out3(a)) * 16);
      if (k) {
        fillRR(c, bx, y, bw, bh, 22, C.m);
        text(c, 'Invoice · Nkem Studio', bx + 24, y + 40, 18, { wt: 700, fill: C.s7, ls: 0 });
        text(c, '₦36,500.00', bx + 24, y + 80, 30, { fill: '#fff', ls: 0 });
        text(c, '1× Èkó Tote · Tan', bx + 24, y + 110, 17, { wt: 600, fill: C.s7, ls: 0 });
      } else {
        fillRR(c, bx, y, bw, bh, 22, me ? C.m : C.s1);
        lines.forEach((l, i) => text(c, l, bx + 18, y + 34 + i * 28, 19, { wt: 500, fill: me ? '#fff' : C.m, ls: 0 }));
      }
      c.restore(); return y + (bh + 14) * E.out3(Math.min(1, a * 1.4));
    };
    let y = 136;
    y = B('c', ['Hi! I want the tan Èkó Tote.', 'Please send me an invoice 🙏🏾'], y);
    y = B('m', ['Sure, sending it now.'], y);
    y = B('m', null, y, s.link || 0, 'inv');
    // composer with the invoice icon
    fillRR(c, 20, h - 82, w - 40, 62, 31, C.s1); text(c, 'Message', 54, h - 42, 18, { wt: 500, fill: C.s5, ls: 0 });
    c.save(); c.translate(w - 66, h - 51); fillRR(c, -14, -17, 28, 34, 5, '#fff'); stroke(c, -14, -17, 28, 34, 5, C.m, 2.5); line(c, -7, -6, 7, -6, C.m, 2.5); line(c, -7, 2, 7, 2, C.m, 2.5); line(c, -7, 10, 2, 10, C.m, 2.5); c.restore();
    if (s.iconTap !== undefined) tap(c, w - 66, h - 51, s.iconTap, 14, 36);
    return S.c;
  }
  function invoicePanel(s) {
    const S = surf('invoice', 640, 900, 1.6), c = S.ctx, w = 640, h = 900;
    fillRR(c, 0, 0, w, h, 30, '#fff');
    text(c, 'Create an invoice', 32, 62, 26, { ls: 0 });
    line(c, w - 50, 42, w - 32, 60, C.s5, 2.5); line(c, w - 32, 42, w - 50, 60, C.s5, 2.5);
    fillRR(c, 32, 92, w - 64, 56, 28, '#fff'); stroke(c, 32, 92, w - 64, 56, 28, C.s2, 2);
    c.beginPath(); c.arc(64, 118, 8, 0, 7); c.moveTo(70, 124); c.lineTo(76, 130); c.strokeStyle = C.s5; c.lineWidth = 2.5; c.stroke();
    const q = 'Èkó'.slice(0, s.search === undefined ? 3 : s.search);
    text(c, q || 'Search your products', 88, 128, 19, { wt: 500, fill: q ? C.m : C.s5, ls: 0 });
    const added = s.add || 0;
    if ((s.search || 0) > 0) {
      fillRR(c, 32, 166, w - 64, 92, 20, '#fff'); stroke(c, 32, 166, w - 64, 92, 20);
      fillRR(c, 46, 178, 68, 68, 12, C.st); bag(c, 'tote-tan', 80, 242, 56, .4);
      text(c, 'Èkó Tote · Tan', 132, 206, 20, { ls: 0 }); text(c, '₦35,000.00 · 4 left', 132, 234, 16, { wt: 500, fill: C.s5, ls: 0 });
      if (added > 0) { c.save(); c.globalAlpha = clamp(added * 3); fillRR(c, w - 156, 196, 106, 34, 17, C.l); text(c, '1 added', w - 103, 219, 15, { an: 'center', wt: 700, ls: 0 }); c.restore(); }
      if (s.addTap !== undefined) tap(c, w - 103, 212, s.addTap, 14, 40);
    }
    const ia = clamp(added * 2.5);
    c.save(); c.globalAlpha = .25 + .75 * ia;
    if (ia > 0) { text(c, 'Èkó Tote · Tan', 32, 300, 18, { wt: 600, ls: 0 }); text(c, '−   1   +', 410, 300, 18, { wt: 600, fill: C.s5, ls: 0 }); text(c, '₦35,000.00', w - 32, 300, 18, { an: 'right', ls: 0 }); }
    // customer
    const nm = s.name || 0, name = 'Chioma E.'.slice(0, Math.round(nm * 9));
    fillRR(c, 32, 330, 280, 58, 16, '#fff'); stroke(c, 32, 330, 280, 58, 16, nm > 0 && nm < 1.2 ? C.l : C.s2, nm > 0 && nm < 1.2 ? 4 : 2);
    text(c, name || 'Customer name', 52, 366, 18, { wt: 500, fill: name ? C.m : C.s5, ls: 0 });
    fillRR(c, 328, 330, w - 360, 58, 16, '#fff'); stroke(c, 328, 330, w - 360, 58, 16, C.s2, 2); text(c, 'Phone (optional)', 348, 366, 18, { wt: 500, fill: C.s5, ls: 0 });
    text(c, 'Customer location', 32, 422, 15, { wt: 600, fill: C.s5, ls: 0 }); text(c, 'Shipping outside Nigeria?', w - 32, 422, 15, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
    fillRR(c, 32, 434, w - 64, 54, 16, '#fff'); stroke(c, 32, 434, w - 64, 54, 16, C.s2, 2);
    c.fillStyle = '#008751'; c.fillRect(52, 452, 9, 18); c.fillStyle = '#fff'; c.fillRect(61, 452, 9, 18); c.fillStyle = '#008751'; c.fillRect(70, 452, 9, 18);
    text(c, 'Nigeria', 92, 468, 18, { wt: 500, ls: 0 });
    stroke(c, 32, 510, 22, 22, 5, C.s5, 2); text(c, 'Arrange delivery through Selmo', 66, 528, 17, { wt: 500, ls: 0 });
    line(c, 32, 560, w - 32, 560);
    const tot = [['Subtotal', '₦35,000.00'], ['Transaction fee', '₦1,500.00']];
    tot.forEach(([k, v], i) => { text(c, k, 32, 596 + i * 32, 17, { wt: 500, fill: C.s5, ls: 0 }); text(c, v, w - 32, 596 + i * 32, 17, { an: 'right', wt: 500, fill: C.s5, ls: 0 }); });
    text(c, 'Customer pays', 32, 668, 20, { ls: 0 }); text(c, '₦36,500.00', w - 32, 668, 20, { an: 'right', ls: 0 });
    c.restore();
    const d = s.sendTap === undefined ? -1 : s.sendTap, pr = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0;
    c.save(); c.translate(w / 2, 744); c.scale(1 - .04 * pr, 1 - .04 * pr); fillRR(c, -(w - 64) / 2, -32, w - 64, 64, 32, ia > 0 ? C.l : C.s1); text(c, 'Send invoice — ₦36,500.00', 0, 7, 20, { an: 'center', ls: 0, fill: ia > 0 ? C.m : C.s5 }); c.restore();
    if (d > -1) tap(c, w / 2, 744, d, 16, 46);
    return S.c;
  }
  // E. payments: Amaka's payment link opens Selmo's checkout; the merchant's alert; the wallet; sales by channel
  function checkoutPanel(s) {
    const S = surf('checkout', 600, 760, 1.6), c = S.ctx, w = 600, h = 760;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    circle(c, 52, 58, 22, C.l); text(c, 'N', 52, 65, 20, { an: 'center', ls: 0 }); text(c, 'Nkem Studio', 86, 66, 24, { ls: 0 });
    line(c, 32, 104, w - 32, 104);
    text(c, '1× Èkó Tote · Black', 32, 150, 20, { wt: 600, ls: 0 }); text(c, '₦32,000', w - 32, 150, 20, { an: 'right', ls: 0 });
    text(c, 'Delivery · Lekki', 32, 190, 20, { wt: 600, ls: 0 }); text(c, '₦2,500', w - 32, 190, 20, { an: 'right', ls: 0 });
    line(c, 32, 216, w - 32, 216);
    text(c, 'Order total', 32, 260, 22, { ls: 0 }); text(c, '₦34,500', w - 32, 260, 26, { an: 'right', ls: 0 });
    text(c, 'Pay with', 32, 320, 16, { wt: 700, fill: C.s5, ls: 0 });
    const M = ['Card', 'Transfer', 'USSD'], sel = s.method || 0;
    M.forEach((m, i) => {
      const x = 32 + i * 184, on = i === 0 ? sel : 0;
      fillRR(c, x, 336, 170, 70, 18, mix('#ffffff', C.ls, on)); stroke(c, x, 336, 170, 70, 18, on > .5 ? C.m : C.s2, on > .5 ? 3 : 2);
      text(c, m, x + 85, 379, 19, { an: 'center', wt: 700, ls: 0 });
    });
    if (s.methodTap !== undefined) tap(c, 117, 371, s.methodTap, 14, 40);
    fillRR(c, 32, 440, w - 64, 70, 35, C.m); text(c, 'Pay securely', w / 2, 483, 22, { an: 'center', fill: '#fff', ls: 0 });
    c.save(); c.translate(w / 2 - 130, 566); fillRR(c, -8, -14, 16, 12, 3, C.s5); c.beginPath(); c.arc(0, -14, 5, Math.PI, 0); c.strokeStyle = C.s5; c.lineWidth = 2.5; c.stroke(); c.restore();
    text(c, 'Secure checkout · Powered by Paystack', w / 2 + 12, 562, 16, { an: 'center', wt: 600, fill: C.s5, ls: 0 });
    return S.c;
  }
  function alertPanel(s) {
    const S = surf('alert', 760, 150, 2), c = S.ctx, w = 760, h = 150;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    c.drawImage(A.logo, 28, 30, 64, 64);
    text(c, 'Selmo · now', 116, 62, 24, { ls: 0 });
    text(c, s.body || 'New order 🎉 ₦34,500 · 1× Èkó Tote · Tobi A.', 116, 104, 23, { wt: 500, fill: C.s6, ls: 0 });
    return S.c;
  }
  function walletPanel(s) {
    const S = surf('wallet', 420, 110, 2), c = S.ctx, w = 420, h = 110;
    fillRR(c, 0, 0, w, h, 55, C.m); fillRR(c, 6, 6, w - 12, h - 12, 49, C.l);
    c.save(); c.translate(60, 55); fillRR(c, -20, -15, 40, 30, 7, C.m); fillRR(c, 6, -5, 14, 10, 3, C.l); c.restore();
    text(c, 'In your wallet', 100, 46, 18, { wt: 600, ls: 0 }); text(c, '₦157,000', 100, 82, 32, { ls: 0 });
    return S.c;
  }
  function salesPanel(s) {
    const S = surf('sales', 700, 560, 1.6), c = S.ctx, w = 700, h = 560;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    text(c, 'TRAFFIC BY CHANNEL', 44, 74, 20, { wt: 700, fill: C.s5, ls: 1.5 });
    circle(c, w - 104, 67, 8, '#3BB273'); text(c, 'Live', w - 44, 74, 20, { an: 'right', wt: 700, fill: '#3BB273', ls: 0 });
    const R = [['Instagram', 847, 36], ['TikTok', 618, 25], ['Google', 405, 20], ['Twitter (X)', 259, 10]];
    R.forEach(([n, cl, sa], i) => {
      const y = 140 + i * 102, g = clamp((s.grow || 0) * 1.6 - i * .2);
      text(c, n, 44, y, 26, { wt: 600, ls: 0 }); text(c, `${cl} clicks`, w - 160, y, 20, { an: 'right', wt: 500, fill: C.s5, ls: 0 }); text(c, `${sa} sales`, w - 44, y, 22, { an: 'right', ls: 0 });
      fillRR(c, 44, y + 20, w - 88, 14, 7, C.s1); fillRR(c, 44, y + 20, Math.max(14, (w - 88) * cl / 847 * E.out3(g)), 14, 7, i === 0 ? C.m : i === 1 ? C.m2 : '#8f9ac0');
    });
    return S.c;
  }
  // F. delivery
  function orderPanel(s) {
    const S = surf('order', 700, 430, 1.6), c = S.ctx, w = 700, h = 430;
    fillRR(c, 0, 0, w, h, 34, '#fff');
    text(c, 'Order #2048', 40, 70, 30, { ls: 0 }); text(c, 'Tobi A. · Lekki, Lagos', 40, 104, 19, { wt: 600, fill: C.s5, ls: 0 });
    fillRR(c, 40, 132, 92, 92, 16, C.st); bag(c, 'tote-black', 86, 218, 76, .5);
    text(c, '1× Èkó Tote · Black', 156, 172, 22, { wt: 600, ls: 0 }); text(c, '₦34,500', 156, 206, 19, { wt: 600, fill: C.s5, ls: 0 });
    line(c, 40, 252, w - 40, 252);
    const d = s.tap === undefined ? -1 : s.tap, pr = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0, sent = clamp(d / .3);
    c.save(); c.translate(w / 2, 320); c.scale(1 - .04 * pr, 1 - .04 * pr);
    fillRR(c, -(w - 80) / 2, -36, w - 80, 72, 36, mix(C.m, C.l, sent));
    c.globalAlpha = 1 - sent; text(c, 'Send out', 0, 9, 24, { an: 'center', fill: '#fff', ls: 0 });
    c.globalAlpha = sent; check(c, -76, 0, 16, C.m, C.l); text(c, 'Send out', 20, 9, 24, { an: 'center', ls: 0 });
    c.restore();
    if (d > -1) tap(c, w / 2, 320, d, 16, 46);
    const pa = clamp((s.partner || 0) * 2);
    if (pa > 0) { c.save(); c.globalAlpha = pa; text(c, 'A delivery partner is coming to pick it up', w / 2, 396, 18, { an: 'center', wt: 600, fill: C.s5, ls: 0 }); c.restore(); }
    return S.c;
  }
  function partnersPanel(s) {
    const S = surf('partners', 820, 300, 1.6), c = S.ctx, w = 820, h = 300;
    // the five courier logos exactly as useselmo.com shows them: each in a white tile, in the site's order
    fillRR(c, 0, 0, w, h, 34, C.st);
    text(c, 'YOUR LOGISTICS PARTNERS', 44, 66, 18, { wt: 700, fill: C.s5, ls: 1.5 });
    const L = A.partners || [], T = 138, G = 11, x0 = (w - 5 * T - 4 * G) / 2, y = 104, px = 13, py = 22;
    L.forEach((im, i) => {
      const a = clamp((s.n || 0) * 6 - i); if (a <= 0) return;
      const x = x0 + i * (T + G);
      c.save(); c.globalAlpha = clamp(a * 1.5); c.translate(0, (1 - E.out3(a)) * 14);
      shadow(c, .5, .4); fillRR(c, x, y, T, T, 26, '#fff'); shadow(c, 0); stroke(c, x, y, T, T, 26, C.s2, 2);
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min((T - 2 * px) / iw, (T - 2 * py) / ih);
      c.drawImage(im, x + (T - iw * k) / 2, y + (T - ih * k) / 2, iw * k, ih * k);
      c.restore();
    });
    return S.c;
  }
  // a map: a local route across Lagos, then the world (an arc leaves Nigeria; no city or partner named)
  function routePanel(s) {
    const S = surf('route', 820, 820, 1.4), c = S.ctx, w = 820, h = 820;
    fillRR(c, 0, 0, w, h, 36, C.m);
    c.save(); rr(c, 0, 0, w, h, 36); c.clip();
    const g = s.globe || 0;
    // local: a street grid and the lagoon
    c.save(); c.globalAlpha = 1 - clamp(g * 1.6); c.translate(w / 2, h / 2); c.scale(1 + g * 1.5, 1 + g * 1.5); c.translate(-w / 2, -h / 2);
    c.fillStyle = '#121d50'; c.beginPath(); c.moveTo(0, 470); c.bezierCurveTo(200, 430, 420, 520, 820, 450); c.lineTo(820, 560); c.bezierCurveTo(420, 610, 200, 520, 0, 560); c.closePath(); c.fill();
    c.strokeStyle = '#1f2c6b'; c.lineWidth = 6;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 100 - 40, 0); c.lineTo(i * 100 + 60, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 100 + 20); c.lineTo(w, i * 100 - 30); c.stroke(); }
    const P0 = [190, 250], P1 = [640, 640];
    const route = u => { const a = P0, b = [520, 300], cc = [380, 560], d = P1, k = 1 - u; return [k * k * k * a[0] + 3 * k * k * u * b[0] + 3 * k * u * u * cc[0] + u * u * u * d[0], k * k * k * a[1] + 3 * k * k * u * b[1] + 3 * k * u * u * cc[1] + u * u * u * d[1]]; };
    const lu = s.local || 0;
    c.beginPath(); for (let i = 0; i <= 60; i++) { const p = route(i / 60); i ? c.lineTo(...p) : c.moveTo(...p); } c.strokeStyle = 'rgba(198,242,78,.25)'; c.lineWidth = 10; c.lineCap = 'round'; c.stroke();
    if (lu > 0) { c.beginPath(); for (let i = 0; i <= 60 * lu; i++) { const p = route(i / 60); i ? c.lineTo(...p) : c.moveTo(...p); } c.strokeStyle = C.l; c.lineWidth = 10; c.stroke(); }
    pin(c, P0[0], P0[1] - 22, 3.2, '#fff'); text(c, 'Nkem Studio', P0[0], P0[1] - 76, 24, { an: 'center', fill: '#fff', ls: 0 });
    pin(c, P1[0], P1[1] - 22, 3.2, C.l); text(c, 'Lekki', P1[0], P1[1] + 44, 24, { an: 'center', fill: '#fff', ls: 0 });
    const rp = route(E.io3(clamp(lu))); circle(c, rp[0], rp[1], 22, C.l); c.save(); c.translate(rp[0], rp[1]); c.fillStyle = C.m; c.beginPath(); c.arc(-7, 5, 5, 0, 7); c.arc(8, 5, 5, 0, 7); c.fill(); c.fillRect(-7, -6, 14, 6); c.restore();
    c.restore();
    // international: the globe, an arc leaving Nigeria
    if (g > 0) {
      c.save(); c.globalAlpha = clamp((g - .2) * 1.6);
      const R = 300, cx = w / 2, cy = h / 2 + 40;
      circle(c, cx, cy, R, '#121d50'); c.strokeStyle = '#25347a'; c.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(cx, cy, R * Math.cos(i * .5), R, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(cx, cy + i * 110, Math.sqrt(Math.max(0, R * R - (i * 110) ** 2)), 18, 0, 0, 7); c.stroke(); }
      // Nigeria, roughly where it sits on this globe face
      const ng = [cx + 30, cy + 60];
      pin(c, ng[0], ng[1] - 18, 2.6, C.l);
      const iu = clamp(s.intl || 0), end = [cx + 250, cy - 230];
      const arc = u => { const k = 1 - u, m = [cx + 230, cy - 60]; return [k * k * ng[0] + 2 * k * u * (m[0] + 120) + u * u * end[0], k * k * (ng[1] - 30) + 2 * k * u * (m[1] - 160) + u * u * end[1]]; };
      if (iu > 0) { c.beginPath(); for (let i = 0; i <= 50 * iu; i++) { const p = arc(i / 50); i ? c.lineTo(...p) : c.moveTo(...p); } c.setLineDash([2, 18]); c.strokeStyle = C.l; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); c.setLineDash([]); const p = arc(iu); circle(c, p[0], p[1], 14, C.l); }
      c.restore();
      c.save(); c.globalAlpha = clamp((g - .5) * 2); text(c, 'Locally and internationally', w / 2, 96, 28, { an: 'center', fill: '#fff', ls: 0 }); c.restore();
    }
    c.restore();
    return S.c;
  }
  function variant(tag, f) { const o = PFX; PFX = tag; try { return f(); } finally { PFX = o; } }
  return { variant, init(a, pm) { A = a; PM = pm; }, surf, shopperScreen, tobiChatScreen, lockScreen, channelScreen, domainPanel, storeBuildPanel, inventoryPanel, inboxPanel, invoicePanel,
    checkoutPanel, alertPanel, walletPanel, salesPanel, orderPanel, partnersPanel, routePanel, chatPanel, check, naira };
})();
