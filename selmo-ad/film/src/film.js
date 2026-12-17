/* Selmo · "Meet Amaka". Every frame is drawn from t alone (see timeline.js for every time used here). */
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

  function ground(ctx, d) {
    ctx.fillStyle = mix(C.st, C.m, d); ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    for (let x = 72; x < W; x += 72) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 54; y < H; y += 72) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    const r = Math.round(lerp(11, 255, d)), g = Math.round(lerp(20, 255, d)), b = Math.round(lerp(55, 255, d));
    ctx.strokeStyle = `rgba(${r},${g},${b},${lerp(.05, .045, d).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
  }

  // props from the 3D renders
  function toteImg(ctx, img, cx, by, h, sh = 1) {
    const m = PM['tote-black'], k = h / m.h;
    if (sh) {
      ctx.save(); ctx.filter = `blur(${Math.max(1, h * .03).toFixed(1)}px)`;
      ctx.beginPath(); ctx.ellipse(cx + h * .03, by - h * .005, (m.baseR[0] - m.baseL[0]) * k * .5, h * .045, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(11,20,55,${.22 * sh})`; ctx.fill(); ctx.restore();
    }
    ctx.drawImage(img, cx - m.baseC[0] * k, by - m.baseC[1] * k, m.w * k, m.h * k);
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

  // ---------------------------------------------------------------- chat model
  const MSGS = (() => {
    const L = [
      { id: 'm1', who: 'c', k: 'link', t: 2.95, anim: 'fade', tm: '2:14 PM', lines: ['Hello, is this bag still', 'available?'] },
      { id: 'm2', who: 'c', t: T.s4.m2, th: T.s4.whipBack[1], anim: 'none', tm: '2:20 PM', lines: ['Hello??'] },
    ];
    T.s6.msgs.forEach(m => {
      const o = Object.assign({}, m);
      if (m.id === 'TY0') o.t = T.s4.dots;     // the dots that saved the sale keep going into S6
      L.push(o);
    });
    L.forEach(m => { if (m.th === undefined) m.th = m.t; });
    return L;
  })();
  function msgSize(ctx, m) {
    if (sizes.has(m.id)) return sizes.get(m.id);
    let s;
    if (m.k === 'link') s = { w: 560, h: 280 + bht(m.lines.length) };
    else if (m.k === 'typ') s = { w: 150, h: 86 };
    else if (m.k === 'acct') s = { w: 600, h: 236 };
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
      out.unshift({ m, x: m.who === 'c' ? 960 - s.w : 120, y: y - tm - s.h, w: s.w, h: s.h });
      y -= (s.h + tm + 18) * eh;
    }
    return out;
  }
  function drawLinkContent(ctx, x, y, h, t, tile = 1) {
    fillRR(ctx, x + 12, y + 12, 536, 256, 22, C.m2);
    if (tile) { fillRR(ctx, x + 24, y + 24, 232, 232, 16, C.st); toteImg(ctx, A.toteB, x + 140, y + 226, 190, .8); }
    text(ctx, 'Èkó Tote', x + 280, y + 96, 32, { fill: '#fff', ls: 0 });
    text(ctx, '₦35,000', x + 280, y + 142, 32, { fill: C.l, ls: 0 });
    text(ctx, 'nkemstudio.com.ng', x + 280, y + 188, 22, { wt: 500, fill: C.s7, ls: 0 });
    text(ctx, 'Hello, is this bag still', x + 28, y + 334, 38, { wt: 500, fill: '#fff', ls: 0 });
    text(ctx, 'available?', x + 28, y + 384, 38, { wt: 500, fill: '#fff', ls: 0 });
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
    } else if (m.k === 'acct') {
      fillRR(ctx, x, y, 600, 236, 32, C.s1); fillRR(ctx, x + 12, y + 12, 576, 212, 22, '#fff');
      text(ctx, 'Account name', x + 40, y + 62, 22, { wt: 600, fill: C.s5, ls: 0 });
      text(ctx, 'Nkem Studio', x + 40, y + 100, 32, { ls: 0 });
      text(ctx, 'Bank · account number', x + 40, y + 148, 22, { wt: 600, fill: C.s5, ls: 0 });
      text(ctx, '90•• ••• 482', x + 40, y + 194, 38, { ls: 1 });
      fillRR(ctx, x + 446, y + 152, 112, 52, 26, C.ls);
      text(ctx, 'Copy', x + 502, y + 186, 22, { an: 'center', ls: 0 });
    } else {
      fillRR(ctx, x, y, w, h, 32, c ? C.m : C.s1);
      m.lines.forEach((ln, i) => text(ctx, ln, x + 28, y + 54 + i * 50, 38, { wt: 500, fill: c ? '#fff' : C.m, ls: 0 }));
    }
    if (m.tm) { ctx.globalAlpha = a; text(ctx, m.tm, c ? 960 : 120, y + h + 30, 22, { an: c ? 'right' : 'left', wt: 500, fill: C.s5, ls: 0 }); }
    ctx.restore();
  }
  function chatState(t) {
    const ty = layout0TY(t);
    if (t < T.s1.flyA + .2) return null;
    if (t < T.s3.whipIn[1]) { const a = ep(t, 2.5, 2.95, E.out3); return { x: -1080 * wh(t, T.s3.whipIn), a, s: lerp(.965, 1, a) * (1 + .018 * ep(t, 2.95, 5.1, E.sine)), ox: 540, oy: 870 }; }
    if (t < T.s4.whipBack[0]) return null;
    if (t < T.s5.push[1]) { const u = ep(t, T.s5.push[0], T.s5.push[1], E.in3); return { x: -1080 * (1 - wh(t, T.s4.whipBack)), a: 1 - u, s: 1 + 2.2 * u, ox: ty[0], oy: ty[1] }; }
    if (t < T.s6.cardIn) return null;
    if (t < T.s7.whip[1]) { const a = ep(t, T.s6.cardIn, T.s6.cardIn + .5, E.out3); return { x: -1080 * wh(t, T.s7.whip), a, s: lerp(.965, 1, a), ox: 540, oy: 870 }; }
    return null;
  }
  // centre of the typing dots in S4 (for the push)
  function layout0TY(t) { return [195, 1112 - 43]; }

  function drawChat(ctx, t, dark) {
    const st = chatState(t); if (!st) return;
    const Ls = layout(ctx, t);
    ctx.save();
    ctx.globalAlpha = st.a;
    ctx.translate(st.x, 0); ctx.translate(st.ox, st.oy); ctx.scale(st.s, st.s); ctx.translate(-st.ox, -st.oy);
    // card
    shadow(ctx, 1 - dark); fillRR(ctx, 72, 500, 936, 740, 44, '#fff'); shadow(ctx, 0);
    circle(ctx, 140, 550, 30, C.l); text(ctx, 'N', 140, 561, 30, { an: 'center', ls: 0 });
    text(ctx, 'Nkem Studio', 188, 542, 30, { ls: 0 }); text(ctx, 'WhatsApp · online', 188, 578, 22, { wt: 500, fill: C.s5, ls: 0 });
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
    const g = ctx.createLinearGradient(0, 602, 0, 662); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(72, 602, 936, 60);
    ctx.restore();
    // composer
    fillRR(ctx, 96, 1148, 888, 64, 32, C.s1);
    const s = T.s4; let n = 0;
    if (t >= s.typeA && t < s.backB) {
      const full = s.text.length;
      if (t < s.backA) { const u = prog(t, s.typeA, s.typeB); n = Math.floor(full * (u + .06 * Math.sin(u * 19)) ); }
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

  // ---------------------------------------------------------------- S1 phone
  const phoneScale = t => (1 + .03 * ep(t, 0, 2.4, E.sine)) * (1 + 1.6 * ep(t, T.s1.flyA, T.s1.flyA + .5, E.in3));
  function drawPhone(ctx, t) {
    if (t > T.s1.flyA + .6) return;
    const s = phoneScale(t), a = 1 - ep(t, T.s1.flyA + .12, T.s1.flyA + .45, E.in2);
    const y = 500;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(540, 870); ctx.scale(s, s); ctx.translate(-540, -870);
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.beginPath(); ctx.ellipse(540, 1252, 200, 16, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(11,20,55,.16)'; ctx.fill(); ctx.restore();
    fillRR(ctx, 359, y, 362, 740, 56, C.m); fillRR(ctx, 369, y + 10, 342, 720, 47, '#fff'); fillRR(ctx, 485, y + 22, 110, 26, 13, C.m);
    fillRR(ctx, 383, y + 60, 314, 38, 19, C.s1); text(ctx, 'nkemstudio.com.ng', 540, y + 86, 18, { an: 'center', wt: 600, fill: C.s6, ls: 0 });
    text(ctx, 'Nkem Studio', 383, y + 138, 24, { ls: 0 });
    if (t < T.s1.flyA) { fillRR(ctx, 381, y + 156, 318, 292, 22, C.st); toteImg(ctx, A.toteB, 540, y + 426, 236, .9); }
    else fillRR(ctx, 381, y + 156, 318, 292, 22, C.s1);
    // share button + tap
    const tp = T.s1.tap, d = t - tp;
    const press = d > 0 && d < .25 ? Math.sin(d / .25 * Math.PI) : 0;
    ctx.save(); ctx.translate(670, y + 186); ctx.scale(1 - .12 * press, 1 - .12 * press);
    circle(ctx, 0, 0, 20, '#fff');
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -11); ctx.moveTo(-7, -4); ctx.lineTo(0, -11); ctx.lineTo(7, -4); ctx.moveTo(-9, 2); ctx.lineTo(-9, 10); ctx.lineTo(9, 10); ctx.lineTo(9, 2);
    ctx.strokeStyle = C.m; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    if (d > -.05 && d < .7) {
      const u = clamp(d / .6); ctx.beginPath(); ctx.arc(670, y + 186, lerp(22, 48, E.out3(u)), 0, Math.PI * 2);
      ctx.strokeStyle = C.l; ctx.globalAlpha = a * (1 - u); ctx.lineWidth = 6; ctx.stroke(); ctx.globalAlpha = a;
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
  function drawFlyTile(ctx, t) {
    const a = T.s1.flyA, b = T.s1.flyB; if (t < a || t >= b) return;
    const u = E.io3(prog(t, a, b)), s = phoneScale(a);
    const tr = (x, y) => [540 + (x - 540) * s, 870 + (y - 870) * s];
    const [sx, sy] = tr(381, 656), sw = 318 * s, shh = 292 * s;
    const x = lerp(sx, 424, u), y = lerp(sy, 684, u), w = lerp(sw, 232, u), h = lerp(shh, 232, u);
    ctx.save(); shadow(ctx, Math.sin(u * Math.PI) * .9, 1.2); fillRR(ctx, x, y, w, h, lerp(22 * s, 16, u), C.st); shadow(ctx, 0);
    ctx.beginPath(); ctx.roundRect(x, y, w, h, lerp(22 * s, 16, u)); ctx.clip();
    toteImg(ctx, A.toteB, x + w / 2, y + h * lerp(270 / 292, 202 / 232, u), lerp(236 * s, 190, u), .9);
    ctx.restore();
  }

  // ---------------------------------------------------------------- banner (S3/S4) and alert (S7/S8)
  const BN = [108, 500, 864, 140];
  function bannerTobi(ctx, x, y, t, a) {
    ctx.save(); ctx.globalAlpha *= a;
    circle(ctx, x + 72, y + 70, 38, C.m2); text(ctx, 'T', x + 72, y + 82, 32, { an: 'center', fill: '#fff', ls: 0 });
    const sw = ep(t, T.s3.badge[2][0], T.s3.badge[2][0] + .3, E.io3);
    const line = (tt, pv, al) => { ctx.save(); ctx.globalAlpha *= al; text(ctx, tt, x + 132, y + 56, 28, { ls: 0 }); text(ctx, pv, x + 132, y + 100, 28, { wt: 500, fill: C.s6, ls: 0 }); ctx.restore(); };
    if (sw < 1) line('Tobi · 2:14 PM', 'Hello, is this bag still available?', 1 - sw);
    if (sw > 0) line('Tobi · 2:20 PM', 'Hello??', sw);
    // badge
    const B = T.s3.badge; if (t >= B[0][0]) {
      const p = pop(t, B[0][0], 20, .5);
      let i = 0; for (let k = 0; k < B.length; k++) if (t >= B[k][0]) i = k;
      const roll = i > 0 ? ep(t, B[i][0], B[i][0] + .28, E.io3) : 1;
      ctx.save(); ctx.translate(x + 776, y + 54); ctx.scale(lerp(.6, 1, p), lerp(.6, 1, p)); ctx.globalAlpha *= clamp(p * 2);
      fillRR(ctx, -62, -24, 124, 48, 24, C.l);
      ctx.beginPath(); ctx.rect(-62, -24, 124, 48); ctx.clip();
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
  const lr = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  function drawBanner(ctx, t) {
    const s3 = T.s3, s4 = T.s4;
    if (t >= s3.whipIn[0] && t < s4.m2) {
      const mi = [s3.whipIn[0], s3.whipIn[0] + .38], mo = [s4.whipBack[0], s4.m2];
      let R = BN, rad = 40, fill = '#fff', sh = 1, inA = 1;
      if (t < mi[1]) {
        const u = E.io3(prog(t, mi[0], mi[1]));
        R = lr([400, 660, 560, 416], BN, u); rad = lerp(32, 40, u); fill = mix(C.m, '#fff', clamp(u * 1.4)); sh = u; inA = E.out2(prog(u, .55, 1));
        ctx.save(); shadow(ctx, sh); fillRR(ctx, ...R, rad, fill); shadow(ctx, 0);
        ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
        ctx.globalAlpha = 1 - clamp(u / .4); drawLinkContent(ctx, R[0], R[1], R[3], t); ctx.restore();
        bannerTobi(ctx, R[0], R[1], t, inA);
        return;
      }
      if (t >= mo[0]) {
        const tgt = msgRect(ctx, t, 'm2'); const st = chatState(t); const cx = st ? st.x : 0;
        const u = E.io3(prog(t, mo[0], mo[1]));
        const to = tgt ? [tgt[0] + cx, tgt[1], tgt[2], tgt[3]] : BN;
        R = lr(BN, to, u); rad = lerp(40, 32, u); fill = mix('#fff', C.m, clamp((u - .2) * 1.6));
        ctx.save(); shadow(ctx, 1 - u); fillRR(ctx, ...R, rad, fill); shadow(ctx, 0);
        ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
        bannerTobi(ctx, R[0], R[1], t, 1 - clamp(u / .4));
        ctx.globalAlpha = clamp((u - .55) / .45); text(ctx, 'Hello??', R[0] + 28, R[1] + 54, 38, { wt: 500, fill: '#fff', ls: 0 });
        ctx.restore();
        return;
      }
      shadow(ctx, 1); fillRR(ctx, ...BN, 40, '#fff'); shadow(ctx, 0); bannerTobi(ctx, BN[0], BN[1], t, 1);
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
      const R = lr(BN, [72, 610, 936, 520], u);
      ctx.save(); shadow(ctx, 1); fillRR(ctx, ...R, lerp(40, 44, u), '#fff'); shadow(ctx, 0);
      ctx.beginPath(); ctx.roundRect(...R, lerp(40, 44, u)); ctx.clip();
      bannerSelmo(ctx, R[0], R[1], 1 - clamp(u / .35));
      ctx.globalAlpha = clamp((u - .5) / .5); orderContent(ctx, t, 610, 1, 0);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- seller's world (S3, S7)
  function sellerX(t) {
    // returns camera-relative x of station 0, or null when not on screen
    const s3 = T.s3;
    if (t >= s3.whipIn[0] && t < s3.whipIn[1]) return 1080 * (1 - wh(t, s3.whipIn));
    if (t >= s3.whipIn[1] && t < T.s4.whipBack[1]) {
      let cam = 0;
      cam += 1080 * wh(t, s3.whips[0]); cam += 1080 * wh(t, s3.whips[1]);
      return -cam + (t >= T.s4.whipBack[0] ? 1080 * wh(t, T.s4.whipBack) : 0);
    }
    return null;
  }
  function drawSeller(ctx, t) {
    const k = .72, by = 1150;
    const x0 = sellerX(t);
    if (x0 !== null) {
      // station 0: packing
      const c0 = 540 + x0;
      if (c0 > -700 && c0 < 1800) {
        boxShadow(ctx, c0, by, k); boxImg(ctx, A.boxPlain, c0, by, k);
        const [a, b] = T.s3.tape; const u = prog(t, a, b);
        if (u > 0) tapeWipe(ctx, c0, by, k, E.io3(u));
      }
      // station 1: restocking
      const c1 = 540 + 1080 + x0;
      if (c1 > -700 && c1 < 1800) T.s3.totes.forEach((tl, i) => {
        const cx = c1 + (i - 1) * 300, d = t - tl;
        if (d < -.26) return;
        const fall = d < 0 ? E.in2(1 + d / .26) : 1;
        const y = d < 0 ? lerp(by - 300, by, fall) : by;
        const sq = d > 0 ? Math.exp(-d * 9) * Math.sin(d * 30) * .05 : 0;
        ctx.save(); ctx.globalAlpha = clamp((d + .26) / .1);
        ctx.translate(cx, y); ctx.scale(1 + sq, 1 - sq); ctx.translate(-cx, -y);
        toteImg(ctx, i === 1 ? A.toteT : A.toteB, cx, y, 340, d < 0 ? fall : 1);
        ctx.restore();
      });
      // station 2: sorting deliveries
      const c2 = 540 + 2160 + x0;
      if (c2 > -700 && c2 < 1800) {
        const d = t - T.s3.label, sq = d > 0 ? Math.exp(-d * 10) * Math.sin(d * 34) * .025 : 0;
        ctx.save(); ctx.translate(c2, by); ctx.scale(1 + sq, 1 - sq); ctx.translate(-c2, -by);
        boxShadow(ctx, c2, by, k); boxImg(ctx, A.boxTaped, c2, by, k);
        if (d > -.12) labelSlap(ctx, c2, by, k, d);
        ctx.restore();
      }
    }
    // S7: the taped box again, the alert lands over it
    const s7 = T.s7;
    if (t >= s7.whip[0] && t < T.s8.morph[1] + .1) {
      const cx = 540 + 1080 * (1 - wh(t, s7.whip));
      const out = ep(t, T.s8.morph[0], T.s8.morph[0] + .45, E.in3);
      ctx.save(); ctx.globalAlpha = 1 - out; const yy = by + 160 * out;
      boxShadow(ctx, cx, yy, k); boxImg(ctx, A.boxTaped, cx, yy, k); ctx.restore();
    }
  }
  function tapeWipe(ctx, cx, by, k, u) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k), P = p => [x0 + p[0] * k, y0 + p[1] * k];
    const [b, e, f] = m.tape.map(P); const ft = m.frontTop.map(P);
    ctx.save(); ctx.beginPath();
    // phase 1: along the top from the back edge to the front edge; phase 2: down the front
    const u1 = clamp(u / .62), u2 = clamp((u - .62) / .38);
    const nx = e[0] - b[0], ny = e[1] - b[1], L = Math.hypot(nx, ny), dx = nx / L, dy = ny / L, px = -dy, py = dx;
    const cut = [lerp(b[0], e[0], u1), lerp(b[1], e[1], u1)], big = 900;
    // region above the front-top edge, behind the cut line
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
    // keep phase-1 reveal off the front face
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
    ctx.save(); ctx.globalAlpha = clamp((d + .12) / .1);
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
    if (t < s5.disc + .25) for (let i = 0; i < 3; i++) {
      const sx = 160 + i * 35, sy = 1069, tx = 420 + i * 120, ty = 870;
      let x = lerp(sx, tx, u), y = lerp(sy, ty, u), r = lerp(10, 36, u);
      const pg = t - s5.pings[i]; const pb = pg > 0 ? Math.exp(-pg * 9) * Math.sin(Math.min(pg * 20, Math.PI)) : 0;
      r *= 1 + .28 * pb;
      if (i !== 1) { x = lerp(x, 540, merge); r *= 1 - merge * .7; }
      if (pg > 0 && pg < .5) { ctx.save(); ctx.globalAlpha = .45 * (1 - pg / .5); ctx.beginPath(); ctx.arc(x, y, lerp(36, 74, E.out3(pg / .5)), 0, Math.PI * 2); ctx.strokeStyle = C.l; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      if (!(i === 1 && t >= s5.disc)) { ctx.save(); ctx.globalAlpha = i === 1 || merge < 1 ? 1 : 0; circle(ctx, x, y, r, mix(C.s5, C.l, u)); ctx.restore(); }
    }
    if (t < s5.disc) return;
    // disc + Amaka
    const sh = E.io3(prog(t, s5.shrink[0], s5.shrink[1]));
    const grow = pop(t, s5.disc, 9, .72);
    let dc = [lerp(540, 580, grow), lerp(870, 880, grow)], dr = lerp(36, 360, grow);
    dc = [lerp(dc[0], 136, sh), lerp(dc[1], 372, sh)]; dr = Math.exp(lerp(Math.log(dr), Math.log(64), sh));
    // the iris: from past the farthest corner down to the disc, eased over the whole shrink
    const R = t < s5.shrink[0] ? 1e4 : Math.max(dr, lerp(1250, 64, E.sine(prog(t, s5.shrink[0], s5.shrink[1]))));
    if (t >= s5.shrink[0] && sh < 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(dc[0], dc[1], R, 0, Math.PI * 2); ctx.clip(); ground(ctx, 1); ctx.restore();
    }
    if (sh > .75) { ctx.save(); ctx.globalAlpha = (sh - .75) / .25; circle(ctx, dc[0], dc[1], dr * 68 / 64, '#fff'); ctx.restore(); }
    circle(ctx, dc[0], dc[1], dr, mix(C.l, C.ls, sh));
    if (t >= s5.rise[0]) {
      const r = ep(t, s5.rise[0], s5.rise[1], E.out3), id = amakaIdle(t, s5.rise[0]);
      const g = bump(t - s5.gesture);
      const settle = 2.6 * (1 - spring(t, s5.rise[0] + .2, 6));
      const fc0 = [AMK.x0 + 650 * AMK.size / 1024, AMK.y0 + 250 * AMK.size / 1024];
      const size = Math.exp(lerp(Math.log(AMK.size), Math.log(1024 * 128 / 360), sh));
      const fc = [lerp(fc0[0], 136, sh), lerp(fc0[1] + 620 * (1 - r), 372, sh)];
      const cl = sh > 0 ? [dc[0], dc[1], Math.min(R, dr * lerp(5, 1, E.io3(prog(t, s5.shrink[0], s5.shrink[0] + .62))))] : null;
      const y0 = fc[1] - 250 * size / 1024, bot = y0 + size, fk = clamp(sh / .12);
      AM.draw({ x0: fc[0] - 650 * size / 1024, y0, size, th: id.th + settle, ta: 4 * g, sw: id.sw + settle * 2, br: id.br, alpha: clamp((t - s5.rise[0]) / .2), clip: cl,
        fade: fk > 0 ? [bot - size * .26 * fk, bot - size * .01] : null });
      ctx.drawImage(AM.canvas, 0, 0);
    }
  }
  function revealCaption(ctx, t) {
    const s5 = T.s5; if (t < s5.words[0][0] || t > s5.shrink[0] + .4) return;
    const out = ep(t, s5.shrink[0] - .05, s5.shrink[0] + .3, E.in3);
    setFont(ctx, 76, 800);
    const sp = tw(ctx, ' ', 76, 800);
    const words = s5.words;
    const pos = [[72, 360], [72 + tw(ctx, 'Meet', 76) + sp, 360], [72, 444], [72 + tw(ctx, 'your', 76) + sp, 444]];
    words.forEach(([wt, w], i) => {
      const e = ep(t, wt, wt + .5); if (e <= 0) return;
      ctx.save(); ctx.globalAlpha = clamp(e * 1.5) * (1 - out);
      const hl = i === 3 ? ep(t, s5.hl, s5.hl + .34, E.io3) : 0;
      rich(ctx, i === 3 ? `*${w}*` : w, pos[i][0], pos[i][1] + (1 - e) * 36 - out * 20, 76, { fill: '#fff', hl, hb: C.ls, hf: C.m });
      ctx.restore();
    });
  }

  // ---------------------------------------------------------------- S6 caption: avatar, label, chips
  const AREPLY = T.s6.msgs.filter(m => m.who === 'a' && m.k !== 'typ').map(m => m.t);
  function drawLabels(ctx, t) {
    const s6 = T.s6; if (t < T.s5.shrink[1] - .2 || t > T.s7.whip[1]) return;
    const st = chatState(t); const x = st ? st.x : 0;
    ctx.save(); ctx.translate(x, 0);
    if (t >= T.s5.shrink[1]) {
      let pulse = 0, ring = null;
      for (const at of AREPLY) { const d = t - at; if (d >= 0 && d < 1) { pulse = Math.max(pulse, Math.exp(-d * 7) * Math.sin(Math.min(d * 14, Math.PI))); ring = d; } }
      ctx.save();
      if (ring !== null && ring < .7) { ctx.save(); ctx.globalAlpha *= .5 * (1 - ring / .7); ctx.beginPath(); ctx.arc(136, 372, lerp(70, 104, E.out3(ring / .7)), 0, Math.PI * 2); ctx.strokeStyle = C.l; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); }
      ctx.translate(136, 372); ctx.scale(1 + .07 * pulse, 1 + .07 * pulse); ctx.translate(-136, -372);
      circle(ctx, 136, 372, 68, '#fff');
      ctx.restore();
    }
    if (t >= T.s5.shrink[1]) {
      ctx.save();
      let pulse = 0; for (const at of AREPLY) { const d = t - at; if (d >= 0 && d < 1) pulse = Math.max(pulse, Math.exp(-d * 7) * Math.sin(Math.min(d * 14, Math.PI))); }
      ctx.translate(136, 372); ctx.scale(1 + .07 * pulse, 1 + .07 * pulse); ctx.translate(-136, -372);
      ctx.drawImage(A.avatar, 72, 308, 128, 128);
      ctx.restore();
    }
    for (const L of s6.labels) {
      if (t < L.t0 || t > L.t1 + .3) continue;
      const e = ep(t, L.t0, L.t0 + .5), out = ep(t, L.t1, L.t1 + .25, E.in3);
      ctx.save(); ctx.globalAlpha = clamp(e * 1.5) * (1 - out);
      text(ctx, L.text, 228, 360 + (1 - e) * 30 - out * 18, 68);
      let cx = 228;
      L.chips.forEach((c, i) => {
        const w = tw(ctx, c.t, 26, 700, 0) + 40, at = c.at || (L.t0 + .22 + i * .12), p = pop(t, at, 20, .6);
        if (p > 0) {
          ctx.save(); ctx.globalAlpha *= clamp(p * 2); ctx.translate(cx + w / 2, 420); ctx.scale(lerp(.7, 1, p), lerp(.7, 1, p)); ctx.translate(-(cx + w / 2), -420);
          rr(ctx, cx, 392, w, 56, 28); ctx.fillStyle = c.lime ? C.l : c.muted ? C.s1 : '#fff'; ctx.fill();
          if (!c.lime && !c.muted) { ctx.strokeStyle = C.s2; ctx.lineWidth = 2; ctx.stroke(); }
          text(ctx, c.t, cx + 20, 429, 26, { wt: 700, fill: c.muted ? C.s5 : C.m, ls: 0 });
          ctx.restore();
        }
        cx += w + 12;
      });
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- S8/S9 order card
  function statusPill(ctx, t, y0) {
    const flip = T.s9.stops[3] + .25, u = ep(t, flip, flip + .3, E.io3);
    const label = u < .5 ? 'Paid' : 'Packed', w = lerp(126, 160, u), sy = Math.abs(Math.cos(u * Math.PI));
    ctx.save(); ctx.translate(960 - w / 2, y0 + 65); ctx.scale(1, Math.max(.05, sy));
    fillRR(ctx, -w / 2, -25, w, 50, 25, u < .5 ? C.ls : C.l); text(ctx, label, 0, 9, 24, { an: 'center', ls: 0 });
    ctx.restore();
  }
  function orderContent(ctx, t, y0, items, mods) {
    text(ctx, 'Order #2048', 120, y0 + 76, 38, { ls: 0 }); statusPill(ctx, t, y0);
    text(ctx, 'Tobi A. · 12 Admiralty Way, Lekki Phase 1', 120, y0 + 118, 24, { wt: 500, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(120, y0 + 149, 840, 2);
    if (items > 0) {
      ctx.save(); ctx.globalAlpha *= items;
      fillRR(ctx, 120, y0 + 182, 120, 120, 22, C.st); toteImg(ctx, A.toteB, 180, y0 + 286, 98, .7);
      text(ctx, 'Èkó Tote · Black', 270, y0 + 232, 34, { ls: 0 }); text(ctx, '1 × ₦32,000', 270, y0 + 274, 24, { wt: 500, fill: C.s5, ls: 0 });
      text(ctx, '₦32,000', 960, y0 + 232, 34, { an: 'right', ls: 0 });
      text(ctx, 'Delivery · Lekki', 120, y0 + 374, 30, { wt: 600, ls: 0 }); text(ctx, '₦2,500', 960, y0 + 374, 30, { an: 'right', wt: 600, ls: 0 });
      ctx.fillStyle = C.s2; ctx.fillRect(120, y0 + 407, 840, 2);
      text(ctx, 'Total', 120, y0 + 470, 34, { ls: 0 }); text(ctx, '₦34,500', 960, y0 + 472, 44, { an: 'right', ls: 0 });
      ctx.restore();
    }
  }
  const naira = v => '₦' + Math.round(v).toLocaleString('en-US');
  function module(ctx, t, i) {
    const s = T.s9.stops[i], d = t - s;
    if (i === 0) {
      fillRR(ctx, 120, 826, 840, 72, 36, C.s1);
      ctx.save(); ctx.translate(160, 862); ctx.strokeStyle = C.s6; ctx.lineWidth = 3;
      fillRR(ctx, -9, -4, 18, 15, 3, C.s6); ctx.beginPath(); ctx.arc(0, -5, 6.5, Math.PI, 0); ctx.stroke(); ctx.restore();
      text(ctx, 'nkemstudio.com.ng', 186, 872, 28, { wt: 600, fill: C.s6, ls: 0 });
      fillRR(ctx, 120, 940, 200, 200, 26, C.st); toteImg(ctx, A.toteB, 220, 1112, 160, .8);
      text(ctx, 'Èkó Tote', 352, 1012, 44, { ls: 0 });
      text(ctx, '₦35,000 · on your store', 352, 1060, 28, { wt: 500, fill: C.s5, ls: 0 });
    } else if (i === 1) {
      const v = 34500 * E.out3(prog(t, s + .1, s + .8));
      fillRR(ctx, 150, 860, 780, 150, 75, C.l); rr(ctx, 150, 860, 780, 150, 75); ctx.strokeStyle = C.m; ctx.lineWidth = 6; ctx.stroke();
      fillRR(ctx, 200, 905, 72, 58, 14, C.m); circle(ctx, 254, 934, 8, C.l);
      text(ctx, 'In your wallet', 300, 918, 28, { wt: 600, ls: 0 }); text(ctx, naira(v), 300, 982, 60);
      text(ctx, 'Bank transfer · Order #2048', 540, 1100, 26, { an: 'center', wt: 500, fill: C.s5, ls: 0 });
    } else if (i === 2) {
      fillRR(ctx, 120, 840, 200, 200, 26, C.st); toteImg(ctx, A.toteB, 220, 1012, 160, .8);
      text(ctx, 'Èkó Tote · Black', 352, 912, 40, { ls: 0 }); text(ctx, 'Inventory', 352, 958, 28, { wt: 500, fill: C.s5, ls: 0 });
      const u = ep(t, s + .25, s + .65, E.io3);
      ctx.save(); ctx.beginPath(); ctx.rect(760, 894, 200, 116); ctx.clip();
      const a0 = ctx.globalAlpha;   // fade each digit as it nears the mask edge, so no hard slivers
      ctx.globalAlpha = a0 * (1 - clamp(u * 1.7)); text(ctx, '6', 960, 1000 - 118 * u, 130, { an: 'right' });
      ctx.globalAlpha = a0 * clamp((u - .3) * 1.7); text(ctx, '5', 960, 1000 + 118 * (1 - u), 130, { an: 'right' });
      ctx.globalAlpha = a0;
      ctx.restore();
      text(ctx, 'in stock', 960, 1040, 26, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
      let cx = 120;
      [{ t: 'Tan · 3' }, { t: 'Brown · sold out', muted: 1 }].forEach(c => {
        const w = tw(ctx, c.t, 26, 700, 0) + 40; rr(ctx, cx, 1100, w, 56, 28); ctx.fillStyle = c.muted ? C.s1 : '#fff'; ctx.fill();
        if (!c.muted) { ctx.strokeStyle = C.s2; ctx.lineWidth = 2; ctx.stroke(); }
        text(ctx, c.t, cx + 20, 1137, 26, { wt: 700, fill: c.muted ? C.s5 : C.m, ls: 0 }); cx += w + 12;
      });
    } else if (i === 3) {
      const u = ep(t, s + .25, s + .55, E.io3);
      const row = (y, label, on, k) => {
        circle(ctx, 150, y, 28, on ? C.l : '#fff');
        if (!on) { ctx.beginPath(); ctx.arc(150, y, 26, 0, Math.PI * 2); ctx.strokeStyle = C.s2; ctx.lineWidth = 4; ctx.stroke(); }
        if (k > 0) { ctx.save(); ctx.beginPath(); ctx.moveTo(137, y + 1); ctx.lineTo(146, y + 10); ctx.lineTo(164, y - 9); ctx.strokeStyle = C.m; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([60]); ctx.lineDashOffset = 60 * (1 - k); ctx.stroke(); ctx.restore(); }
        text(ctx, label, 206, y + 14, 40, { fill: on ? C.m : C.s5 });
      };
      ctx.fillStyle = C.s2; ctx.fillRect(148, 908, 4, 114); ctx.fillStyle = C.l; ctx.fillRect(148, 908, 4, 114 * u);
      row(880, 'Paid', 1, 1); row(1050, 'Packed', u > .5, clamp((u - .5) * 2));
      text(ctx, 'Order #2048 · ready to go', 120, 1160, 26, { wt: 500, fill: C.s5, ls: 0 });
    } else if (i === 4) {
      const pr = d > .12 && d < .37 ? Math.sin((d - .12) / .25 * Math.PI) : 0;
      ctx.save(); ctx.translate(540, 882); ctx.scale(1 - .04 * pr, 1 - .04 * pr);
      fillRR(ctx, -420, -52, 840, 104, 52, mix(C.m, C.m2, pr)); text(ctx, 'Send out', 0, 13, 36, { an: 'center', fill: '#fff', ls: 0 });
      ctx.restore();
      const r = ep(t, s + .3, s + .85, E.io3);
      circle(ctx, 160, 1030, 14, C.m);
      ctx.save(); ctx.beginPath(); ctx.rect(170, 1000, 724 * r, 60); ctx.clip();
      ctx.beginPath(); ctx.moveTo(180, 1030); ctx.lineTo(894, 1030); ctx.strokeStyle = C.m; ctx.lineWidth = 5; ctx.setLineDash([2, 16]); ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
      if (r > 0) circle(ctx, lerp(180, 894, r), 1030, 10, C.m);
      const e = pop(t, s + .85, 18, .6);
      ctx.save(); ctx.translate(912, 1030); ctx.scale(lerp(.4, 1, e), lerp(.4, 1, e)); ctx.globalAlpha *= clamp(e * 2);
      circle(ctx, 0, 0, 18, C.l); ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
      text(ctx, 'Your store', 120, 1088, 24, { wt: 700, ls: 0 }); text(ctx, 'Lekki', 940, 1088, 24, { an: 'right', wt: 700, ls: 0 });
      text(ctx, 'Pickup booked · a partner collects from your door', 540, 1174, 26, { an: 'center', wt: 500, fill: C.s5, ls: 0 });
    }
  }
  function drawOrder(ctx, t) {
    const s9 = T.s9; if (t < T.s8.morph[1] || t > s9.collapse[0] + .6) return;
    const mv = ep(t, s9.railIn, s9.railIn + .5, E.io3), out = ep(t, s9.collapse[0], s9.collapse[0] + .5, E.in3);
    const y0 = lerp(610, 640, mv), h = lerp(520, 600, mv);
    ctx.save(); ctx.globalAlpha = 1 - clamp((out - .5) / .5);
    if (out > 0) { const k = lerp(1, .05, out); ctx.translate(960, 540); ctx.scale(k, k); ctx.translate(-960, -540); }   // absorbed into the Delivery node
    shadow(ctx, 1); fillRR(ctx, 72, y0, 936, h, 44, '#fff'); shadow(ctx, 0);
    orderContent(ctx, t, y0, 1 - ep(t, s9.railIn, s9.railIn + .25), 0);
    const st = s9.stops;
    for (let i = 0; i < 5; i++) {
      const a = st[i] - .12, b = i < 4 ? st[i + 1] - .12 : 99;
      if (t < a || t > b + .2) continue;
      const e = ep(t, a, a + .4), o = ep(t, b, b + .2, E.in2);
      ctx.save(); ctx.globalAlpha *= clamp(e * 1.6) * (1 - o); ctx.translate(0, (y0 - 640) + (1 - e) * 30 - o * 20);
      module(ctx, t, i); ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- S9 rail -> logo
  const RX = [120, 330, 540, 750, 960], RN = ['Store', 'Payments', 'Inventory', 'Orders', 'Delivery'];
  function drawRail(ctx, t) {
    const s9 = T.s9; if (t < s9.railIn || t > T.s10.logo + .05) return;
    const st = s9.stops; let n = -1; for (let i = 0; i < 5; i++) if (t >= st[i]) n = i;
    const c0 = s9.collapse[0], col = ep(t, c0, c0 + .45, E.io3);
    const fly = E.io3(prog(t, c0 + .6, s9.collapse[1]));
    const xs = RX.map(x => lerp(x, 960, col));
    if (t < c0 + .45) {
      const draw = ep(t, s9.railIn, s9.railIn + .5, E.io3);
      ctx.save(); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(xs[0], 540); ctx.lineTo(lerp(xs[0], xs[4], draw), 540); ctx.strokeStyle = C.s2; ctx.lineWidth = 8; ctx.stroke();
      if (n >= 0) {
        const px = n === 0 ? xs[0] : lerp(xs[n - 1], xs[n], ep(t, st[n] - .02, st[n] + .3, E.io3));
        ctx.beginPath(); ctx.moveTo(xs[0], 540); ctx.lineTo(px, 540); ctx.strokeStyle = C.l; ctx.lineWidth = 8; ctx.stroke();
      }
      xs.forEach((x, i) => {
        const ap = ep(t, s9.railIn + .1 + i * .06, s9.railIn + .4 + i * .06); if (ap <= 0) return;
        const on = i <= n, act = i === n, p = on ? pop(t, st[i], 18, .55) : 0;
        ctx.save(); ctx.globalAlpha = ap;
        if (on) { const r = act ? lerp(17, 24, p) : 17; circle(ctx, x, 540, r, C.l); if (act) { ctx.beginPath(); ctx.arc(x, 540, r, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 6 * p; ctx.stroke(); } }
        else { circle(ctx, x, 540, 17, '#fff'); ctx.beginPath(); ctx.arc(x, 540, 17, 0, Math.PI * 2); ctx.strokeStyle = C.s2; ctx.lineWidth = 6; ctx.stroke(); }
        ctx.globalAlpha = ap * (1 - clamp(col * 3.5));
        text(ctx, RN[i], i === 0 ? 96 : i === 4 ? 984 : x, 598, 26, { an: i === 0 ? 'left' : i === 4 ? 'right' : 'center', fill: act ? C.m : C.s5, wt: 700, ls: 0 });
        ctx.restore();
      });
      ctx.restore();
    } else {
      // the last node travels and becomes the logo tile
      const g = pop(t, c0 + .45, 14, .5);   // swallows the order card, then sets off
      const cx = lerp(960, 316, fly), cy = lerp(540, 780, fly) - Math.sin(fly * Math.PI) * 60, sz = lerp(48 + 72 * g, 160, fly), r = lerp(sz / 2, 160 * .19, E.io3(clamp(fly * 1.4)));
      const li = clamp((fly - .6) / .4);
      ctx.save(); ctx.globalAlpha = 1 - li * li; fillRR(ctx, cx - sz / 2, cy - sz / 2, sz, sz, r, C.l);
      const ring = 1 - clamp(fly * 3);
      if (ring > 0) { ctx.beginPath(); ctx.arc(cx, cy, sz / 2, 0, Math.PI * 2); ctx.strokeStyle = C.m; ctx.lineWidth = 6 * ring; ctx.stroke(); }
      ctx.restore();
      if (li > 0) { ctx.save(); ctx.globalAlpha = li; ctx.drawImage(A.logo, cx - sz / 2, cy - sz / 2, sz, sz); ctx.restore(); }
    }
  }

  // ---------------------------------------------------------------- S10
  function drawEnd(ctx, t) {
    const s = T.s10; if (t < s.logo) return;
    const mv = E.io4(prog(t, s.move[0], s.move[1]));
    // Amaka behind the lockup
    if (t >= s.amaka[0]) {
      const r = ep(t, s.amaka[0], s.amaka[1], E.out3), id = amakaIdle(t, s.amaka[0]);
      const g = bump(t - s.cta - .05, 7, .5, 1.6);
      AM.draw({ x0: -9, y0: 431 + 560 * (1 - r), size: 1300, th: id.th + 2.2 * (1 - spring(t, s.amaka[0] + .2, 6)), ta: 4 * g, sw: id.sw, br: id.br, alpha: clamp((t - s.amaka[0]) / .2), fade: [1421, 1728] });
      ctx.drawImage(AM.canvas, 0, 0);
    }
    // tile + wordmark
    const tx = lerp(236, 72, mv), ty = lerp(700, 294, mv), ts = lerp(160, 104, mv);
    ctx.drawImage(A.logo, tx, ty, ts, ts);
    const wsz = lerp(140, 92, mv), wx = lerp(424, 196, mv), wy = lerp(828, 380, mv);
    const wi = ep(t, s.logo + .05, s.logo + .55, E.xout);
    ctx.save(); ctx.beginPath(); ctx.rect(wx - 10, wy - wsz, 2000, wsz * 1.4); ctx.clip();
    ctx.globalAlpha = clamp(wi * 1.5); text(ctx, 'selmo', wx - 40 * (1 - wi), wy, wsz);
    ctx.restore();
    // tagline A (centred), then tagline B (left, three lines)
    const oa = ep(t, s.move[0], s.move[0] + .25, E.in2);
    if (oa < 1) caption(ctx, t, ['Sell Better.', 'Full Business *Automation.*'], s.tagIn, 99, { x: 540, y: 990, size: 56, lh: 70, an: 'center', alpha: 1 - oa });
    if (t >= s.move[0] + .2) caption(ctx, t, ['Sell Better.', 'Full Business', '*Automation.*'], s.move[0] + .28, 99, { x: 72, y: 500, size: 64, lh: 72 });
    // CTA
    if (t >= s.cta) {
      const p = pop(t, s.cta, 16, .6);
      ctx.save(); ctx.globalAlpha = clamp(p * 2); ctx.translate(246, 1020); ctx.scale(lerp(.86, 1, p), lerp(.86, 1, p)); ctx.translate(-246, -1020);
      fillRR(ctx, 72, 960, 348, 120, 30, C.m);
      text(ctx, 'Start free at', 104, 1008, 24, { wt: 600, fill: '#C9D0E6', ls: 0 });
      text(ctx, 'useselmo.com', 104, 1058, 40, { fill: C.l, ls: 0 });
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- captions
  function drawCaptions(ctx, t, dark) {
    caption(ctx, t, ['They found it on', 'your *website*.'], T.s1.capIn, T.s1.capOut);
    caption(ctx, t, ['But before they pay,', 'they want to *ask*.'], T.s2.capIn, T.s2.capOut);
    const s3 = T.s3;
    caption(ctx, t, ["And you're busy."], s3.capIn, s3.capOut);
    s3.lines.forEach(([a, l], i) => {
      const b = i < s3.lines.length - 1 ? s3.lines[i + 1][0] - .2 : s3.capOut;
      caption(ctx, t, [`*${l}*`], a + .08, b, { y: 444 });
    });
    caption(ctx, t, ['Six minutes later,', "*they're leaving*."], T.s4.capIn, T.s4.capOut, { k: clamp((dark - .44) / .12) });
    revealCaption(ctx, t);
    caption(ctx, t, ['While you were busy,', 'Amaka *made the sale*.'], T.s7.capIn, T.s7.capOut);
    caption(ctx, t, ['And Amaka is just', 'the *beginning*.'], T.s8.capIn, T.s8.capOut);
    caption(ctx, t, ['One order.', '*One system.*'], T.s9.capIn, T.s9.capOut);
  }

  // ---------------------------------------------------------------- frame
  function draw(ctx, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; shadow(ctx, 0);
    const dark = darkness(t);
    ground(ctx, dark);
    drawPhone(ctx, t);
    drawSeller(ctx, t);
    drawChat(ctx, t, dark);
    drawFlyTile(ctx, t);
    drawReveal(ctx, t);
    drawLabels(ctx, t);
    drawBanner(ctx, t);
    drawOrder(ctx, t);
    drawRail(ctx, t);
    drawEnd(ctx, t);
    drawCaptions(ctx, t, dark);
  }
  // frames that get true motion blur (several sub-frame renders averaged)
  const BLUR = [T.s3.whipIn, ...T.s3.whips, T.s4.whipBack, T.s7.whip, T.s5.push, [T.s1.flyA + .05, T.s1.flyA + .5]].map(w => [w[0] - .01, w[1] + .02]);
  const needsBlur = t => BLUR.some(w => t >= w[0] && t <= w[1]);
  return { init(a, am, pm) { A = a; AM = am; PM = pm; }, draw, needsBlur };
})();
