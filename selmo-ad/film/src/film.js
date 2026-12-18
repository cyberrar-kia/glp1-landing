/* Selmo · "Meet Amaka" (v3, narration-led). Every frame is drawn from t alone; every time used here
   comes from timeline.js, which takes it from the words of the narration. */
const FILM = (() => {
  const T = TL, W = 1080, H = 1920;
  let A = null, AM = null, PM = null;
  const sizes = new Map();

  // ---------------------------------------------------------------- helpers
  const wh = (t, w) => ep(t, w[0], w[1], E.io4);
  const bump = (d, up = 8, hold = .35, down = 2.2) => d <= 0 ? 0 : (1 - Math.exp(-d * up)) * Math.exp(-Math.max(0, d - hold) * down);
  // navy from the dim until the shrink; from there an iris (drawReveal) closes the navy world into Amaka's avatar
  const darkness = t => t < T.s5.shrink[0] ? ep(t, T.s4.dimA, T.s4.dimB, E.io3) : 0;
  const bht = n => 86 + (n - 1) * 50;
  const lr = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  const AX = 172, AV = { x: 124, r: 30 };          // Amaka's bubbles start at AX; her avatar sits left of them

  // ---------------------------------------------------------------- camera for the ground: pan follows the whips, zoom follows S3
  function pan(t) {
    const s3 = T.s3;
    return 1080 * (wh(t, s3.whipIn) + wh(t, s3.whips[0]) + wh(t, s3.whips[1]) - wh(t, T.s4.whipBack) + wh(t, T.s7.whip));
  }
  function zoom3(t) {
    const s3 = T.s3, u = ep(t, s3.pull[0], s3.pull[1], E.io4), v = ep(t, s3.push[0], s3.push[1], E.io3);
    return { u, v, z: lerp(1, .5, u) * lerp(1, 1.32, v) };
  }
  function groundCam(t) {
    let s = 1;
    if (t > T.s3.pull[0] && t < T.s4.whipBack[1]) s = 1 + (zoom3(t).z - 1) * .35;
    if (t < T.s1.flyA + .6) s *= 1 + .06 * (1 - ep(t, 0, 2.5, E.io3));
    return { x: -.24 * pan(t), s };
  }
  function ground(ctx, d, cam = { x: 0, s: 1 }) {
    ctx.fillStyle = mix(C.st, C.m, d); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(540, 960); ctx.scale(cam.s, cam.s); ctx.translate(-540, -960);
    const ox = ((cam.x % 72) + 72) % 72;
    ctx.beginPath();
    for (let x = -432 + ox; x < W + 432; x += 72) { ctx.moveTo(x, -500); ctx.lineTo(x, H + 500); }
    for (let y = 54 - 504; y < H + 504; y += 72) { ctx.moveTo(-500, y); ctx.lineTo(W + 500, y); }
    const r = Math.round(lerp(11, 255, d)), g = Math.round(lerp(20, 255, d)), b = Math.round(lerp(55, 255, d));
    ctx.strokeStyle = `rgba(${r},${g},${b},${lerp(.05, .045, d).toFixed(3)})`; ctx.lineWidth = 2 / cam.s; ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------- props from the 3D renders (one scale for the whole family)
  function bag(ctx, key, cx, by, h, sh = 1) {
    const m = PM[key], k = h / PM['tote-black'].h;
    if (sh) {
      ctx.save(); ctx.filter = `blur(${Math.max(1, h * .03).toFixed(1)}px)`;
      ctx.beginPath(); ctx.ellipse(cx + h * .03, by - h * .005, (m.baseR[0] - m.baseL[0]) * k * .5, h * .045, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(11,20,55,${.22 * sh})`; ctx.fill(); ctx.restore();
    }
    ctx.drawImage(A.bags[key], cx - m.baseC[0] * k, by - m.baseC[1] * k, m.w * k, m.h * k);
  }
  function boxPos(cx, by, k) { const m = PM.box, bc = m.base.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); return [cx - bc[0] * k, by - bc[1] * k]; }
  function boxShadow(ctx, cx, by, k, a = 1) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k);
    ctx.save(); ctx.filter = 'blur(18px)'; ctx.beginPath();
    m.base.forEach((p, i) => { const X = x0 + p[0] * k, Y = y0 + p[1] * k + 6; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.closePath(); ctx.fillStyle = `rgba(11,20,55,${.2 * a})`; ctx.fill();
    ctx.filter = 'blur(5px)'; ctx.beginPath(); ctx.moveTo(x0 + m.base[0][0] * k, y0 + m.base[0][1] * k + 2); ctx.lineTo(x0 + m.base[1][0] * k, y0 + m.base[1][1] * k + 2);
    ctx.lineTo(x0 + m.base[2][0] * k, y0 + m.base[2][1] * k + 2); ctx.strokeStyle = `rgba(11,20,55,${.28 * a})`; ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
  }
  function boxImg(ctx, img, cx, by, k) { const [x0, y0] = boxPos(cx, by, k); ctx.drawImage(img, x0, y0, PM.box.w * k, PM.box.h * k); }
  function avatar(ctx, x, y, r) {
    ctx.save(); circle(ctx, x, y, r, C.ls); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(A.avatar, x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function ring(ctx, x, y, d, r0, r1, a = .5, w = 5) {
    if (d < 0 || d > .7) return;
    ctx.save(); ctx.globalAlpha *= a * (1 - d / .7); ctx.beginPath(); ctx.arc(x, y, lerp(r0, r1, E.out3(d / .7)), 0, Math.PI * 2);
    ctx.strokeStyle = C.l; ctx.lineWidth = w; ctx.stroke(); ctx.restore();
  }

  // ---------------------------------------------------------------- chat model
  const MSGS = (() => {
    const L = [
      { id: 'm1', who: 'c', k: 'link', t: T.s2.m1, anim: 'fade', tm: '2:14 PM', lines: ['Hello, is this bag still', 'available?'] },
      { id: 'm2', who: 'c', t: T.s4.m2, th: T.s4.whipBack[1], anim: 'none', tm: '2:20 PM', lines: ['Hello??'] },
    ];
    T.s6.msgs.forEach(m => L.push(Object.assign({}, m)));
    // a message that does not replace a typing bubble opens its space first, then lands in it
    L.forEach(m => { if (m.th === undefined) m.th = (m.who === 'c' || m.k === 'pay') && m.anim === undefined ? m.t - .22 : m.t; });
    return L;
  })();
  const AREPLY = MSGS.filter(m => m.who === 'a' && m.k !== 'typ').map(m => m.t);
  function msgSize(ctx, m) {
    if (sizes.has(m.id)) return sizes.get(m.id);
    let s;
    if (m.k === 'link') s = { w: 560, h: 280 + bht(m.lines.length) };
    else if (m.k === 'typ') s = { w: 150, h: 86 };
    else if (m.k === 'pay') s = { w: 600, h: 330 };
    else s = { w: Math.ceil(Math.max(...m.lines.map(l => tw(ctx, l, 38, 500, 0)))) + 56, h: bht(m.lines.length) };
    sizes.set(m.id, s); return s;
  }
  function layout(ctx, t) {
    const vis = MSGS.filter(m => t >= m.th && !(m.k === 'typ' && t > m.end + .3));
    let y = 1112; const out = [];
    for (let i = vis.length - 1; i >= 0; i--) {
      const m = vis[i], s = msgSize(ctx, m);
      let eh = E.out3(prog(t, m.th, m.th + .32));
      if (m.k === 'typ') eh *= 1 - E.out3(prog(t, m.end, m.end + .24));
      const tm = m.tm ? 36 : 0;
      out.unshift({ m, x: m.who === 'c' ? 960 - s.w : AX, y: y - tm - s.h, w: s.w, h: s.h });
      y -= (s.h + tm + 18) * eh;
    }
    return out;
  }
  function drawLinkContent(ctx, x, y, h, t, tile = 1) {
    fillRR(ctx, x + 12, y + 12, 536, 256, 22, C.m2);
    if (tile) { fillRR(ctx, x + 24, y + 24, 232, 232, 16, C.st); bag(ctx, 'tote-black', x + 140, y + 226, 190, .8); }
    text(ctx, 'Èkó Tote', x + 280, y + 96, 32, { fill: '#fff', ls: 0 });
    text(ctx, '₦35,000', x + 280, y + 142, 32, { fill: C.l, ls: 0 });
    text(ctx, 'nkemstudio.com.ng', x + 280, y + 188, 22, { wt: 500, fill: C.s7, ls: 0 });
    text(ctx, 'Hello, is this bag still', x + 28, y + 334, 38, { wt: 500, fill: '#fff', ls: 0 });
    text(ctx, 'available?', x + 28, y + 384, 38, { wt: 500, fill: '#fff', ls: 0 });
  }
  // the payment link Amaka sends: the exact order, priced. (₦32,000 agreed + ₦2,500 delivery = ₦34,500)
  function drawPayCard(ctx, x, y, t) {
    const P = T.s6.price, total = P.offer + P.delivery;
    const nf = v => '₦' + v.toLocaleString('en-US');
    fillRR(ctx, x, y, 600, 330, 32, C.s1); fillRR(ctx, x + 12, y + 12, 576, 306, 22, '#fff');
    text(ctx, 'Nkem Studio', x + 40, y + 62, 26, { ls: 0 });
    text(ctx, 'Payment link', x + 560, y + 62, 22, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(x + 40, y + 84, 520, 2);
    text(ctx, 'Èkó Tote · Black', x + 40, y + 128, 26, { wt: 600, ls: 0 }); text(ctx, nf(P.offer), x + 560, y + 128, 26, { an: 'right', ls: 0 });
    text(ctx, 'Delivery · Lekki', x + 40, y + 170, 26, { wt: 600, ls: 0 }); text(ctx, nf(P.delivery), x + 560, y + 170, 26, { an: 'right', ls: 0 });
    const d = t - T.s6.payTap, pr = d > 0 && d < .28 ? Math.sin(d / .28 * Math.PI) : 0;
    ctx.save(); ctx.translate(x + 300, y + 232); ctx.scale(1 - .05 * pr, 1 - .05 * pr);
    fillRR(ctx, -260, -34, 520, 68, 34, mix(C.m, C.m2, pr)); text(ctx, 'Pay ' + nf(total), 0, 11, 30, { an: 'center', fill: '#fff', ls: 0 });
    ctx.restore();
    ring(ctx, x + 300, y + 232, d, 30, 90, .6, 6);
    text(ctx, 'Card · Transfer · USSD', x + 300, y + 298, 20, { an: 'center', wt: 600, fill: C.s5, ls: 0 });
  }
  function drawBubble(ctx, L, t, o = {}) {
    const m = L.m; const c = m.who === 'c';
    let e = 1;
    if (m.anim !== 'none' && m.anim !== 'fade') e = E.xout(prog(t, m.t, m.t + .45));
    let a = m.anim === 'fade' ? E.out2(prog(t, m.t - .1, m.t + .2)) : clamp(e * 1.7);
    if (m.k === 'typ') a *= 1 - prog(t, m.end, m.end + .12);
    if (a <= 0) return;
    const x = L.x, y = L.y + (1 - e) * 40, w = L.w, h = L.h;
    ctx.save(); ctx.globalAlpha *= a;
    if (m.k === 'link') {
      fillRR(ctx, x, y, w, h, 32, C.m);
      drawLinkContent(ctx, x, y, h, t, t >= T.s1.flyB);
    } else if (m.k === 'typ') {
      fillRR(ctx, x, y, 150, 86, 32, C.s1);
      if (!o.noDots) for (let i = 0; i < 3; i++) {
        const ph = ((t - m.t) * 2.1 - i * .17) % 1, b = ph > 0 && ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0;
        ctx.globalAlpha = a * (.45 + .55 * b);
        circle(ctx, x + 40 + i * 35, y + 43 - 7 * b, 10, C.s5);
      }
    } else if (m.k === 'pay') {
      drawPayCard(ctx, x, y, t);
    } else {
      fillRR(ctx, x, y, w, h, 32, c ? C.m : C.s1);
      m.lines.forEach((ln, i) => text(ctx, ln, x + 28, y + 54 + i * 50, 38, { wt: 500, fill: c ? '#fff' : C.m, ls: 0 }));
    }
    if (m.tm) { ctx.globalAlpha = a; text(ctx, m.tm, c ? 960 : AX, y + h + 30, 22, { an: c ? 'right' : 'left', wt: 500, fill: C.s5, ls: 0 }); }
    ctx.restore();
  }
  const dotsC = () => [AX + 75, 1069];        // centre of the typing dots while they are the last message
  function chatState(t) {
    const s1 = T.s1;
    if (t < s1.flyA + .2) return null;
    if (t < T.s3.whipIn[1]) { const a = ep(t, s1.flyA - .1, s1.flyA + .3, E.out3); return { x: -1080 * wh(t, T.s3.whipIn), a, s: lerp(.965, 1, a) * (1 + .022 * ep(t, s1.flyB, T.s3.whipIn[0] + .4, E.sine)), ox: 540, oy: 870 }; }
    if (t < T.s4.whipBack[0]) return null;
    if (t < T.s5.push[1]) {
      const u = ep(t, T.s5.push[0], T.s5.push[1], E.in3), d = dotsC();
      return { x: -1080 * (1 - wh(t, T.s4.whipBack)), a: 1 - E.out2(prog(t, T.s5.push[0], T.s5.push[0] + .3)), s: (1 + 2.2 * u) * (1 + .03 * ep(t, T.s4.whipBack[1], T.s5.push[0], E.sine)), ox: d[0], oy: d[1] };
    }
    if (t < T.s6.cardIn) return null;
    if (t < T.s7.whip[1]) { const a = ep(t, T.s6.cardIn, T.s6.cardIn + .5, E.out3); return { x: -1080 * wh(t, T.s7.whip), a, s: lerp(.965, 1, a) * (1 + .02 * ep(t, T.s6.cardIn + .6, T.s7.whip[0], E.sine)), ox: 540, oy: 870 }; }
    return null;
  }
  // Amaka's avatar sits beside her latest message and slides down to each new one
  function avatarY(Ls, t) {
    const am = Ls.filter(L => L.m.who === 'a'); if (!am.length) return null;
    const cy = L => L.y + L.h - 43, cur = am[am.length - 1], prev = am[am.length - 2];
    return prev ? lerp(cy(prev), cy(cur), E.out3(prog(t, cur.m.th, cur.m.th + .3))) : cy(cur);
  }
  function drawChat(ctx, t, dark) {
    const st = chatState(t); if (!st) return;
    const Ls = layout(ctx, t);
    ctx.save();
    ctx.globalAlpha = st.a;
    ctx.translate(st.x, 0); ctx.translate(st.ox, st.oy); ctx.scale(st.s, st.s); ctx.translate(-st.ox, -st.oy);
    // card
    shadow(ctx, 1 - dark); fillRR(ctx, 72, 500, 936, 740, 44, '#fff'); shadow(ctx, 0);
    circle(ctx, 140, 550, 30, C.l); text(ctx, 'N', 140, 561, 30, { an: 'center', ls: 0 });
    text(ctx, 'Nkem Studio', 188, 542, 30, { ls: 0 }); text(ctx, 'online', 188, 578, 22, { wt: 500, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(72, 599, 936, 2);
    // messages
    ctx.save(); ctx.beginPath(); ctx.rect(72, 602, 936, 530); ctx.clip();
    const pushing = t >= T.s5.push[0] && t < T.s5.push[1] + .5;
    for (const L of Ls) {
      if (L.m.id === 'm1' && t >= T.s3.whipIn[0] && t < T.s4.whipBack[0]) continue;     // it became the banner
      if (L.m.id === 'm2' && t < T.s4.m2) continue;                                      // the banner is landing as m2
      if (L.y > 1132 || L.y + L.h + 40 < 602) continue;
      drawBubble(ctx, L, t, { noDots: pushing && L.m.k === 'typ' });
    }
    if (t >= T.s5.shrink[1] - .01) {
      const ay = avatarY(Ls, t);
      if (ay !== null) {
        let pulse = 0, rd = null;
        for (const at of AREPLY) { const d = t - at; if (d >= 0 && d < 1) { pulse = Math.max(pulse, Math.exp(-d * 7) * Math.sin(Math.min(d * 14, Math.PI))); rd = d; } }
        if (rd !== null) ring(ctx, AV.x, ay, rd, AV.r + 2, AV.r + 26, .55, 4);
        ctx.save(); ctx.translate(AV.x, ay); ctx.scale(1 + .1 * pulse, 1 + .1 * pulse); ctx.translate(-AV.x, -ay);
        avatar(ctx, AV.x, ay, AV.r); ctx.restore();
      }
    }
    const g = ctx.createLinearGradient(0, 602, 0, 662); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(72, 602, 936, 60);
    ctx.restore();
    // composer
    fillRR(ctx, 96, 1148, 888, 64, 32, C.s1);
    const s = T.s4; let n = 0;
    if (t >= s.typeA && t < s.backB) {
      const full = s.text.length;
      if (t < s.backA) { const u = prog(t, s.typeA, s.typeB); n = Math.floor(full * (u + .06 * Math.sin(u * 19))); }
      else n = Math.ceil(full * (1 - E.in2(prog(t, s.backA, s.backB))));
      n = Math.max(0, Math.min(full, n));
    }
    if (n > 0) {
      const str = s.text.slice(0, n); text(ctx, str, 126, 1192, 32, { wt: 500, ls: 0 });
      const cw = tw(ctx, str, 32, 500, 0);
      if (((t * 2) % 1) < .6 || t < s.typeB) { ctx.fillStyle = C.m; ctx.fillRect(129 + cw, 1164, 3, 36); }
    } else text(ctx, 'Message', 126, 1192, 32, { wt: 500, fill: C.s5, ls: 0 });
    ctx.restore();
  }
  function msgRect(ctx, t, id) { const L = layout(ctx, t).find(z => z.m.id === id); return L ? [L.x, L.y, L.w, L.h] : null; }

  // ---------------------------------------------------------------- S1: the store, on the customer's phone
  const PCY = 900;
  const phoneS = t => lerp(1.26, 1.14, ep(t, 0, 2.5, E.io3)) * (1 + 1.6 * ep(t, T.s1.flyA, T.s1.flyA + .5, E.in3));
  const phoneR = t => lerp(-.045, 0, ep(t, 0, 1.9, E.io3));
  const GRID = [
    { key: 'tote-black', name: 'Èkó Tote', price: '₦35,000' }, { key: 'bag-mini', name: 'Mini Bag', price: '₦22,000' },
    { key: 'bag-bucket', name: 'Bucket Bag', price: '₦28,000' }, { key: 'bag-shopper', name: 'Shopper', price: '₦30,000' },
  ];
  function drawPhone(ctx, t) {
    const s1 = T.s1; if (t > s1.flyA + .6) return;
    const s = phoneS(t), a = 1 - ep(t, s1.flyA + .12, s1.flyA + .45, E.in2);
    const y = 500;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(540, PCY); ctx.rotate(phoneR(t)); ctx.scale(s, s); ctx.translate(-540, -870);
    ctx.save(); ctx.filter = 'blur(12px)'; ctx.beginPath(); ctx.ellipse(548, 1256, 210, 18, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(11,20,55,.18)'; ctx.fill(); ctx.restore();
    fillRR(ctx, 359, y, 362, 740, 56, C.m); fillRR(ctx, 369, y + 10, 342, 720, 47, '#fff'); fillRR(ctx, 485, y + 22, 110, 26, 13, C.m);
    fillRR(ctx, 383, y + 60, 314, 38, 19, C.s1); text(ctx, 'nkemstudio.com.ng', 540, y + 86, 18, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    text(ctx, 'Nkem Studio', 383, y + 138, 24, { ls: 0 });
    const op = ep(t, s1.open[0], s1.open[1], E.io3), so = lerp(170, 0, ep(t, s1.scroll[0], s1.scroll[1], E.io3));
    ctx.save(); ctx.beginPath(); ctx.roundRect(369, y + 152, 342, 578, [0, 0, 47, 47]); ctx.clip();
    // grid page (fades as the chosen bag opens)
    const fa = 1 - clamp(op * 2.5);
    if (fa > 0) {
      ctx.save(); ctx.globalAlpha *= fa;
      text(ctx, 'New in', 383, y + 186 + so, 20, { wt: 700, fill: C.s5, ls: 0 });
      GRID.forEach((g, i) => {
        const gx = i % 2 ? 547 : 381, gy = y + 202 + so + Math.floor(i / 2) * 214;
        if (i > 0) { fillRR(ctx, gx, gy, 152, 152, 18, C.st); bag(ctx, g.key, gx + 76, gy + 136, 104, .8); }
        text(ctx, g.name, gx + 2, gy + 182, 18, { wt: 700, ls: 0 }); text(ctx, g.price, gx + 2, gy + 206, 18, { wt: 600, fill: C.s6, ls: 0 });
      });
      ctx.restore();
    }
    // the chosen bag: grid tile -> product photo
    const gr = [381, y + 202 + so, 152, 152], pr = [381, y + 156, 318, 292], R = lr(gr, pr, op);
    const dt = t - s1.tapTile, press = dt > 0 && dt < .22 ? Math.sin(dt / .22 * Math.PI) : 0;
    ctx.save(); ctx.translate(R[0] + R[2] / 2, R[1] + R[3] / 2); ctx.scale(1 - .05 * press, 1 - .05 * press); ctx.translate(-(R[0] + R[2] / 2), -(R[1] + R[3] / 2));
    if (t < s1.flyA) { fillRR(ctx, ...R, lerp(18, 22, op), C.st); bag(ctx, 'tote-black', R[0] + R[2] / 2, R[1] + R[3] * lerp(136 / 152, 270 / 292, op), lerp(104, 236, op), .9); }
    else fillRR(ctx, ...pr, 22, C.s1);
    ctx.restore();
    if (dt > -.05 && dt < .7) ring(ctx, gr[0] + 76, gr[1] + 76, dt, 22, 60, .9, 6);
    // product page
    const pa = ep(t, s1.open[0] + .25, s1.open[1] + .15);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha *= clamp(pa * 1.4); ctx.translate(0, (1 - pa) * 26);
      const tp = s1.tap, d = t - tp;
      const pz = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0;
      ctx.save(); ctx.translate(670, y + 186); ctx.scale(1 - .12 * pz, 1 - .12 * pz);
      circle(ctx, 0, 0, 20, '#fff');
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -11); ctx.moveTo(-7, -4); ctx.lineTo(0, -11); ctx.lineTo(7, -4); ctx.moveTo(-9, 2); ctx.lineTo(-9, 10); ctx.lineTo(9, 10); ctx.lineTo(9, 2);
      ctx.strokeStyle = C.m; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      if (d > -.05 && d < .7) {
        ring(ctx, 670, y + 186, d, 22, 48, 1, 6);
        const f = clamp((d + .05) / .2) * (1 - clamp((d - .3) / .3));
        circle(ctx, 670, y + 186, 30, `rgba(11,20,55,${(.10 * f).toFixed(3)})`);
      }
      text(ctx, 'Èkó Tote', 383, y + 496, 28, { ls: 0 }); text(ctx, '₦35,000', 383, y + 546, 32, { ls: 0 });
      [C.bk, C.tn, '#7A4A2A'].forEach((c, i) => circle(ctx, 395 + i * 36, y + 588, 11, c));
      ctx.beginPath(); ctx.arc(395, y + 588, 16, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(459, y + 597); ctx.lineTo(475, y + 579); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      fillRR(ctx, 383, y + 626, 314, 58, 29, C.m); text(ctx, 'Buy now', 540, y + 663, 22, { an: 'center', fill: '#fff', ls: 0 });
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }
  function drawFlyTile(ctx, t) {
    const a = T.s1.flyA, b = T.s1.flyB; if (t < a || t >= b) return;
    const u = E.io3(prog(t, a, b)), s = phoneS(a);
    const tr = (x, y) => [540 + (x - 540) * s, PCY + (y - 870) * s];
    const [sx, sy] = tr(381, 656), sw = 318 * s, shh = 292 * s;
    const x = lerp(sx, 424, u), y = lerp(sy, 684, u), w = lerp(sw, 232, u), h = lerp(shh, 232, u);
    ctx.save(); shadow(ctx, Math.sin(u * Math.PI) * .9, 1.2); fillRR(ctx, x, y, w, h, lerp(22 * s, 16, u), C.st); shadow(ctx, 0);
    ctx.beginPath(); ctx.roundRect(x, y, w, h, lerp(22 * s, 16, u)); ctx.clip();
    bag(ctx, 'tote-black', x + w / 2, y + h * lerp(270 / 292, 202 / 232, u), lerp(236 * s, 190, u), .9);
    ctx.restore();
  }

  // ---------------------------------------------------------------- banner (S3/S4) and alert (S7/S8)
  const BN = [108, 500, 864, 140];
  function bannerTobi(ctx, x, y, t, a) {
    ctx.save(); ctx.globalAlpha *= a;
    circle(ctx, x + 72, y + 70, 38, C.m2); text(ctx, 'T', x + 72, y + 82, 32, { an: 'center', fill: '#fff', ls: 0 });
    const sw = ep(t, T.s3.hello, T.s3.hello + .3, E.io3);
    const line = (tt, pv, al) => { ctx.save(); ctx.globalAlpha *= al; text(ctx, tt, x + 132, y + 56, 28, { ls: 0 }); text(ctx, pv, x + 132, y + 100, 28, { wt: 500, fill: C.s6, ls: 0 }); ctx.restore(); };
    if (sw < 1) line('Tobi · 2:14 PM', 'Hello, is this bag still available?', 1 - sw);
    if (sw > 0) line('Tobi · 2:20 PM', 'Hello??', sw);
    const B = T.s3.badge; if (t >= B[0][0]) {
      const p = pop(t, B[0][0], 20, .5);
      let i = 0; for (let k = 0; k < B.length; k++) if (t >= B[k][0]) i = k;
      const roll = i > 0 ? ep(t, B[i][0], B[i][0] + .28, E.io3) : 1;
      ctx.save(); ctx.translate(x + 770, y + 54); ctx.scale(lerp(.6, 1, p), lerp(.6, 1, p)); ctx.globalAlpha *= clamp(p * 2);
      fillRR(ctx, -68, -24, 136, 48, 24, C.l);
      ctx.beginPath(); ctx.rect(-68, -24, 136, 48); ctx.clip();
      if (i > 0 && roll < 1) text(ctx, `+${B[i - 1][1]} chats`, 0, 9 - 40 * roll, 24, { an: 'center', ls: 0 });
      text(ctx, `+${B[i][1]} chats`, 0, 9 + 40 * (1 - roll), 24, { an: 'center', ls: 0 });
      ctx.restore();
    }
    ctx.restore();
  }
  function bannerSelmo(ctx, x, y, a) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.drawImage(A.logo, x + 34, y + 32, 76, 76);
    text(ctx, 'Selmo · now', x + 132, y + 56, 28, { ls: 0 });
    text(ctx, 'New order 🎉 ₦34,500 · Èkó Tote · Tobi A.', x + 132, y + 100, 28, { wt: 500, fill: C.s6, ls: 0 });
    ctx.restore();
  }
  function drawBanner(ctx, t) {
    const s3 = T.s3, s4 = T.s4;
    if (t >= s3.whipIn[0] && t < s4.m2) {
      const mi = [s3.whipIn[0], s3.whipIn[0] + .38], mo = [s4.whipBack[0], s4.m2];
      if (t < mi[1]) {
        const u = E.io3(prog(t, mi[0], mi[1]));
        const R = lr([400, 660, 560, 416], BN, u), rad = lerp(32, 40, u), fill = mix(C.m, '#fff', clamp(u * 1.4)), inA = E.out2(prog(u, .55, 1));
        ctx.save(); shadow(ctx, u); fillRR(ctx, ...R, rad, fill); shadow(ctx, 0);
        ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
        ctx.globalAlpha = 1 - clamp(u / .4); drawLinkContent(ctx, R[0], R[1], R[3], t); ctx.restore();
        bannerTobi(ctx, R[0], R[1], t, inA);
        return;
      }
      if (t >= mo[0]) {
        const tgt = msgRect(ctx, t, 'm2'); const st = chatState(t); const cx = st ? st.x : 0;
        const u = E.io3(prog(t, mo[0], mo[1]));
        const to = tgt ? [tgt[0] + cx, tgt[1], tgt[2], tgt[3]] : BN;
        const R = lr(BN, to, u), rad = lerp(40, 32, u), fill = mix('#fff', C.m, clamp((u - .2) * 1.6));
        ctx.save(); shadow(ctx, 1 - u); fillRR(ctx, ...R, rad, fill); shadow(ctx, 0);
        ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
        bannerTobi(ctx, R[0], R[1], t, 1 - clamp(u / .4));
        ctx.globalAlpha = clamp((u - .55) / .45); text(ctx, 'Hello??', R[0] + 28, R[1] + 54, 38, { wt: 500, fill: '#fff', ls: 0 });
        ctx.restore();
        return;
      }
      // the notification holds while the day rushes past; on "somewhere in all that" focus pulls to it
      const v = zoom3(t).v, k = 1 + .07 * v;
      ctx.save(); ctx.translate(540, 570); ctx.scale(k, k); ctx.translate(-540, -570);
      shadow(ctx, 1 + v); fillRR(ctx, ...BN, 40, '#fff'); shadow(ctx, 0); bannerTobi(ctx, BN[0], BN[1], t, 1);
      ctx.restore();
      return;
    }
    const s7 = T.s7, s8 = T.s8;
    if (t >= s7.alert - .05 && t < s8.morph[1]) {
      if (t < s8.morph[0]) {
        const p = pop(t, s7.alert, 15, .62), y = lerp(BN[1] - 150, BN[1], p);
        ctx.save(); ctx.globalAlpha = clamp((t - s7.alert) / .12);
        shadow(ctx, 1); fillRR(ctx, BN[0], y, BN[2], BN[3], 40, '#fff'); shadow(ctx, 0); bannerSelmo(ctx, BN[0], y, 1);
        ctx.restore(); return;
      }
      const u = E.io3(prog(t, s8.morph[0], s8.morph[1]));
      const R = lr(BN, SC, u);
      ctx.save(); shadow(ctx, 1); fillRR(ctx, ...R, lerp(40, 44, u), '#fff'); shadow(ctx, 0);
      ctx.beginPath(); ctx.roundRect(...R, lerp(40, 44, u)); ctx.clip();
      bannerSelmo(ctx, R[0], R[1], 1 - clamp(u / .35));
      ctx.globalAlpha = clamp((u - .5) / .5); sysHeader(ctx);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- the seller's day (S3), and the box again (S7)
  function sellerCam(t) {
    const s3 = T.s3; let x0 = null;
    if (t >= s3.whipIn[0] && t < s3.whipIn[1]) x0 = 1080 * (1 - wh(t, s3.whipIn));
    else if (t >= s3.whipIn[1] && t < T.s4.whipBack[1]) {
      x0 = -1080 * (wh(t, s3.whips[0]) + wh(t, s3.whips[1]));
      if (t >= T.s4.whipBack[0]) x0 += 1080 * wh(t, T.s4.whipBack);
    }
    if (x0 === null) return null;
    const Z = zoom3(t);
    return { x0: x0 + 1460 * Z.u, sp: lerp(1080, 700, Z.u), z: Z.z, v: Z.v };
  }
  function drawSeller(ctx, t) {
    const k = .72, by = 1150;
    const cam = sellerCam(t);
    if (cam) {
      ctx.save();
      ctx.translate(540, 1050); ctx.scale(cam.z, cam.z); ctx.translate(-540, -1050);
      if (cam.v > 0) { ctx.globalAlpha = lerp(1, .35, cam.v); ctx.filter = `blur(${(8 * cam.v).toFixed(1)}px)`; }
      const blurF = ctx.filter;
      // station 0: packing
      const c0 = 540 + cam.x0;
      if (c0 > -900 && c0 < 2000) {
        boxShadow(ctx, c0, by, k); ctx.filter = blurF; boxImg(ctx, A.boxPlain, c0, by, k);
        const [a, b] = T.s3.tape; const u = prog(t, a, b);
        if (u > 0) tapeWipe(ctx, c0, by, k, E.io3(u));
      }
      // station 1: restocking
      const c1 = 540 + cam.sp + cam.x0;
      if (c1 > -900 && c1 < 2000) T.s3.totes.forEach((tl, i) => {
        const cx = c1 + (i - 1) * 300, d = t - tl;
        if (d < -.26) return;
        const fall = d < 0 ? E.in2(1 + d / .26) : 1;
        const y = d < 0 ? lerp(by - 300, by, fall) : by;
        const sq = d > 0 ? Math.exp(-d * 9) * Math.sin(d * 30) * .05 : 0;
        ctx.save(); ctx.globalAlpha *= clamp((d + .26) / .1);
        ctx.translate(cx, y); ctx.scale(1 + sq, 1 - sq); ctx.translate(-cx, -y);
        ctx.filter = blurF; bag(ctx, i === 1 ? 'tote-tan' : 'tote-black', cx, y, 340, d < 0 ? fall : 1); ctx.filter = blurF;
        ctx.restore();
      });
      // station 2: sorting deliveries
      const c2 = 540 + 2 * cam.sp + cam.x0;
      if (c2 > -900 && c2 < 2000) {
        const d = t - T.s3.label, sq = d > 0 ? Math.exp(-d * 10) * Math.sin(d * 34) * .025 : 0;
        ctx.save(); ctx.translate(c2, by); ctx.scale(1 + sq, 1 - sq); ctx.translate(-c2, -by);
        boxShadow(ctx, c2, by, k); ctx.filter = blurF; boxImg(ctx, A.boxTaped, c2, by, k);
        if (d > -.12) labelSlap(ctx, c2, by, k, d);
        ctx.restore();
      }
      ctx.restore();
    }
    // S7: the taped box again, the alert lands over it
    const s7 = T.s7;
    if (t >= s7.whip[0] && t < T.s8.morph[1] + .1) {
      const cx = 540 + 1080 * (1 - wh(t, s7.whip));
      const out = ep(t, T.s8.morph[0], T.s8.morph[0] + .45, E.in3);
      ctx.save(); ctx.globalAlpha = 1 - out; const yy = by + 160 * out;
      boxShadow(ctx, cx, yy, k); boxImg(ctx, A.boxLabeled, cx, yy, k); ctx.restore();
    }
  }
  function tapeWipe(ctx, cx, by, k, u) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k), P = p => [x0 + p[0] * k, y0 + p[1] * k];
    const [b, e, f] = m.tape.map(P); const ft = m.frontTop.map(P);
    ctx.save(); ctx.beginPath();
    const u1 = clamp(u / .62), u2 = clamp((u - .62) / .38);
    const nx = e[0] - b[0], ny = e[1] - b[1], L = Math.hypot(nx, ny), dx = nx / L, dy = ny / L, px = -dy, py = dx;
    const cut = [lerp(b[0], e[0], u1), lerp(b[1], e[1], u1)], big = 900;
    ctx.moveTo(b[0] - dx * 200 + px * big, b[1] - dy * 200 + py * big);
    ctx.lineTo(b[0] - dx * 200 - px * big, b[1] - dy * 200 - py * big);
    ctx.lineTo(cut[0] - px * big, cut[1] - py * big);
    ctx.lineTo(cut[0] + px * big, cut[1] + py * big);
    ctx.closePath();
    if (u2 > 0) {
      const ey = lerp(e[1], f[1], u2) + 2;
      ctx.rect(e[0] - 140, Math.min(ft[0][1], ft[1][1]) - 30, 280, ey - Math.min(ft[0][1], ft[1][1]) + 30);
    }
    ctx.clip();
    if (u2 <= 0) {
      ctx.beginPath(); ctx.moveTo(ft[0][0] - 400, ft[0][1] - 4 - (ft[1][1] - ft[0][1]) * 400 / (ft[1][0] - ft[0][0]));
      ctx.lineTo(ft[1][0] + 400, ft[1][1] - 4 + (ft[1][1] - ft[0][1]) * 400 / (ft[1][0] - ft[0][0]));
      ctx.lineTo(ft[1][0] + 400, -2000); ctx.lineTo(ft[0][0] - 400, -2000); ctx.closePath(); ctx.clip();
    }
    boxImg(ctx, A.boxTaped, cx, by, k);
    ctx.restore();
  }
  function labelSlap(ctx, cx, by, k, d) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k), P = p => [x0 + p[0] * k, y0 + p[1] * k];
    const q = m.label.map(P), c = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const p = d < 0 ? 0 : pop(d, 0, 26, .55), s = d < 0 ? 1.5 : lerp(1.5, 1, p);
    ctx.save(); ctx.globalAlpha *= clamp((d + .12) / .1);
    ctx.translate(c[0], c[1] - (d < 0 ? 30 * (-d / .12) : 0)); ctx.rotate(lerp(-.06, 0, p)); ctx.scale(s, s); ctx.translate(-c[0], -c[1]);
    ctx.beginPath(); q.forEach((pt, i) => i ? ctx.lineTo(...pt) : ctx.moveTo(...pt)); ctx.closePath(); ctx.clip();
    boxImg(ctx, A.boxLabeled, cx, by, k);
    ctx.restore();
  }

  // ---------------------------------------------------------------- S5 reveal
  const AMK = { x0: -336, y0: 468, size: 1454 };
  function amakaIdle(t, t0) {
    const d = t - t0;
    return { th: .8 * Math.sin(2 * Math.PI * d / 3.7 + .4), sw: 4.5 * Math.sin(2 * Math.PI * d / 2.9 - .9), br: 1 + .004 * (.5 - .5 * Math.cos(2 * Math.PI * d / 3.6)) };
  }
  function drawReveal(ctx, t) {
    const s5 = T.s5; if (t < s5.push[0] || t > s5.shrink[1] + .02) return;
    // dots: from the typing bubble to three lime dots, pings, then the middle one becomes the disc
    const u = ep(t, s5.push[0], s5.push[1], E.io3);
    const merge = ep(t, s5.disc, s5.disc + .22, E.in3);
    const [dx0, dy0] = dotsC();
    if (t < s5.disc + .25) for (let i = 0; i < 3; i++) {
      const sx = dx0 - 35 + i * 35, tx = 420 + i * 120, ty = 870;
      let x = lerp(sx, tx, u), y = lerp(dy0, ty, u), r = lerp(10, 36, u);
      const pg = t - s5.pings[i]; const pb = pg > 0 ? Math.exp(-pg * 9) * Math.sin(Math.min(pg * 20, Math.PI)) : 0;
      r *= 1 + .28 * pb;
      if (i !== 1) { x = lerp(x, 540, merge); r *= 1 - merge * .7; }
      if (pg > 0 && pg < .5) { ctx.save(); ctx.globalAlpha = .45 * (1 - pg / .5); ctx.beginPath(); ctx.arc(x, y, lerp(36, 74, E.out3(pg / .5)), 0, Math.PI * 2); ctx.strokeStyle = C.l; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      if (!(i === 1 && t >= s5.disc)) { ctx.save(); ctx.globalAlpha = i === 1 || merge < 1 ? 1 : 0; circle(ctx, x, y, r, mix(C.s5, C.l, u)); ctx.restore(); }
    }
    if (t < s5.disc) return;
    // disc + Amaka; on the shrink she travels into her avatar beside the conversation
    const sh = E.io3(prog(t, s5.shrink[0], s5.shrink[1]));
    const grow = pop(t, s5.disc, 9, .72);
    const AY = dotsC()[1];
    let dc = [lerp(540, 580, grow), lerp(870, 880, grow)], dr = lerp(36, 360, grow);
    dc = [lerp(dc[0], AV.x, sh), lerp(dc[1], AY, sh)]; dr = Math.exp(lerp(Math.log(dr), Math.log(AV.r), sh));
    const R = t < s5.shrink[0] ? 1e4 : Math.max(dr, lerp(1300, AV.r, E.sine(prog(t, s5.shrink[0], s5.shrink[1]))));
    if (t >= s5.shrink[0] && sh < 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(dc[0], dc[1], R, 0, Math.PI * 2); ctx.clip(); ground(ctx, 1); ctx.restore();
    }
    circle(ctx, dc[0], dc[1], dr, mix(C.l, C.ls, sh));
    if (t >= s5.rise[0]) {
      const r = ep(t, s5.rise[0], s5.rise[1], E.out3), id = amakaIdle(t, s5.rise[0]);
      const g = bump(t - s5.gesture);
      const settle = 2.6 * (1 - spring(t, s5.rise[0] + .2, 6));
      const fc0 = [AMK.x0 + 650 * AMK.size / 1024, AMK.y0 + 250 * AMK.size / 1024];
      const size = Math.exp(lerp(Math.log(AMK.size), Math.log(1024 * 2 * AV.r / 360), sh));
      const fc = [lerp(fc0[0], AV.x, sh), lerp(fc0[1] + 620 * (1 - r), AY, sh)];
      const cl = sh > 0 ? [dc[0], dc[1], Math.min(R, dr * lerp(5, 1, E.io3(prog(t, s5.shrink[0], s5.shrink[0] + .62))))] : null;
      const y0 = fc[1] - 250 * size / 1024, bot = y0 + size, fk = clamp(sh / .12);
      AM.draw({ x0: fc[0] - 650 * size / 1024, y0, size, th: id.th + settle, ta: 4 * g, sw: id.sw + settle * 2, br: id.br, alpha: clamp((t - s5.rise[0]) / .07), clip: cl,
        fade: fk > 0 ? [bot - size * .26 * fk, bot - size * .01] : null });
      ctx.drawImage(AM.canvas, 0, 0);
    }
  }

  // ---------------------------------------------------------------- S8/S9: one order, one system
  const SC = [72, 520, 936, 712], ROWY = [718, 818, 918, 1018, 1118], RX = 146;
  const ROWS = [
    { n: 'Online store', d: 'nkemstudio.com.ng' },
    { n: 'Inventory', d: 'Èkó Tote · Black' },
    { n: 'Orders', d: '#2048 · Tobi A. · Lekki' },
    { n: 'Payments', d: 'Payment link · Selmo Wallet' },
    { n: 'Delivery', d: 'Send out · partner pickup' },
  ];
  const ICON = [112, 552, 64, 64], TILE = [460, 800, 160, 160], LOCK = [236, 640, 160, 160];
  function sysHeader(ctx, logo = 1) {
    if (logo) ctx.drawImage(A.logo, ...ICON);
    text(ctx, 'Order #2048', 200, 592, 36, { ls: 0 });
    text(ctx, 'Èkó Tote · Black · ₦34,500', 200, 628, 24, { wt: 500, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(112, 660, 856, 2);
  }
  function sysWidget(ctx, t, i, y) {
    const s = T.s9.stops[i];
    if (i === 0) { fillRR(ctx, 888, y - 50, 72, 72, 16, C.st); bag(ctx, 'tote-black', 924, y + 14, 58, .6); }
    else if (i === 1) {
      const u = ep(t, s + .2, s + .6, E.io3);
      ctx.save(); ctx.beginPath(); ctx.rect(860, y - 56, 100, 66); ctx.clip();
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * (1 - clamp(u * 1.7)); text(ctx, '6', 960, y + 2 - 64 * u, 58, { an: 'right' });
      ctx.globalAlpha = a0 * clamp((u - .3) * 1.7); text(ctx, '5', 960, y + 2 + 64 * (1 - u), 58, { an: 'right' });
      ctx.restore();
      text(ctx, 'in stock', 960, y + 34, 20, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
    } else if (i === 2) text(ctx, '₦34,500', 960, y - 2, 32, { an: 'right', ls: 0 });
    else if (i === 3) { fillRR(ctx, 896, y - 44, 64, 50, 12, C.m); circle(ctx, 944, y - 19, 7, C.l); }
    else if (i === 4) {
      const d = t - s - .3, pr = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0;
      ctx.save(); ctx.translate(890, y - 16); ctx.scale(1 - .06 * pr, 1 - .06 * pr);
      fillRR(ctx, -70, -28, 140, 56, 28, mix(C.m, C.m2, pr)); text(ctx, 'Send out', 0, 8, 22, { an: 'center', fill: '#fff', ls: 0 });
      ctx.restore();
    }
  }
  function drawSystem(ctx, t) {
    const s9 = T.s9, mEnd = T.s8.morph[1];
    if (t < mEnd || t > T.s10.dayIn[0] + .02) return;
    const st = s9.stops; let n = -1; for (let i = 0; i < 5; i++) if (t >= st[i] - .05) n = i;
    const tog = ep(t, s9.together[0], s9.together[0] + .6, E.io3);
    const cu = E.io4(prog(t, s9.collapse[0], s9.collapse[1]));
    // camera: follows the order down the rail, then pulls back to see it all
    const fy = n < 0 ? ROWY[0] : lerp(n > 0 ? ROWY[n - 1] : ROWY[0], ROWY[n], ep(t, st[n] - .05, st[n] + .35, E.io3));
    const track = ep(t, s9.railIn, s9.railIn + .6, E.io3) * (1 - tog);
    const cu0 = E.io4(prog(t, s9.collapse[0], s9.collapse[1]));
    const cz = lerp((1 + .035 * track) * lerp(1, .97, tog), 1, cu0), ty = -(fy - 918) * .14 * track;
    // collapse: the card folds into one tile, the system
    const R = lr(SC, [460, 800, 160, 160], cu), rad = lerp(44, 160 * .19, cu);
    ctx.save();
    ctx.translate(540, 876); ctx.scale(cz, cz); ctx.translate(-540, -876 + ty * (1 - cu));
    shadow(ctx, 1); fillRR(ctx, ...R, rad, mix('#fff', C.l, clamp(cu * 1.6))); shadow(ctx, 0);
    ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
    const ca = 1 - clamp(cu * 3);           // contents leave first
    if (ca > 0) {
      ctx.save(); ctx.globalAlpha *= ca;
      sysHeader(ctx, 0);
      // rail
      const ra = ep(t, s9.railIn, s9.railIn + .45, E.io3);
      const y0 = ROWY[0] - 12, y1 = lerp(y0, ROWY[4] - 12, ra);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(RX, y0); ctx.lineTo(RX, y1); ctx.strokeStyle = C.s2; ctx.lineWidth = 6; ctx.stroke();
      if (n >= 0) {
        const py = lerp(n > 0 ? ROWY[n - 1] - 12 : y0, ROWY[n] - 12, ep(t, st[n] - .05, st[n] + .3, E.io3));
        ctx.beginPath(); ctx.moveTo(RX, y0); ctx.lineTo(RX, py); ctx.strokeStyle = C.l; ctx.lineWidth = lerp(6, 10, tog); ctx.stroke();
      }
      // the active row's band moves with the order
      if (n >= 0 && tog < 1) { ctx.save(); ctx.globalAlpha *= 1 - tog; fillRR(ctx, 96, fy - 64, 888, 96, 22, C.st); ctx.restore(); }
      ROWS.forEach((r, i) => {
        const ap = ep(t, s9.railIn + .1 + i * .06, s9.railIn + .45 + i * .06); if (ap <= 0) return;
        const on = i <= n, p = on ? pop(t, st[i] - .05, 18, .55) : 0;
        const wave = tog > 0 ? bump(t - s9.together[0] - i * .08, 10, .1, 4) : 0;
        ctx.save(); ctx.globalAlpha *= ap;
        const ny = ROWY[i] - 12, nr = (on ? lerp(14, 18, p) : 14) * (1 + .3 * wave);
        if (on) { circle(ctx, RX, ny, nr, C.l); ctx.beginPath(); ctx.arc(RX, ny, nr, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 5 * (i === n ? p : 1) * (1 - tog) + 4 * tog; ctx.stroke(); }
        else { circle(ctx, RX, ny, 14, '#fff'); ctx.beginPath(); ctx.arc(RX, ny, 14, 0, Math.PI * 2); ctx.strokeStyle = C.s2; ctx.lineWidth = 5; ctx.stroke(); }
        const ta = on ? 1 : .32, sx = on ? (1 - ep(t, st[i] - .05, st[i] + .35)) * 24 : 0;
        ctx.globalAlpha *= ta; ctx.translate(sx, 0);
        text(ctx, r.n, 196, ROWY[i] - 2, 34, { fill: on ? C.m : C.s5 });
        text(ctx, r.d, 196, ROWY[i] + 33, 25, { wt: 500, fill: C.s5, ls: 0 });
        if (on) sysWidget(ctx, t, i, ROWY[i]);
        ctx.restore();
      });
      ctx.restore();
    }
    ctx.restore();
    ctx.drawImage(A.logo, ...lr(ICON, TILE, cu));       // the order's Selmo icon becomes the one system
    ctx.restore();
  }

  // ---------------------------------------------------------------- S10: the day the busywork used to fill
  const DC = [72, 520, 936, 712], HOURS = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM'];
  const BLK = [
    { t: 'Replying to customer chats', y: 676, h: 188, pill: 'Amaka · customer chats', av: 1 },
    { t: 'Checking stock', y: 876, h: 88, pill: 'Selmo · inventory' },
    { t: 'Arranging deliveries', y: 976, h: 88, pill: 'Selmo · delivery' },
  ];
  const NEW = ['bag-bucket', 'bag-mini', 'bag-shopper'];
  function drawDay(ctx, t) {
    const s = T.s10; if (t < s.dayIn[0] || t > s.out[1] + .02) return;
    const ui = E.io4(prog(t, s.dayIn[0], s.dayIn[1]));
    const uo = E.io4(prog(t, s.out[0], s.out[1]));
    const R = lr(lr(TILE, DC, ui), LOCK, uo), rad = lerp(160 * .19, 44, ui * (1 - uo));
    const icon = uo > 0 ? lr(ICON, LOCK, uo) : lr(TILE, ICON, ui);
    const push = 1 + .03 * ep(t, s.dayIn[1], s.out[0], E.sine) * (1 - uo);
    ctx.save(); ctx.translate(540, 880); ctx.scale(push, push); ctx.translate(-540, -880);
    shadow(ctx, 1); fillRR(ctx, ...R, rad, mix(C.l, '#fff', clamp(ui * 1.8) * (1 - clamp(uo * 1.8)))); shadow(ctx, 0);
    ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
    const ca = clamp((ui - .55) / .45) * (1 - clamp(uo * 3));
    if (ca > 0) {
      ctx.save(); ctx.globalAlpha *= ca;
      text(ctx, 'Today', 200, 598, 40, { ls: 0 });
      text(ctx, 'Nkem Studio', 960, 596, 24, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
      ctx.fillStyle = C.s2; ctx.fillRect(112, 640, 856, 2);
      HOURS.forEach((h, i) => {
        const y = 672 + i * 100;
        text(ctx, h, 112, y + 8, 20, { wt: 600, fill: C.s5, ls: 0 });
        ctx.fillStyle = C.s1; ctx.fillRect(206, y, 762, 2);
      });
      // the busywork folds away, one job per phrase
      BLK.forEach((b, i) => {
        const f = E.io4(prog(t, s.fold[i], s.fold[i] + .5));
        const y = lerp(b.y, 676 + i * 66, f), h = lerp(b.h, 56, f);
        fillRR(ctx, 222, y, 738, h, lerp(20, 28, f), mix(C.s1, C.ls, f));
        ctx.save(); ctx.beginPath(); ctx.rect(222, y, 738, h); ctx.clip();
        const oa = 1 - clamp(f * 2.5), na = clamp((f - .45) / .4);
        if (oa > 0) { ctx.save(); ctx.globalAlpha *= oa; text(ctx, b.t, 252, b.y + 52, 30); ctx.restore(); }
        if (na > 0) {
          ctx.save(); ctx.globalAlpha *= na; const cy = y + 28;
          if (b.av) avatar(ctx, 258, cy, 20); else ctx.drawImage(A.logo, 238, cy - 20, 40, 40);
          text(ctx, b.pill, 294, cy + 9, 24, { wt: 700, ls: 0 });
          ctx.restore();
        }
        ctx.restore();
      });
      // and the time it frees goes to the business
      const g = E.io4(prog(t, s.grow[0], s.grow[1]));
      if (g > 0) {
        const y = 876, h = 340 * g;
        fillRR(ctx, 222, y, 738, Math.max(h, 1), 28, C.l);
        ctx.save(); ctx.beginPath(); ctx.rect(222, y, 738, h); ctx.clip();
        const ta = ep(t, s.grow[0] + .25, s.grow[0] + .7);
        ctx.globalAlpha *= ta;
        text(ctx, 'New collection', 254, y + 62 + (1 - ta) * 16, 36);
        text(ctx, 'Launch day', 254, y + 98 + (1 - ta) * 16, 24, { wt: 600, fill: C.m2, ls: 0 });
        ctx.globalAlpha /= Math.max(ta, 1e-3);
        NEW.forEach((k2, i) => {
          const p = pop(t, s.items[i], 16, .6); if (p <= 0) return;
          const x = 254 + i * 232, ty = y + 132;
          ctx.save(); ctx.globalAlpha *= clamp(p * 2); ctx.translate(x + 105, ty + 90); ctx.scale(lerp(.7, 1, p), lerp(.7, 1, p)); ctx.translate(-(x + 105), -(ty + 90));
          fillRR(ctx, x, ty, 210, 180, 22, '#fff'); bag(ctx, k2, x + 105, ty + 164, 140, .6);
          ctx.restore();
        });
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.drawImage(A.logo, ...icon);
    ctx.restore();
  }

  // ---------------------------------------------------------------- S11: lockup
  function drawEnd(ctx, t) {
    const s = T.s11; if (t < s.logo) return;
    const push = 1 + .025 * ep(t, s.logo, s.end, E.sine);
    ctx.save(); ctx.translate(540, 860); ctx.scale(push, push); ctx.translate(-540, -860);
    const lk = 1 + .045 * Math.sin(clamp((t - s.logo) / .32) * Math.PI);
    ctx.save(); ctx.translate(316, 720); ctx.scale(lk, lk); ctx.drawImage(A.logo, -80, -80, 160, 160); ctx.restore();
    const wsz = 140, wx = 424, wy = 768;
    const wi = ep(t, s.logo + .05, s.logo + .55, E.xout);
    ctx.save(); ctx.beginPath(); ctx.rect(wx - 10, wy - wsz, 2000, wsz * 1.4); ctx.clip();
    ctx.globalAlpha = clamp(wi * 1.5); text(ctx, 'selmo', wx - 40 * (1 - wi), wy, wsz);
    ctx.restore();
    const line = (str, t0, y, hl) => {
      const e = ep(t, t0, t0 + .5); if (e <= 0) return;
      ctx.save(); ctx.globalAlpha = clamp(e * 1.5);
      rich(ctx, str, 540, y + (1 - e) * 26, 60, { an: 'center', hl: hl === undefined ? 1 : hl, hb: C.l, hf: C.m });
      ctx.restore();
    };
    line('Sell Better.', s.tagA, 930);
    line('Full Business *Automation.*', s.tagB, 1008, ep(t, s.hl, s.hl + .45, E.io3));
    const ua = ep(t, s.url, s.url + .6);
    if (ua > 0) { ctx.save(); ctx.globalAlpha = ua; text(ctx, 'useselmo.com', 540, 1112 + (1 - ua) * 14, 32, { an: 'center', wt: 700, fill: C.s6, ls: 0 }); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- subtitles: the script, word by word as it is spoken
  const subInk = t => clamp((darkness(t) - .44) / .12);
  function subCard(ctx, t, c, size, lh, y0, out, fill, a) {
    setFont(ctx, size, 800); const sp = ctx.measureText(' ').width;
    c.lines.forEach((ln, li) => {
      const y = y0 + li * lh - out * 18;
      let x = 72; const pos = ln.map(w => { const p = [x, tw(ctx, w.w, size)]; x += p[1] + sp; return p; });
      const bars = [];
      for (let i = 0; i < ln.length;) {
        if (!ln[i].hl) { i++; continue; }
        let j = i; while (j + 1 < ln.length && ln[j + 1].hl) j++;
        const x0 = pos[i][0] - size * .1, x1 = pos[j][0] + pos[j][1] + size * .1;
        const hl = ep(t, ln[i].s + .08, ln[j].e + .05, E.io3);
        if (hl > 0) { ctx.save(); ctx.globalAlpha = a * (1 - out); fillRR(ctx, x0, y - size * .84, (x1 - x0) * hl, size * 1.06, size * .1, C.ls); ctx.restore(); bars.push([x0, y - size * .84, (x1 - x0) * hl, size * 1.06]); }
        i = j + 1;
      }
      // words: in the ink colour, and navy exactly where the highlighter has reached (clipped, so no word is half-lost)
      const words = (col, clip) => ln.forEach((w, wi) => {
        const e = ep(t, w.s - .1, w.s + .3, E.out3); if (e <= 0) return;
        ctx.save(); ctx.globalAlpha = a * (1 - out) * clamp(e * 1.6);
        if (clip) { ctx.beginPath(); bars.forEach(b => ctx.rect(...b)); ctx.clip(); }
        text(ctx, w.w, pos[wi][0], y + (1 - e) * 20, size, { fill: col });
        ctx.restore();
      });
      if (bars.length && fill !== C.m) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); bars.forEach(b => ctx.rect(b[0] + b[2], b[1], -b[2], b[3])); ctx.clip('evenodd'); words(fill); ctx.restore();
        words(C.m, 1);
      } else words(fill);
    });
  }
  function drawSubs(ctx, t) {
    for (const c of T.subs) {
      if (c.lockup || t < c.t0 || t > c.t1 + .2) continue;
      const base = c.big ? 76 : 56; let size = base;
      const mw = Math.max(...c.lines.map(ln => tw(ctx, ln.map(w => w.w).join(' '), size)));
      if (mw > 936) size *= 936 / mw;
      const lh = (c.big ? 84 : 68) * size / base, y0 = c.big ? 360 : 372;
      const out = ep(t, c.t1, c.t1 + .18, E.in3);
      const k = c.ink !== undefined ? c.ink : subInk(t);
      if (k < 1) subCard(ctx, t, c, size, lh, y0, out, C.m, 1 - k);
      if (k > 0) subCard(ctx, t, c, size, lh, y0, out, '#ffffff', k);
    }
  }

  // ---------------------------------------------------------------- frame
  function draw(ctx, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; shadow(ctx, 0);
    const dark = darkness(t);
    ground(ctx, dark, groundCam(t));
    drawPhone(ctx, t);
    drawSeller(ctx, t);
    drawChat(ctx, t, dark);
    drawFlyTile(ctx, t);
    drawReveal(ctx, t);
    drawBanner(ctx, t);
    drawSystem(ctx, t);
    drawDay(ctx, t);
    drawEnd(ctx, t);
    drawSubs(ctx, t);
  }
  // frames that get true motion blur (several sub-frame renders averaged)
  const BLUR = [T.s3.whipIn, ...T.s3.whips, T.s4.whipBack, T.s7.whip, T.s5.push, [T.s1.flyA + .05, T.s1.flyA + .5], [T.s3.pull[0], T.s3.pull[0] + .7]]
    .map(w => [w[0] - .01, w[1] + .02]);
  const needsBlur = t => BLUR.some(w => t >= w[0] && t <= w[1]);
  return { init(a, am, pm) { A = a; AM = am; PM = pm; }, draw, needsBlur };
})();
