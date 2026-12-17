/* v3 design frames: static compositions for the storyboard, drawn with the film's helpers and assets.
   window.board(id) draws one frame on the canvas. Production reuses these components. */
(() => {
  const W = 1080, H = 1920, cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
  const A = {}; let PM = null;
  const NAMES = ['tote-black', 'tote-tan', 'tote-brown', 'bag-bucket', 'bag-mini', 'bag-shopper', 'box-plain', 'box-taped', 'box-labeled'];

  // ------------------------------------------------------------ ground and furniture
  function ground(d = 0) {
    ctx.fillStyle = mix(C.st, C.m, d); ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    for (let x = 72; x < W; x += 72) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 54; y < H; y += 72) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.strokeStyle = d > .5 ? 'rgba(255,255,255,.045)' : 'rgba(11,20,55,.05)'; ctx.lineWidth = 2; ctx.stroke();
  }
  function cap(lines, o = {}) { caption(ctx, 10, lines, 0, 99, o); }
  function contact(cx, by, w, a = .2) {
    ctx.save(); ctx.filter = `blur(${Math.max(2, w * .05)}px)`; ctx.beginPath(); ctx.ellipse(cx, by, w * .5, w * .07, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(11,20,55,${a})`; ctx.fill(); ctx.restore();
  }
  // a product from the 3D renders, standing on a baseline, h = rendered height
  function prod(name, cx, by, h, sh = 1) {
    const m = PM[name], k = h / m.h, b = m.baseC || [m.w / 2, m.h * .9];
    if (sh) contact(cx + h * .03, by - h * .005, (m.baseR ? (m.baseR[0] - m.baseL[0]) : m.w * .8) * k, .22 * sh);
    ctx.drawImage(A[name], cx - b[0] * k, by - b[1] * k, m.w * k, m.h * k);
  }
  function box(name, cx, by, k) {
    const m = PM.box, bc = m.base.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    contact(cx + 20 * k, by + 4, m.w * k * .9, .2);
    ctx.drawImage(A[name], cx - bc[0] * k, by - bc[1] * k, m.w * k, m.h * k);
  }
  function card(x, y, w, h, r = 44, fill = '#fff', sh = 1) { ctx.save(); if (sh) shadow(ctx, sh); fillRR(ctx, x, y, w, h, r, fill); ctx.restore(); }
  function wrap(s, size, maxW, wt = 600) {
    setFont(ctx, size, wt, 0); const out = []; let line = '';
    for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function lockTile(x, y, s) { ctx.save(); rr(ctx, x, y, s, s, s * .19); ctx.clip(); ctx.drawImage(A.logo, x, y, s, s); ctx.restore(); }

  // ------------------------------------------------------------ chat
  const FS = 34, LH = 44, PADX = 28, PADY = 20, MAXW = 600;
  function bubbleSize(m) {
    if (m.dots) return [150, 84];
    if (m.pay) return [600, 448];
    if (m.link) return [600, 352 + (m.text ? wrap(m.text, FS, MAXW - 2 * PADX).length * LH + 8 : 0)];
    const L = wrap(m.text, FS, MAXW - 2 * PADX); setFont(ctx, FS, 600, 0);
    const w = Math.max(...L.map(l => ctx.measureText(l).width)) + 2 * PADX;
    return [Math.min(MAXW, w), L.length * LH + 2 * PADY];
  }
  function bubble(m, x, y) {
    const [w, h] = bubbleSize(m), me = m.s === 'c', bx = me ? x - w : x;
    fillRR(ctx, bx, y, w, h, 30, me ? C.m : C.s1);
    if (m.link) {
      fillRR(ctx, bx + 14, y + 14, w - 28, 230, 20, me ? C.m2 : '#fff');
      fillRR(ctx, bx + 26, y + 26, 206, 206, 16, '#fff'); prod('tote-black', bx + 129, y + 214, 170, 0);
      text(ctx, 'Èkó Tote', bx + 256, y + 84, 34, { fill: '#fff', ls: 0 });
      text(ctx, '₦35,000', bx + 256, y + 132, 32, { fill: C.l, ls: 0 });
      text(ctx, 'nkemstudio.com.ng', bx + 256, y + 176, 24, { fill: C.s7, wt: 500, ls: 0 });
      if (m.text) wrap(m.text, FS, MAXW - 2 * PADX).forEach((l, i) => text(ctx, l, bx + PADX, y + 300 + i * LH, FS, { wt: 600, fill: '#fff', ls: 0 }));
    } else if (m.dots) {
      fillRR(ctx, bx, y, w, h, 30, C.m); [0, 1, 2].forEach(i => circle(ctx, bx + 45 + i * 30, y + 42, 10, C.l));
    } else if (m.pay) {
      fillRR(ctx, bx + 14, y + 14, w - 28, h - 28, 22, '#fff');
      text(ctx, 'Payment link', bx + 38, y + 70, 26, { wt: 800, ls: 0 }); text(ctx, 'nkemstudio.com.ng', bx + w - 38, y + 70, 22, { wt: 600, fill: C.s5, an: 'right', ls: 0 });
      [['Èkó Tote · Black', '₦32,000'], ['Delivery · Lagos', '₦2,500']].forEach(([a, b], i) => {
        text(ctx, a, bx + 38, y + 136 + i * 46, 28, { wt: 600, fill: C.s6, ls: 0 }); text(ctx, b, bx + w - 38, y + 136 + i * 46, 28, { wt: 700, an: 'right', ls: 0 });
      });
      ctx.fillStyle = C.s2; ctx.fillRect(bx + 38, y + 214, w - 76, 2);
      text(ctx, 'Total', bx + 38, y + 262, 32, { ls: 0 }); text(ctx, '₦34,500', bx + w - 38, y + 262, 36, { an: 'right', ls: 0 });
      fillRR(ctx, bx + 38, y + 296, w - 76, 74, 37, C.m); text(ctx, 'Pay ₦34,500', bx + w / 2, y + 344, 30, { an: 'center', fill: '#fff', ls: 0 });
      text(ctx, 'Card · Transfer · USSD', bx + w / 2, y + 408, 22, { an: 'center', wt: 600, fill: C.s5, ls: 0 });
      if (m.tap) { ctx.save(); ctx.globalAlpha = .4; circle(ctx, bx + w - 110, y + 333, 46, C.l); ctx.restore(); circle(ctx, bx + w - 110, y + 333, 18, C.l); }
    } else {
      wrap(m.text, FS, MAXW - 2 * PADX).forEach((l, i) => text(ctx, l, bx + PADX, y + PADY + 33 + i * LH, FS, { wt: 600, fill: me ? '#fff' : C.m, ls: 0 }));
    }
    return h;
  }
  // chat card with messages stacked from the bottom (y1); header optional
  function chat(msgs, o = {}) {
    const x = o.x || 72, y = o.y || 500, w = o.w || 936, h = o.h || 740, head = o.head !== false;
    card(x, y, w, h, 44);
    ctx.save(); rr(ctx, x, y, w, h, 44); ctx.clip();
    const top = y + (head ? 100 : 0), bot = y + h - (o.composer ? 96 : 0) - 26;
    ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, bot - top + 26); ctx.clip();
    let yy = bot;
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i]; if (m.tm) { text(ctx, m.tm, m.s === 'c' ? x + w - 36 : x + 40, yy, 22, { wt: 600, fill: C.s5, an: m.s === 'c' ? 'right' : 'left', ls: 0 }); yy -= 34; }
      const [, bh] = bubbleSize(m); yy -= bh; bubble(m, m.s === 'c' ? x + w - 32 : x + 32, yy); yy -= 16;
      if (yy < top - 400) break;
    }
    // fade under the header
    const g = ctx.createLinearGradient(0, top, 0, top + 34); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x, top, w, 34); ctx.restore();
    if (head) {
      circle(ctx, x + 66, y + 50, 30, C.l); text(ctx, 'N', x + 66, y + 61, 30, { an: 'center', ls: 0 });
      text(ctx, 'Nkem Studio', x + 114, y + 44, 30, { ls: 0 }); text(ctx, o.status || 'online', x + 114, y + 78, 22, { wt: 500, fill: C.s5, ls: 0 });
      ctx.fillStyle = C.s2; ctx.fillRect(x, y + 99, w, 2);
    }
    if (o.composer) {
      fillRR(ctx, x + 28, y + h - 84, w - 56, 60, 30, C.s1);
      text(ctx, o.composer, x + 56, y + h - 43, 30, { wt: 600, fill: o.composer === 'Message' ? C.s5 : C.m, ls: 0 });
      if (o.composer !== 'Message') { setFont(ctx, 30, 600, 0); ctx.fillStyle = C.m; ctx.fillRect(x + 58 + ctx.measureText(o.composer).width, y + h - 70, 3, 36); }
    }
    ctx.restore();
  }
  // Amaka label row (caption slot): avatar + capability
  function label(s, chips) {
    ctx.save(); circle(ctx, 136, 372, 68, '#fff'); ctx.beginPath(); ctx.arc(136, 372, 64, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(A.avatar, 72, 308, 128, 128); ctx.restore();
    ctx.beginPath(); ctx.arc(136, 372, 76, 0, Math.PI * 2); ctx.strokeStyle = C.l; ctx.lineWidth = 5; ctx.stroke();
    text(ctx, s, 236, 388, 64, {});
  }
  // the Selmo panel under the chat: what Amaka checked
  function panel(title, draw, o = {}) {
    const x = 72, y = o.y || 1030, w = 936, h = o.h || 210;
    card(x, y, w, h, 40, C.m, .8);
    lockTile(x + 32, y + 30, 40); text(ctx, title, x + 88, y + 60, 26, { wt: 700, fill: '#fff', ls: 0 });
    draw(x, y, w, h);
    // lime thread from the panel up into Amaka's reply
    if (o.thread) { ctx.save(); ctx.strokeStyle = C.l; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([2, 14]); ctx.beginPath(); ctx.moveTo(o.thread[0], y); ctx.lineTo(o.thread[0], o.thread[1]); ctx.stroke(); ctx.restore(); circle(ctx, o.thread[0], y, 9, C.l); }
  }
  function phone(x, y, w, h, draw, rot = 0) {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
    shadow(ctx, 1.4, 1.6); fillRR(ctx, 0, 0, w, h, w * .14, C.m); shadow(ctx, 0);
    const b = w * .035; ctx.save(); rr(ctx, b, b, w - 2 * b, h - 2 * b, w * .115); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    draw(b, b, w - 2 * b, h - 2 * b); ctx.restore();
    fillRR(ctx, w / 2 - w * .14, b + w * .03, w * .28, w * .07, w * .035, C.m);
    ctx.restore();
  }
  function notif(x, y, w, who, msg, t, icon, k = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0; w /= k;
    card(x, y, w, 128, 32, 'rgba(255,255,255,.96)', .6);
    if (icon === 'selmo') lockTile(x + 24, y + 30, 64); else { circle(ctx, x + 56, y + 62, 32, C.m); text(ctx, who[0], x + 56, y + 74, 30, { an: 'center', fill: '#fff', ls: 0 }); }
    text(ctx, who, x + 106, y + 54, 26, { wt: 800, ls: 0 }); text(ctx, t, x + w - 26, y + 54, 22, { wt: 600, fill: C.s5, an: 'right', ls: 0 });
    let s = msg; setFont(ctx, 24, 600, 0); while (ctx.measureText(s).width > w - 136 && s.length > 4) s = s.slice(0, -2);
    text(ctx, s === msg ? s : s + '…', x + 106, y + 94, 24, { wt: 600, fill: C.s6, ls: 0 });
    ctx.restore();
  }

  // ------------------------------------------------------------ store page
  const GRID = [['tote-black', 'Èkó Tote', '₦35,000'], ['bag-bucket', 'Ìyá Bucket', '₦42,000'], ['bag-mini', 'Lagos Mini', '₦24,000'],
    ['bag-shopper', 'Ọjà Shopper', '₦38,000'], ['tote-tan', 'Èkó Tote · Tan', '₦35,000'], ['tote-brown', 'Èkó Tote · Brown', '₦35,000']];
  function storeGrid(x, y, w, scroll, cols = 2) {
    const g = 24, tw_ = (w - g * (cols + 1)) / cols, th = tw_ * 1.32;
    for (let i = 0; i < 18; i++) {
      const p = GRID[i % GRID.length], c = i % cols, r = Math.floor(i / cols);
      const tx = x + g + c * (tw_ + g), ty = y + g + r * (th + g) - scroll;
      if (ty > H || ty + th < 0) continue;
      fillRR(ctx, tx, ty, tw_, th * .72, 28, C.s1);
      prod(p[0], tx + tw_ / 2, ty + th * .64, th * .52, .7);
      text(ctx, p[1], tx + 6, ty + th * .72 + 50, tw_ * .085, { ls: 0 });
      text(ctx, p[2], tx + 6, ty + th * .72 + 50 + tw_ * .11, tw_ * .075, { wt: 600, fill: C.s6, ls: 0 });
    }
  }
  function storeTop(x, y, w) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, 150);
    fillRR(ctx, x + 40, y + 56, w - 80, 56, 28, C.s1); text(ctx, '🔒 nkemstudio.com.ng', x + w / 2, y + 94, 24, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
  }
  function productPage(x, y, w, h) {
    storeTop(x, y, w);
    circle(ctx, x + 70, y + 200, 26, C.l); text(ctx, 'N', x + 70, y + 210, 26, { an: 'center', ls: 0 }); text(ctx, 'Nkem Studio', x + 110, y + 210, 28, { ls: 0 });
    fillRR(ctx, x + 32, y + 250, w - 64, w - 64, 34, C.s1); prod('tote-black', x + w / 2, y + 250 + (w - 64) * .86, (w - 64) * .74, .8);
    [0, 1, 2, 3].forEach(i => circle(ctx, x + w / 2 - 36 + i * 24, y + 250 + w - 64 - 30, 6, i ? C.s7 : C.m));
    const ty = y + 250 + w - 64;
    text(ctx, 'Èkó Tote', x + 40, ty + 74, 48, {}); text(ctx, '₦35,000', x + 40, ty + 128, 38, { wt: 700, fill: C.s6, ls: 0 });
    [C.bk, C.tn, '#6E432A'].forEach((c, i) => { circle(ctx, x + 64 + i * 70, ty + 190, 24, c); if (!i) { ctx.beginPath(); ctx.arc(x + 64, ty + 190, 32, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 4; ctx.stroke(); } });
    fillRR(ctx, x + 40, ty + 250, w - 80, 92, 46, C.m); text(ctx, 'Buy now', x + w / 2, ty + 308, 34, { an: 'center', fill: '#fff', ls: 0 });
  }

  // ------------------------------------------------------------ the frames
  const F = {};
  F.hook = () => {   // 0.3 s: inside the store, the catalogue racing past; the scroll is about to stop on the Èkó Tote
    const N = 40, acc = new Float32Array(W * H * 4);
    for (let k = 0; k < N; k++) {   // vertical motion blur: average sub-frames of the scroll
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); storeGrid(30, 120, W - 60, 1310 + k * 4); storeTop(0, 0, W);
      const d = ctx.getImageData(0, 0, W, H).data; for (let j = 0; j < d.length; j++) acc[j] += d[j];
    }
    const out = ctx.createImageData(W, H); for (let j = 0; j < acc.length; j++) out.data[j] = acc[j] / N;
    ctx.putImageData(out, 0, 0);
  };
  F.product = () => {   // 2.4 s: the scroll snaps; the tile opens into the product page; camera pulls back to the phone
    ground(0);
    phone(290, 540, 540, 1120, (x, y, w, h) => productPage(x, y, w, h), -.04);
    cap(['A customer finds', 'exactly what they *want*.']);
  };
  F.message = () => {   // 7.6 s: the product folds into a link card and is sent as a question
    ground(0);
    cap(['They have a *question*.']);
    chat([{ s: 'c', link: 1, text: 'Hi! Will this fit a 15-inch laptop?', tm: '2:14 PM' }], { composer: 'Message' });
  };
  F.busy = () => {   // 9.4 s: the message lands on your phone, on a bench full of work
    ground(0);
    cap(['But you’re *busy*.']);
    box('box-plain', 840, 1250, .5);
    ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = C.l; ctx.beginPath(); ctx.moveTo(700, 1010); ctx.lineTo(820, 962); ctx.lineTo(838, 972); ctx.lineTo(718, 1020); ctx.fill(); ctx.restore();
    phone(72, 520, 600, 1240, (x, y, w, h) => {
      ctx.fillStyle = C.m2; ctx.fillRect(x, y, w, h);
      text(ctx, 'Thursday', x + w / 2, y + 130, 26, { an: 'center', wt: 600, fill: C.s7, ls: 0 });
      text(ctx, '2:14', x + w / 2, y + 250, 120, { an: 'center', fill: '#fff' });
      [['Tobi', 'Hi! Will this fit a 15-inch laptop?', 'now', 0], ['Selmo', 'New order 🎉 ₦24,000 · Lagos Mini · Ada E.', '1m', 'selmo'], ['Selmo', 'New order 🎉 ₦42,000 · Ìyá Bucket · Kemi O.', '3m', 'selmo'], ['Selmo', 'Low stock · Èkó Tote · Tan', '9m', 'selmo']]
        .forEach(([a, b, t, ic], i) => notif(x + 18, y + 320 + i * 132, w - 36, a, b, t, ic, .9));
    }, .03);
    circle(ctx, 640, 560, 36, C.l); text(ctx, '7', 640, 573, 36, { an: 'center' });
  };
  F.work = () => {   // 13 s: the camera dollies along the bench: deliveries labelled, stock restocked; the phone keeps lighting up
    ground(0);
    cap(['Packing orders.', 'Delivering. *Restocking*.']);
    box('box-labeled', 330, 1170, .6);
    prod('tote-black', 700, 1170, 300); prod('tote-tan', 900, 1170, 300);
    fillRR(ctx, 640, 700, 330, 64, 32, '#fff'); text(ctx, 'Black 6 · Tan 3', 805, 743, 28, { an: 'center', ls: 0 });
    // phone edge with the unread badge
    phone(-200, 700, 330, 700, (x, y, w, h) => { ctx.fillStyle = C.m2; ctx.fillRect(x, y, w, h); }, .05);
    circle(ctx, 120, 724, 36, C.l); text(ctx, '9', 120, 737, 36, { an: 'center' });
  };
  F.slipping = () => {   // 18.6 s: the customer gives up; the sale slides out of the chat as the world goes dark
    ground(1);
    cap(['A sale', '*slipping away*.'], { fill: '#fff' });
    ctx.save(); ctx.translate(540, 900); ctx.scale(.84, .84); ctx.translate(-540, -900);
    ctx.globalAlpha = .96;
    chat([{ s: 'c', text: 'Hello??', tm: '2:20 PM' }], { composer: 'Ok never mind, I’ll check anot', y: 560, h: 640 });
    ctx.restore();
    // the link card falling out of the chat, desaturated
    ctx.save(); ctx.translate(560, 1330); ctx.rotate(.12); ctx.globalAlpha = .55; ctx.filter = 'grayscale(1)';
    fillRR(ctx, -300, -120, 600, 240, 26, C.m2); fillRR(ctx, -286, -106, 212, 212, 18, '#fff'); prod('tote-black', -180, 90, 170, 0);
    text(ctx, 'Èkó Tote', -50, -40, 34, { fill: '#fff', ls: 0 }); text(ctx, '₦35,000', -50, 8, 32, { fill: C.s7, ls: 0 });
    ctx.restore();
  };
  F.rewind = () => {   // 20.4 s: "Now imagine…": time runs backwards, and on the shop's side someone is typing
    ground(1);
    cap(['Someone who', '*never misses* a customer.'], { fill: '#fff' });
    chat([{ s: 'c', link: 1, text: 'Hi! Will this fit a 15-inch laptop?', tm: '2:14 PM' }, { s: 'c', text: 'Hello??', tm: '2:20 PM' }, { s: 'a', dots: 1 }], { composer: 'Message' });
    // rewind marks on the composer
    // the three dots, lit
    
  };
  F.stock = () => {   // 28 s: "Checks what's in stock": the inventory check, then her reply
    ground(0);
    label('Checks stock.');
    chat([{ s: 'a', text: 'Hi Tobi! Yes, it fits a 15-inch laptop 👌🏾', tm: '2:14 PM' }, { s: 'c', text: 'Do you have it in brown?', tm: '2:15 PM' },
      { s: 'a', text: 'Brown just sold out, but black and tan are in stock.', tm: '2:15 PM' }], { h: 500, status: 'online · Amaka is replying' });
    panel('Inventory · Èkó Tote', (x, y, w) => {
      [['Black', C.bk, '6 in stock', 1], ['Tan', C.tn, '3 in stock', 1], ['Brown', '#6E432A', 'Sold out', 0]].forEach(([n, c, s, ok], i) => {
        const cx = x + 40 + i * 300; fillRR(ctx, cx, y + 96, 272, 84, 22, ok ? C.m2 : 'rgba(255,255,255,.06)');
        circle(ctx, cx + 42, y + 138, 18, c); ctx.beginPath(); ctx.arc(cx + 42, y + 138, 18, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
        text(ctx, n, cx + 74, y + 132, 26, { fill: '#fff', ls: 0 }); text(ctx, s, cx + 74, y + 164, 22, { wt: 600, fill: ok ? C.l : C.s7, ls: 0 });
      });
    }, { thread: [300, 1000] });
  };
  F.delivery = () => {   // 31 s: "Quotes delivery fees"
    ground(0);
    label('Quotes delivery.');
    chat([{ s: 'c', text: 'Do you have it in brown?' }, { s: 'a', text: 'Brown just sold out, but black and tan are in stock.' }, { s: 'c', text: 'Black then. Delivery to Lekki?', tm: '2:15 PM' },
      { s: 'a', text: 'Delivery within Lagos is ₦2,500 🚚', tm: '2:15 PM' }], { h: 500 });
    panel('Delivery fee', (x, y, w) => {
      circle(ctx, x + 60, y + 138, 12, '#fff'); text(ctx, 'Your store', x + 86, y + 146, 24, { wt: 600, fill: C.s7, ls: 0 });
      ctx.save(); ctx.strokeStyle = C.l; ctx.lineWidth = 5; ctx.setLineDash([2, 14]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 230, y + 138); ctx.lineTo(x + 470, y + 138); ctx.stroke(); ctx.restore();
      circle(ctx, x + 490, y + 138, 16, C.l); text(ctx, 'Lekki, Lagos', x + 518, y + 146, 24, { wt: 600, fill: '#fff', ls: 0 });
      text(ctx, '₦2,500', x + w - 40, y + 152, 56, { an: 'right', fill: C.l });
    }, { thread: [300, 1000] });
  };
  F.negotiate = () => {   // 34 s: "Negotiates within your limits"
    ground(0);
    label('Negotiates.');
    chat([{ s: 'a', text: 'Delivery within Lagos is ₦2,500 🚚' }, { s: 'c', text: 'Do 30k for me abeg 🙏🏾', tm: '2:16 PM' },
      { s: 'a', text: 'I can do ₦32,000. That’s my best price 🤝🏾', tm: '2:16 PM' }], { h: 500 });
    panel('Your limit · up to 10% off', (x, y, w) => {
      const X = v => x + 60 + (v - 29000) / 7000 * (w - 120), yb = y + 140;
      fillRR(ctx, X(29000), yb - 8, X(36000) - X(29000), 16, 8, 'rgba(255,255,255,.12)');
      fillRR(ctx, X(31500), yb - 8, X(35000) - X(31500), 16, 8, C.l);
      [[35000, 'Price ₦35,000', '#fff', -1], [31500, 'Lowest ₦31,500', C.l, -1]].forEach(([v, s, c]) => { ctx.fillStyle = c; ctx.fillRect(X(v) - 2, yb - 26, 4, 52); text(ctx, s, X(v), yb + 58, 22, { an: 'center', wt: 700, fill: c, ls: 0 }); });
      circle(ctx, X(30000), yb, 16, C.s6); text(ctx, '30,000 ✕', X(30000), yb - 34, 24, { an: 'center', wt: 700, fill: C.s7, ls: 0 });
      circle(ctx, X(32000), yb, 20, '#fff'); circle(ctx, X(32000), yb, 12, C.l); text(ctx, '₦32,000 ✓', X(32000) + 70, yb - 34, 26, { an: 'center', wt: 800, fill: '#fff', ls: 0 });
    }, { thread: [300, 1000] });
  };
  F.close = () => {   // 37 s: "And helps your customer complete the order": a real payment link
    ground(0);
    label('Sends a payment link.');
    chat([{ s: 'c', text: 'Deal! 🙌🏾', tm: '2:16 PM' }, { s: 'a', pay: 1, tap: 1, tm: '2:16 PM' }], { h: 740 });
  };
  const MODS = [
    ['Amaka', 'Sales', (x, y) => { ctx.save(); ctx.beginPath(); ctx.arc(x + 70, y + 130, 40, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(A.avatar, x + 30, y + 90, 80, 80); ctx.restore(); text(ctx, 'Sale closed', x + 128, y + 124, 26, { ls: 0 }); text(ctx, 'Tobi · 2:16 PM', x + 128, y + 158, 22, { wt: 600, fill: C.s5, ls: 0 }); }],
    ['Online store', 'nkemstudio.com.ng', (x, y) => { fillRR(ctx, x + 28, y + 86, 92, 92, 16, C.s1); prod('tote-black', x + 74, y + 166, 74, 0); text(ctx, 'Èkó Tote', x + 138, y + 124, 26, { ls: 0 }); text(ctx, '₦35,000', x + 138, y + 158, 22, { wt: 600, fill: C.s5, ls: 0 }); }],
    ['Inventory', 'Èkó Tote · Black', (x, y) => { text(ctx, '6', x + 40, y + 168, 72, { fill: C.s7 }); text(ctx, '→', x + 104, y + 160, 44, { fill: C.s5 }); text(ctx, '5', x + 168, y + 168, 72, {}); text(ctx, 'in stock', x + 232, y + 162, 24, { wt: 600, fill: C.s5, ls: 0 }); }],
    ['Orders', '#2048 · Tobi A.', (x, y) => { text(ctx, '₦34,500', x + 32, y + 156, 44, {}); fillRR(ctx, x + 250, y + 118, 96, 46, 23, C.ls); text(ctx, 'Paid', x + 298, y + 150, 24, { an: 'center', ls: 0 }); }],
    ['Payments', 'Into your Selmo Wallet', (x, y) => { fillRR(ctx, x + 28, y + 100, 196, 70, 35, C.l); text(ctx, '₦34,500', x + 126, y + 147, 32, { an: 'center' }); text(ctx, 'Paid by card', x + 240, y + 145, 22, { wt: 600, fill: C.s5, ls: 0 }); }],
    ['Delivery', 'Lekki, Lagos', (x, y) => { fillRR(ctx, x + 28, y + 100, 170, 64, 32, C.m); text(ctx, 'Send out', x + 113, y + 142, 26, { an: 'center', fill: '#fff', ls: 0 }); text(ctx, 'Partner picks up', x + 214, y + 142, 22, { wt: 600, fill: C.s5, ls: 0 }); }],
  ];
  const SLOT = [[72, 520], [608, 520], [72, 800], [608, 800], [72, 1080], [608, 1080]];
  function modules(lit, conn) {
    const hx = 540, hy = 870;
    SLOT.forEach(([x, y], i) => {   // spokes into the hub
      const on = conn > i, cx = x + 200, cy = y + 100;
      ctx.save(); ctx.strokeStyle = on ? C.l : C.s2; ctx.lineWidth = on ? 6 : 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.stroke(); ctx.restore();
    });
    SLOT.forEach(([x, y], i) => {
      const [n, sub, draw] = MODS[i], on = lit > i;
      ctx.save(); ctx.globalAlpha = on ? 1 : .5; card(x, y, 400, 200, 36);
      text(ctx, n, x + 32, y + 52, 30, { ls: 0 }); text(ctx, sub, x + 32, y + 82, 20, { wt: 600, fill: C.s5, ls: 0 });
      draw(x, y); if (on) { ctx.beginPath(); rr(ctx, x, y, 400, 200, 36); ctx.strokeStyle = C.l; ctx.lineWidth = 5; ctx.stroke(); }
      ctx.restore();
    });
    shadow(ctx, 1); lockTile(hx - 70, hy - 70, 140); shadow(ctx, 0);
  }
  F.system = () => {   // 39.5 s: pull back: Amaka's chat is one module of six around Selmo
    ground(0);
    cap(['Amaka is just *one part*', 'of the system.']);
    modules(1, 1);
  };
  F.together = () => {   // 45 s: each part lights as it is named and connects; the order runs through all of them
    ground(0);
    cap(['All of it together,', 'in *one place*.']);
    modules(6, 6);
  };
  F.less = () => {   // 50 s: everything has folded into Selmo; the line lands in big type
    ground(0);
    rich(ctx, 'Less time chasing sales.', 540, 470, 60, { an: 'center', fill: C.s7 });
    ctx.fillStyle = C.s7; ctx.fillRect(540 - tw(ctx, 'Less time chasing sales.', 60) / 2, 450, tw(ctx, 'Less time chasing sales.', 60), 5);
    rich(ctx, 'More time', 540, 640, 112, { an: 'center' });
    rich(ctx, '*growing*', 540, 770, 112, { an: 'center' });
    rich(ctx, 'your business.', 540, 900, 112, { an: 'center' });
    shadow(ctx, 1.2, 1.2); lockTile(540 - 90, 1010, 180); shadow(ctx, 0);
  };
  window.ready = (async () => {
    await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px "Plus Jakarta Sans"`, 'Aa₦Èkó·•Ọ')));
    for (const n of NAMES) A[n] = await img('../assets/props/' + n + '.png');
    A.avatar = await img('../assets/amaka/avatar.png'); A.logo = await img('../assets/logo-tile.png');
    PM = await (await fetch('../assets/props/meta.json')).json();
    ctx.font = '40px "Noto Color Emoji"'; ctx.fillText('🙏🏾👌🏾🤝🏾🙌🏾🚚🎉🔒⏪', 0, -100);
    return Object.keys(F);
  })();
  window.board = id => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; shadow(ctx, 0); F[id](); return cv.toDataURL('image/png'); };
})();
