/* Selmo · "Meet Amaka" (v4). Every frame is drawn from t alone; every time used here comes from timeline.js,
   which takes it from the words of the narration. 3D sets: src/three4.js (S3D). The bedroom: src/night.js.
   Selmo's screens: src/ui4.js. v3's scene code is kept in src/_v3 for reference. */
const FILM = (() => {
  const T = TL, W = 1080, H = 1920;
  let A = null, AM = null, PM = null;

  // ---------------------------------------------------------------- helpers
  const wh = (t, w) => ep(t, w[0], w[1], E.io4);
  const bump = (d, up = 8, hold = .35, down = 2.2) => d <= 0 ? 0 : (1 - Math.exp(-d * up)) * Math.exp(-Math.max(0, d - hold) * down);
  const lr = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  const inW = (t, a, b) => t >= a && t < b;
  const norm = s => s.toLowerCase().replace(/[^a-z']/g, '');
  const word = (w, k = 0) => { for (const x of VO.words) if (norm(x.w) === w && k-- === 0) return x; return null; };
  // keyframed camera: [[t, {..}], ...] -> eased values between keys
  function keys(t, K, f = E.io3) {
    if (t <= K[0][0]) return Object.assign({}, K[0][1]);
    for (let i = 0; i < K.length - 1; i++) {
      const [a, A0] = K[i], [b, B0] = K[i + 1];
      if (t < b) { const u = f(prog(t, a, b)), o = {}; for (const k in A0) o[k] = Array.isArray(A0[k]) ? lr(A0[k], B0[k], u) : lerp(A0[k], B0[k], u); return o; }
    }
    return Object.assign({}, K[K.length - 1][1]);
  }

  function ground(ctx, d, cam = { x: 0, s: 1 }) {
    ctx.fillStyle = mix(C.st, C.m, d); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(540, 960); ctx.scale(cam.s, cam.s); ctx.translate(-540, -960);
    const ox = ((cam.x % 72) + 72) % 72;
    ctx.beginPath();
    for (let x = -432 + ox; x < W + 432; x += 72) { ctx.moveTo(x, -500); ctx.lineTo(x, H + 500); }
    for (let y = 54 - 504; y < H + 504; y += 72) { ctx.moveTo(-500, y); ctx.lineTo(W + 500, y); }
    ctx.strokeStyle = 'rgba(11,20,55,.05)'; ctx.lineWidth = 2 / cam.s; ctx.stroke();
    ctx.restore();
  }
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
    ctx.closePath(); ctx.fillStyle = `rgba(11,20,55,${.2 * a})`; ctx.fill(); ctx.restore();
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
  function chip(ctx, x, y, str, o = {}) {           // a small label pill, x = left (or centre with o.an)
    const sz = o.size || 24; setFont(ctx, sz, 700, 0); const w = ctx.measureText(str).width + (o.dot ? 58 : 40), h = sz * 1.9;
    const x0 = o.an === 'center' ? x - w / 2 : x;
    fillRR(ctx, x0, y - h / 2, w, h, h / 2, o.bg || C.m);
    if (o.dot) circle(ctx, x0 + 26, y, 7, o.dotC || C.l);
    text(ctx, str, x0 + (o.dot ? 44 : 20), y + sz * .36, sz, { wt: 700, fill: o.fg || '#fff', ls: 0 });
    return w;
  }
  function flash(ctx, x, y, a, r = 900) {
    if (a <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(241,252,207,1)'); g.addColorStop(.3, 'rgba(198,242,78,.75)'); g.addColorStop(1, 'rgba(198,242,78,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // ---------------------------------------------------------------- Tobi's phone (3D), in his dark room
  const PHONE_SPLIT = { vh: 960, z: .2, ly: .074, rot: [-.24, .17, .035] };
  const PHONE_FULL = { vh: 1920, z: .448, ly: .02, rot: [-.09, .07, .012] };
  function tobiPhone(ctx, t, screen, o) {
    const r = o.rot, z = o.z, ly = o.ly, lx = o.lx || 0;
    S3D.shopperPhone(ctx, { screen, rot: [r[0] + .012 * Math.sin(t * 1.3), r[1] + .015 * Math.sin(t * .9 + 1), r[2]], pos: [0, 0, 0],
      cam: { pos: [lx, ly, z], look: [lx, ly, 0], fov: 30 }, view: o.view, alpha: o.alpha, ox: o.ox, bgA: o.bgA });
  }
  // the phone's local point (metres) for a point of its 360x800 screen
  const scrPt = (x, y) => [(x / 360 - .5) * .0695, (.5 - y / 800) * .1545];
  const S1M = ['Hi, is this bag still', 'available?'];
  const S1TXT = 'Hi, is this bag still available?';
  function s1Screen(t) {
    const s = T.s1, chatOpen = s.tapMsg + .05, typeA = chatOpen + .32, typeB = s.send - .1;
    const n = Math.round(S1TXT.length * clamp(prog(t, typeA, typeB) * 1.04));
    const sent = t >= s.send;
    return UI.shopperScreen({
      tm: '11:47', scroll: 230 * ep(t, s.scroll[0], s.scroll[1] + .3, E.io3),
      open: ep(t, s.open[0], s.open[1], E.io3), tileTap: t - s.tapTile,
      chat: ep(t, chatOpen, chatOpen + .32, E.io3), chatTap: t - s.tapMsg,
      msgs: [{ who: 'c', lines: S1M, tm: '11:47 PM', a: prog(t, s.send, s.send + .28) }],
      composer: sent ? '' : S1TXT.slice(0, n), cursor: !sent && t > typeA - .1 && ((t * 2.2) % 1 < .6 || t < typeB), sendTap: t - s.send,
    });
  }
  function drawS1(ctx, t) {
    const s = T.s1;
    // the split: customer above, you below; then the top half takes the screen
    const mg = ep(t, s.merge[0], s.merge[1], E.io4);
    const slam = E.out3(prog(t, 0, .32));
    const seam = lerp(960, 1920, mg);
    const P = {}; for (const k of ['vh', 'z', 'ly']) P[k] = lerp(PHONE_SPLIT[k], PHONE_FULL[k], mg); P.rot = lr(PHONE_SPLIT.rot, PHONE_FULL.rot, mg);
    // after the merge: a slow push; on send, the camera dives into the message
    const push = ep(t, s.merge[1], s.flyA, E.sine), dive = ep(t, s.send + .08, s.flyA + .12, E.in3);
    P.z *= (1 - .06 * push) * lerp(1, .22, dive);
    const tgt = scrPt(250, 690); P.lx = tgt[0] * dive; P.ly = lerp(P.ly, tgt[1], dive);
    ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H);
    tobiPhone(ctx, t, s1Screen(t), Object.assign(P, { view: [0, -(1 - slam) * 140, W, P.vh] }));
    if (seam < 1920) {
      const by = seam + (1 - slam) * 140;
      NIGHT.draw(ctx, { view: [0, by, W, 960], cam: { cx: 560, cy: 1120, s: 1.05 + .04 * prog(t, 0, 2) }, focus: .55, on: 0, buzz: -1, breathe: t });
      // the seam, the clock, and who is who
      ctx.fillStyle = C.l; ctx.fillRect(0, by - 3, W * E.out3(prog(t, .05, .4)), 6);
      const ca = pop(t, s.clock, 16, .6) * (1 - mg);
      if (ca > 0) { ctx.save(); ctx.globalAlpha = clamp(ca * 2); ctx.translate(540, by); ctx.scale(lerp(.7, 1, ca), lerp(.7, 1, ca)); chip(ctx, 0, 0, '11:47 PM', { an: 'center', bg: C.l, fg: C.m, size: 30 }); ctx.restore(); }
      const la = ep(t, .45, .8) * (1 - clamp(mg * 3));
      if (la > 0) {
        ctx.save(); ctx.globalAlpha = la;
        chip(ctx, 72, by - 58, 'Your customer · shopping', { dot: 1, size: 24 });
        chip(ctx, 72, by + 58, 'You · asleep', { dot: 1, dotC: C.s7, size: 24 });
        ctx.restore();
      }
    }
    flash(ctx, 540 + 300 * dive, 1300 - 200 * dive, ep(t, s.flyA - .05, s.flyA + .2, E.in2), 1100);
  }

  // ---------------------------------------------------------------- S2: across the city, into her room
  const CITY = [T.s1.flyA + .1, T.s2.window + .05];
  function drawCity(ctx, t) {
    const u = E.io3(prog(t, CITY[0], CITY[1]));
    S3D.city(ctx, { u: Math.max(.02, u), camU: Math.max(.02, u), arrive: ep(t, CITY[1] - .2, CITY[1] + .1, E.out2), roll: .05 * Math.sin(u * 3) });
    flash(ctx, 540, 960, 1 - ep(t, CITY[0], CITY[0] + .35, E.out2), 1100);
  }
  const BED0 = T.s2.window + .1;
  const bedCam = t => keys(t, [[BED0, { cx: 800, cy: 640, s: 2.1 }], [BED0 + .36, { cx: 300, cy: 1215, s: 1.62 }], [T.s2.focus[0], { cx: 315, cy: 1205, s: 1.66 }],
    [T.s2.focus[1], { cx: 470, cy: 1065, s: 1.42 }], [T.s3.whipIn[1], { cx: 490, cy: 1055, s: 1.48 }]]);
  const lockNight = (t, a) => UI.lockScreen({ time: '11:47', notes: [{ ini: 'T', app: 'New message', title: 'Tobi', body: 'Hi, is this bag still available?', a }] });
  function drawBedNight(ctx, t, ox = 0) {
    const s = T.s2, cam = bedCam(t), on = ep(t, s.buzz[0], s.buzz[0] + .18, E.out2);
    const o = { view: [ox, 0, W, H], cam, focus: ep(t, s.focus[0], s.focus[1], E.io3), on, screen: lockNight(t, prog(t, s.buzz[0] + .05, s.buzz[0] + .3)), buzz: t - s.buzz[0], breathe: t };
    NIGHT.draw(ctx, o);
    // the message's light, from the window down into her phone
    const st = prog(t, BED0, BED0 + .3);
    if (st > 0 && st < 1) {
      const [px, py] = NIGHT.nearToView(o, ...NIGHT.phoneCenter()), u = E.in2(st);
      const x0 = ox + 900, y0 = 200, x1 = lerp(x0, px, u), y1 = lerp(y0, py, u), x2 = lerp(x0, px, Math.max(0, u - .25)), y2 = lerp(y0, py, Math.max(0, u - .25));
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = C.l; ctx.lineWidth = 10; ctx.shadowColor = C.l; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
    }
    flash(ctx, ox + 800, 600, 1 - ep(t, BED0 - .1, BED0 + .3, E.out2), 900);
    // the message, readable, over the phone that just lit up
    const na = pop(t, s.buzz[0] + .05, 14, .62) * (1 - ep(t, s.focus[0] + .25, s.focus[1] + .1, E.in2));
    if (na > 0) {
      const [px, py] = NIGHT.nearToView(o, ...NIGHT.phoneCenter());
      ctx.save(); ctx.globalAlpha = clamp(na * 2); ctx.translate(clamp(px, 380, 700) , py - 250); ctx.scale(lerp(.8, 1, na), lerp(.8, 1, na));
      shadow(ctx, 1, 1.4); fillRR(ctx, -320, -70, 640, 140, 36, '#fff'); shadow(ctx, 0);
      circle(ctx, -250, 0, 38, C.m2); text(ctx, 'T', -250, 12, 32, { an: 'center', fill: '#fff', ls: 0 });
      text(ctx, 'Tobi · now', -190, -14, 26, { ls: 0 }); text(ctx, 'Hi, is this bag still available?', -190, 30, 25, { wt: 500, fill: C.s6, ls: 0 });
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- S3: her day (busy), v3's stations in a new order
  function sellerCam(t) {
    const s3 = T.s3; let x0 = null;
    if (t >= s3.whipIn[0] && t < s3.whipIn[1]) x0 = 1080 * (1 - wh(t, s3.whipIn));
    else if (t >= s3.whipIn[1] && t < T.s4.whipBack[1]) {
      x0 = -1080 * (wh(t, s3.whips[0]) + wh(t, s3.whips[1]));
      if (t >= T.s4.whipBack[0]) x0 -= 1080 * wh(t, T.s4.whipBack);
    }
    if (x0 === null) return null;
    const u = ep(t, s3.pull[0], s3.pull[1], E.io4), v = ep(t, s3.push[0], s3.push[1], E.io3);
    return { x0: x0 + 1460 * u, sp: lerp(1080, 700, u), z: lerp(1, .5, u) * lerp(1, 1.18, v), u, v };
  }
  function drawSeller(ctx, t) {
    const k = .72, by = 1150, cam = sellerCam(t); if (!cam) return;
    const s3 = T.s3;
    ground(ctx, 0, { x: cam.x0 * .24, s: 1 + (cam.z - 1) * .35 });
    ctx.save();
    ctx.translate(540, 1050); ctx.scale(cam.z, cam.z); ctx.translate(-540, -1050);
    if (cam.v > 0) { ctx.globalAlpha = lerp(1, .35, cam.v); ctx.filter = `blur(${(8 * cam.v).toFixed(1)}px)`; }
    const blurF = ctx.filter;
    // station 0: a customer at the stall; the totes come down
    const c0 = 540 + cam.x0;
    if (c0 > -900 && c0 < 2000) {
      ['tote-black', 'tote-tan', 'tote-brown'].forEach((key, i) => {
        const tl = s3.totes[i], cx = c0 + (i - 1) * 300, d = t - tl;
        if (d < -.26) return;
        const fall = d < 0 ? E.in2(1 + d / .26) : 1, y = d < 0 ? lerp(by - 300, by, fall) : by;
        const sq = d > 0 ? Math.exp(-d * 9) * Math.sin(d * 30) * .05 : 0;
        ctx.save(); ctx.globalAlpha *= clamp((d + .26) / .1);
        ctx.translate(cx, y); ctx.scale(1 + sq, 1 - sq); ctx.translate(-cx, -y);
        ctx.filter = blurF; bag(ctx, key, cx, y, 340, d < 0 ? fall : 1); ctx.restore();
      });
      // what the customer in front of her asks
      const qa = pop(t, s3.ask, 14, .62);
      if (qa > 0) {
        ctx.save(); ctx.globalAlpha *= clamp(qa * 2); ctx.translate(c0 - 120, 690); ctx.scale(lerp(.8, 1, qa), lerp(.8, 1, qa));
        fillRR(ctx, -300, -62, 600, 124, 40, C.m); ctx.beginPath(); ctx.moveTo(-230, 50); ctx.lineTo(-270, 110); ctx.lineTo(-180, 56); ctx.fillStyle = C.m; ctx.fill();
        text(ctx, 'Do you have this in tan?', 0, 14, 38, { an: 'center', wt: 600, fill: '#fff', ls: 0 });
        ctx.restore();
      }
    }
    // station 1: packing (tape)
    const c1 = 540 + cam.sp + cam.x0;
    if (c1 > -900 && c1 < 2000) {
      boxShadow(ctx, c1, by, k); ctx.filter = blurF; boxImg(ctx, A.boxPlain, c1, by, k);
      const u = prog(t, s3.tape[0], s3.tape[1]); if (u > 0) tapeWipe(ctx, c1, by, k, E.io3(u));
    }
    // station 2: deliveries (label)
    const c2 = 540 + 2 * cam.sp + cam.x0;
    if (c2 > -900 && c2 < 2000) {
      const d = t - s3.label, sq = d > 0 ? Math.exp(-d * 10) * Math.sin(d * 34) * .025 : 0;
      ctx.save(); ctx.translate(c2, by); ctx.scale(1 + sq, 1 - sq); ctx.translate(-c2, -by);
      boxShadow(ctx, c2, by, k); ctx.filter = blurF; boxImg(ctx, A.boxTaped, c2, by, k);
      if (d > -.12) labelSlap(ctx, c2, by, k, d);
      ctx.restore();
    }
    ctx.restore();
    drawDayBanner(ctx, t, cam);
  }
  function tapeWipe(ctx, cx, by, k, u) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k), P = p => [x0 + p[0] * k, y0 + p[1] * k];
    const [b, e, f] = m.tape.map(P); const ft = m.frontTop.map(P);
    ctx.save(); ctx.beginPath();
    const u1 = clamp(u / .62), u2 = clamp((u - .62) / .38);
    const nx = e[0] - b[0], ny = e[1] - b[1], L = Math.hypot(nx, ny), dx = nx / L, dy = ny / L, px = -dy, py = dx;
    const cut = [lerp(b[0], e[0], u1), lerp(b[1], e[1], u1)], big = 900;
    ctx.moveTo(b[0] - dx * 200 + px * big, b[1] - dy * 200 + py * big); ctx.lineTo(b[0] - dx * 200 - px * big, b[1] - dy * 200 - py * big);
    ctx.lineTo(cut[0] - px * big, cut[1] - py * big); ctx.lineTo(cut[0] + px * big, cut[1] + py * big); ctx.closePath();
    if (u2 > 0) { const ey = lerp(e[1], f[1], u2) + 2; ctx.rect(e[0] - 140, Math.min(ft[0][1], ft[1][1]) - 30, 280, ey - Math.min(ft[0][1], ft[1][1]) + 30); }
    ctx.clip();
    if (u2 <= 0) {
      ctx.beginPath(); ctx.moveTo(ft[0][0] - 400, ft[0][1] - 4 - (ft[1][1] - ft[0][1]) * 400 / (ft[1][0] - ft[0][0]));
      ctx.lineTo(ft[1][0] + 400, ft[1][1] - 4 + (ft[1][1] - ft[0][1]) * 400 / (ft[1][0] - ft[0][0]));
      ctx.lineTo(ft[1][0] + 400, -2000); ctx.lineTo(ft[0][0] - 400, -2000); ctx.closePath(); ctx.clip();
    }
    boxImg(ctx, A.boxTaped, cx, by, k); ctx.restore();
  }
  function labelSlap(ctx, cx, by, k, d) {
    const m = PM.box, [x0, y0] = boxPos(cx, by, k), P = p => [x0 + p[0] * k, y0 + p[1] * k];
    const q = m.label.map(P), c = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const p = d < 0 ? 0 : pop(d, 0, 26, .55), s = d < 0 ? 1.5 : lerp(1.5, 1, p);
    ctx.save(); ctx.globalAlpha *= clamp((d + .12) / .1);
    ctx.translate(c[0], c[1] - (d < 0 ? 30 * (-d / .12) : 0)); ctx.rotate(lerp(-.06, 0, p)); ctx.scale(s, s); ctx.translate(-c[0], -c[1]);
    ctx.beginPath(); q.forEach((pt, i) => i ? ctx.lineTo(...pt) : ctx.moveTo(...pt)); ctx.closePath(); ctx.clip();
    boxImg(ctx, A.boxLabeled, cx, by, k); ctx.restore();
  }
  // the chats piling up while her hands are full
  const BN = [108, 500, 864, 140];
  function drawDayBanner(ctx, t, cam) {
    const s3 = T.s3, B = s3.badge; if (t < B[0][0] - .3) return;
    const ox = t < s3.whipIn[1] ? cam.x0 : t >= T.s4.whipBack[0] ? -1080 * wh(t, T.s4.whipBack) : 0;
    const a = ep(t, B[0][0] - .3, B[0][0] + .1, E.out3);
    const k = 1 + .08 * cam.v;
    ctx.save(); ctx.translate(ox, -40 * (1 - a)); ctx.globalAlpha = a;
    ctx.translate(540, 570); ctx.scale(k, k); ctx.translate(-540, -570);
    shadow(ctx, 1 + cam.v); fillRR(ctx, ...BN, 40, '#fff'); shadow(ctx, 0);
    const x = BN[0], y = BN[1];
    [['A', C.m2], ['K', C.s5], ['B', C.m]].forEach(([l, cl], i) => { circle(ctx, x + 64 + i * 30, y + 70, 30, '#fff'); circle(ctx, x + 64 + i * 30, y + 70, 26, cl); text(ctx, l, x + 64 + i * 30, y + 80, 22, { an: 'center', fill: '#fff', ls: 0 }); });
    text(ctx, 'Customer chats', x + 172, y + 58, 28, { ls: 0 }); text(ctx, 'How much is the…  Is this still…', x + 172, y + 100, 26, { wt: 500, fill: C.s6, ls: 0 });
    let i = 0; for (let q = 0; q < B.length; q++) if (t >= B[q][0]) i = q;
    const p = pop(t, B[0][0], 20, .5), roll = i > 0 ? ep(t, B[i][0], B[i][0] + .28, E.io3) : 1;
    ctx.save(); ctx.translate(x + 770, y + 54); ctx.scale(lerp(.6, 1, p), lerp(.6, 1, p));
    fillRR(ctx, -70, -24, 140, 48, 24, C.l); ctx.beginPath(); ctx.rect(-70, -24, 140, 48); ctx.clip();
    if (i > 0 && roll < 1) text(ctx, `+${B[i - 1][1]} chats`, 0, 9 - 40 * roll, 24, { an: 'center', ls: 0 });
    text(ctx, `+${B[i][1]} chats`, 0, 9 + 40 * (1 - roll), 24, { an: 'center', ls: 0 });
    ctx.restore();
    ctx.restore();
  }

  // ---------------------------------------------------------------- S4: midnight again, on Tobi's phone
  function s4Screen(t) {
    const s = T.s4;
    let n = 0; const full = s.text.length;
    if (t >= s.typeA && t < s.backB) {
      if (t < s.backA) { const u = prog(t, s.typeA, s.typeB); n = Math.floor(full * (u + .06 * Math.sin(u * 19))); }
      else n = Math.ceil(full * (1 - E.in2(prog(t, s.backA, s.backB))));
      n = Math.max(0, Math.min(full, n));
    }
    const dim = ep(t, s.dimA, s.dimB, E.io3) * (1 - ep(t, s.dots - .05, s.dots + .45, E.io3));
    return UI.tobiChatScreen({
      tm: '11:52', dim,
      msgs: [{ who: 'c', lines: S1M, tm: '11:47 PM' }, { who: 'c', lines: ['Hello??'], tm: '11:52 PM', a: prog(t, s.m2, s.m2 + .3) },
        { who: 'a', k: 'typ', a: prog(t, s.dots, s.dots + .25), ph: t - s.dots }],
      composer: s.text.slice(0, n), cursor: n > 0 && ((t * 2) % 1 < .6 || t < s.typeB),
    });
  }
  function drawS4(ctx, t, ox = 0) {
    const s = T.s4, s5 = T.s5;
    const P = { z: .3, rot: [-.05, .1, .01] }, c0 = scrPt(175, 600);
    P.z *= 1 - .07 * ep(t, s.whipBack[1], s5.push[0], E.sine);
    const dv = ep(t, s5.push[0], s5.push[1], E.in3), tgt = scrPt(53, 698);
    P.z *= lerp(1, .15, dv); P.lx = lerp(c0[0], tgt[0], dv); P.ly = lerp(c0[1] - .012, tgt[1], dv); P.rot = lr(P.rot, [0, 0, 0], dv);
    if (!ox) { ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H); }
    tobiPhone(ctx, t, s4Screen(t), Object.assign(P, { view: [0, 0, W, H], ox }));
    // the room goes darker while Tobi gives up
    const dim = ep(t, s.dimA, s.dimB, E.io3) * (1 - ep(t, s.dots - .05, s.dots + .45, E.io3));
    if (dim > 0) { ctx.fillStyle = `rgba(3,6,20,${(.5 * dim).toFixed(3)})`; ctx.fillRect(ox, 0, W, H); }
  }

  // ---------------------------------------------------------------- S5: the night sky; the dots, the moon, Amaka
  const STARS = (() => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 120 }, () => [r() * W, r() * 1500, .8 + r() * 2.2, r()]); })();
  const SKY = (() => { let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const B = []; let x = -20; while (x < W + 40) { const w = 50 + r() * 110, h = 120 + r() * 380; B.push([x, w, h, Array.from({ length: 40 }, () => [r(), r(), r() < .3])]); x += w + 6; } return B; })();
  function nightSky(ctx, t, a = 1) {
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060c24'); g.addColorStop(.6, C.m); g.addColorStop(1, '#1b2867'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const [x, y, r, ph] of STARS) { ctx.globalAlpha = a * (.35 + .4 * (.5 + .5 * Math.sin(t * 1.7 + ph * 40))); circle(ctx, x, y, r, '#fff'); }
    ctx.globalAlpha = a;
    for (const [x, w, h, win] of SKY) {
      const y = H - h; fillRR(ctx, x, y, w, h + 10, 4, '#0a1236');
      for (const [u, v, on] of win) if (on && v < .85) { ctx.fillStyle = u < .3 ? 'rgba(198,242,78,.7)' : 'rgba(241,252,207,.55)'; ctx.fillRect(x + 8 + Math.floor(u * (w - 20) / 14) * 14, y + 16 + Math.floor(v * (h - 30) / 22) * 22, 7, 10); }
    }
    ctx.restore();
  }
  const AMK = { x0: -336, y0: 468, size: 1454 };
  function amakaIdle(t, t0) {
    const d = t - t0;
    return { th: .8 * Math.sin(2 * Math.PI * d / 3.7 + .4), sw: 4.5 * Math.sin(2 * Math.PI * d / 2.9 - .9), br: 1 + .004 * (.5 - .5 * Math.cos(2 * Math.PI * d / 3.6)) };
  }
  const SIDE = { c: [270, 1350], r: 250 };
  function drawReveal(ctx, t) {
    const s5 = T.s5, sb = T.s5b;
    nightSky(ctx, t, ep(t, s5.push[1] - .25, s5.push[1] + .1, E.out2));
    // the dots leave the phone: three lime lights; they ping, then the middle one becomes the moon
    const u = ep(t, s5.push[1] - .2, s5.push[1] + .45, E.io3), merge = ep(t, s5.disc, s5.disc + .22, E.in3);
    if (t < s5.disc + .25) for (let i = 0; i < 3; i++) {
      let x = lerp(540 + (i - 1) * 60, 420 + i * 120, u), y = lerp(960, 870, u), r = lerp(26, 36, u);
      const pg = t - s5.pings[i], pb = pg > 0 ? Math.exp(-pg * 9) * Math.sin(Math.min(pg * 20, Math.PI)) : 0;
      r *= 1 + .28 * pb;
      if (i !== 1) { x = lerp(x, 540, merge); r *= 1 - merge * .7; }
      if (pg > 0 && pg < .5) { ctx.save(); ctx.globalAlpha = .45 * (1 - pg / .5); ctx.beginPath(); ctx.arc(x, y, lerp(36, 74, E.out3(pg / .5)), 0, Math.PI * 2); ctx.strokeStyle = C.l; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      if (!(i === 1 && t >= s5.disc)) { ctx.save(); ctx.globalAlpha = i === 1 || merge < 1 ? 1 : 0; circle(ctx, x, y, r, mix(C.s5, C.l, u)); ctx.restore(); }
    }
    if (t < s5.disc) return;
    const grow = pop(t, s5.disc, 9, .72), side = ep(t, sb.side[0], sb.side[1], E.io3);
    const into = ep(t, sb.into[0], sb.into[1], E.in3);
    let dc = [lerp(540, 580, grow), lerp(870, 880, grow)], dr = lerp(36, 360, grow);
    dc = lr(dc, SIDE.c, side); dr = lerp(dr, SIDE.r, side);
    ctx.save(); ctx.globalAlpha = 1 - into;
    // the moon's glow
    const gg = ctx.createRadialGradient(dc[0], dc[1], dr * .9, dc[0], dc[1], dr * 1.9); gg.addColorStop(0, 'rgba(198,242,78,.28)'); gg.addColorStop(1, 'rgba(198,242,78,0)');
    ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    circle(ctx, dc[0], dc[1], dr, C.l);
    ctx.restore();
    if (t >= s5.rise[0]) {
      const r = ep(t, s5.rise[0], s5.rise[1], E.out3), id = amakaIdle(t, s5.rise[0]);
      const g = bump(t - s5.gesture) + .8 * bump(t - sb.ch[0], 6, .5, 1.6);
      const settle = 2.6 * (1 - spring(t, s5.rise[0] + .2, 6));
      const k = lerp(1, SIDE.r / 360, side), size = AMK.size * k;
      const fc0 = [AMK.x0 + 650 * AMK.size / 1024, AMK.y0 + 250 * AMK.size / 1024];
      const fc = [lerp(fc0[0], SIDE.c[0] + 7 * k, side), lerp(fc0[1] + 620 * (1 - r), SIDE.c[1] - 57 * k, side)];
      AM.draw({ x0: fc[0] - 650 * size / 1024, y0: fc[1] - 250 * size / 1024, size, th: id.th + settle, ta: 4 * g, sw: id.sw + settle * 2, br: id.br, alpha: clamp((t - s5.rise[0]) / .07) * (1 - into) });
      ctx.drawImage(AM.canvas, 0, 0);
    }
  }
  // ---------------------------------------------------------------- S5b: three places she lives
  const CH = ['WhatsApp', 'Instagram', 'Online store'];
  function phonesState(t) {
    const sb = T.s5b, into = ep(t, sb.into[0], sb.into[1], E.io4);
    const px = [-.068, .012, .088], rz = [.06, 0, -.06], ry = [.26, 0, -.26];
    return {
      cam: { pos: [0, 0, .98], look: [0, 0, 0], fov: 30 },
      phones: [0, 1, 2].map(i => {
        const rise = ep(t, sb.side[0] + .15 + i * .1, sb.side[1] + .25 + i * .1, E.out3), on = ep(t, sb.ch[i] - .05, sb.ch[i] + .2, E.out2);
        let pos = [px[i], .035 - .55 * (1 - rise) + .006 * Math.sin(t * 1.4 + i), i === 1 ? .02 : -.02], rot = [-.06, ry[i], rz[i]];
        if (i === 2) { pos = lr(pos, [0, .0035, .9], into); rot = lr(rot, [0, 0, 0], into); }
        else pos = lr(pos, [pos[0] * 2.4, pos[1] - .2, pos[2]], into);
        return { screen: UI.channelScreen(i, { reply: prog(t, sb.ch[i] + .3, sb.ch[i] + .6) }), pos, rot, on: lerp(.3, 1, on), alpha: rise };
      }),
    };
  }
  function drawWhere(ctx, t) {
    const sb = T.s5b; if (t < sb.side[0]) return;
    const st = phonesState(t);
    S3D.channelPhones(ctx, st);
    const into = ep(t, sb.into[0], sb.into[1], E.io4);
    CH.forEach((n, i) => {
      const a = ep(t, sb.side[1] + i * .1, sb.side[1] + .3 + i * .1) * (1 - clamp(into * 3)); if (a <= 0) return;
      const q = S3D.channelScreenQuad(st, i), cx = (q[2][0] + q[3][0]) / 2, cy = Math.max(q[2][1], q[3][1]) + 52;
      const on = t >= sb.ch[i], p = on ? pop(t, sb.ch[i], 16, .55) : 0;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); const sc = 1 + .12 * p * (1 - p) * 4 * .25; ctx.scale(sc, sc);
      chip(ctx, 0, 0, n, { an: 'center', size: 24, bg: on ? C.l : C.m2, fg: on ? C.m : C.s7 });
      ctx.restore();
    });
  }

  // ---------------------------------------------------------------- S6: the conversation (Tobi's storefront chat)
  const AX = 100;
  const bht = n => 86 + (n - 1) * 50;
  const MSGS = (() => {
    const L = [
      { id: 'm1', who: 'c', t: 0, anim: 'none', tm: '11:47 PM', lines: S1M },
      { id: 'm2', who: 'c', t: 0, anim: 'none', tm: '11:52 PM', lines: ['Hello??'] },
    ];
    T.s6.msgs.forEach(m => L.push(Object.assign({}, m, m.id === 'A1' ? { tm: '11:53 PM' } : {})));
    L.forEach(m => { if (m.th === undefined) m.th = (m.who === 'c' || m.k === 'pay') && m.anim === undefined ? m.t - .22 : m.t; });
    return L;
  })();
  const sizes = new Map();
  function msgSize(ctx, m) {
    if (sizes.has(m.id)) return sizes.get(m.id);
    let s;
    if (m.k === 'typ') s = { w: 150, h: 86 };
    else if (m.k === 'pay') s = { w: 620, h: 404 };
    else s = { w: Math.ceil(Math.max(...m.lines.map(l => tw(ctx, l, 38, 500, 0)))) + 56, h: bht(m.lines.length) };
    sizes.set(m.id, s); return s;
  }
  function layout(ctx, t) {
    const vis = MSGS.filter(m => t >= m.th && !(m.k === 'typ' && t > m.end + .3));
    let y = 1112; const out = [];
    for (let i = vis.length - 1; i >= 0; i--) {
      const m = vis[i], s = msgSize(ctx, m);
      let eh = E.out3(prog(t, m.th, m.th + .32)); if (m.anim === 'none') eh = 1;
      if (m.k === 'typ') eh *= 1 - E.out3(prog(t, m.end, m.end + .24));
      const tm = m.tm ? 36 : 0;
      out.unshift({ m, x: m.who === 'c' ? 960 - s.w : AX, y: y - tm - s.h, w: s.w, h: s.h });
      y -= (s.h + tm + 18) * eh;
    }
    return out;
  }
  // Amaka's payment link: the exact order, priced (₦32,000 agreed + ₦2,500 delivery = ₦34,500)
  function drawPayCard(ctx, x, y, t) {
    const P = T.s6.price, nf = UI.naira;
    fillRR(ctx, x, y, 620, 404, 32, C.s1); fillRR(ctx, x + 12, y + 12, 596, 380, 22, '#fff');
    text(ctx, 'Nkem Studio', x + 40, y + 62, 26, { ls: 0 }); text(ctx, 'Payment link', x + 580, y + 62, 22, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(x + 40, y + 84, 540, 2);
    text(ctx, '1× Èkó Tote · Black', x + 40, y + 128, 26, { wt: 600, ls: 0 }); text(ctx, nf(P.offer), x + 580, y + 128, 26, { an: 'right', ls: 0 });
    text(ctx, 'Delivery · Lekki', x + 40, y + 170, 26, { wt: 600, ls: 0 }); text(ctx, nf(P.delivery), x + 580, y + 170, 26, { an: 'right', ls: 0 });
    text(ctx, 'Order total', x + 40, y + 222, 28, { ls: 0 }); text(ctx, nf(P.offer + P.delivery), x + 580, y + 222, 30, { an: 'right', ls: 0 });
    const d = t - T.s6.payTap, pr = d > 0 && d < .28 ? Math.sin(d / .28 * Math.PI) : 0;
    ctx.save(); ctx.translate(x + 310, y + 290); ctx.scale(1 - .05 * pr, 1 - .05 * pr);
    fillRR(ctx, -270, -34, 540, 68, 34, mix(C.m, C.m2, pr)); text(ctx, 'Pay securely', 0, 11, 30, { an: 'center', fill: '#fff', ls: 0 }); ctx.restore();
    ring(ctx, x + 310, y + 290, d, 30, 90, .6, 6);
    text(ctx, 'Card · Transfer · USSD · Powered by Paystack', x + 310, y + 360, 20, { an: 'center', wt: 600, fill: C.s5, ls: 0 });
  }
  function drawBubble(ctx, L, t) {
    const m = L.m, c = m.who === 'c';
    let e = 1; if (m.anim !== 'none') e = E.xout(prog(t, m.t, m.t + .45));
    let a = m.anim === 'none' ? 1 : clamp(e * 1.7);
    if (m.k === 'typ') a *= 1 - prog(t, m.end, m.end + .12);
    if (a <= 0) return;
    const x = L.x, y = L.y + (1 - e) * 40, w = L.w, h = L.h;
    ctx.save(); ctx.globalAlpha *= a;
    if (m.k === 'typ') {
      fillRR(ctx, x, y, 150, 86, 32, C.s1);
      for (let i = 0; i < 3; i++) { const ph = ((t - m.t) * 2.1 - i * .17) % 1, b = ph > 0 && ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0; ctx.globalAlpha = a * (.45 + .55 * b); circle(ctx, x + 40 + i * 35, y + 43 - 7 * b, 10, C.s5); }
    } else if (m.k === 'pay') drawPayCard(ctx, x, y, t);
    else {
      fillRR(ctx, x, y, w, h, 32, c ? C.m : C.s1);
      m.lines.forEach((ln, i) => text(ctx, ln, x + 28, y + 54 + i * 50, 38, { wt: 500, fill: c ? '#fff' : C.m, ls: 0 }));
    }
    if (m.tm) { ctx.globalAlpha = a; text(ctx, m.tm, c ? 960 : AX, y + h + 30, 22, { an: c ? 'right' : 'left', wt: 500, fill: C.s5, ls: 0 }); }
    ctx.restore();
  }
  function drawChat(ctx, t) {
    const s6 = T.s6, s7 = T.s7; if (t < s6.cardIn || t > s7.out[1]) return;
    const a = ep(t, T.s5b.into[1] - .3, T.s5b.into[1] + .05, E.out3), out = ep(t, s7.out[0], s7.out[1], E.in3);
    const s = lerp(.94, 1, a) * (1 + .02 * ep(t, s6.cardIn + .6, s7.out[0], E.sine));
    ctx.save(); ctx.globalAlpha = a * (1 - out);
    ctx.translate(0, 420 * out); ctx.translate(540, 870); ctx.scale(s, s); ctx.translate(-540, -870);
    shadow(ctx, 1); fillRR(ctx, 72, 500, 936, 740, 44, '#fff'); shadow(ctx, 0);
    circle(ctx, 140, 550, 30, C.l); text(ctx, 'N', 140, 561, 30, { an: 'center', ls: 0 });
    text(ctx, 'Nkem Studio', 188, 542, 30, { ls: 0 }); text(ctx, 'nkemstudio.com.ng · chat', 188, 578, 22, { wt: 500, fill: C.s5, ls: 0 });
    ctx.fillStyle = C.s2; ctx.fillRect(72, 599, 936, 2);
    ctx.save(); ctx.beginPath(); ctx.rect(72, 602, 936, 530); ctx.clip();
    for (const L of layout(ctx, t)) { if (L.y > 1132 || L.y + L.h + 40 < 602) continue; drawBubble(ctx, L, t); }
    const g = ctx.createLinearGradient(0, 602, 0, 662); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(72, 602, 936, 60);
    ctx.restore();
    fillRR(ctx, 96, 1148, 888, 64, 32, C.s1); text(ctx, 'Type a message', 126, 1192, 32, { wt: 500, fill: C.s5, ls: 0 });
    // who is answering: Amaka, as the shop. During the haggle: the owner's limit.
    const ca = ep(t, s6.cardIn + .5, s6.cardIn + .9, E.out3);
    if (ca > 0) {
      const lim = ep(t, s6.limit[0], s6.limit[0] + .3, E.io3) * (1 - ep(t, s6.limit[1] + .6, s6.limit[1] + .9, E.io3));
      ctx.save(); ctx.globalAlpha *= ca; ctx.translate(0, (1 - ca) * 16);
      const str = 'Amaka is replying for Nkem Studio';
      setFont(ctx, 24, 700, 0); const w0 = ctx.measureText(str).width + 96;
      const str2 = 'Your limit: ₦31,500 · she offers ₦32,000'; setFont(ctx, 24, 700, 0); const w1 = ctx.measureText(str2).width + 96;
      const w = lerp(w0, w1, lim), x0 = 1008 - w, y0 = 466;
      fillRR(ctx, x0, y0, w, 60, 30, C.l); avatar(ctx, x0 + 32, y0 + 30, 22);
      ctx.save(); ctx.beginPath(); ctx.rect(x0 + 60, y0, w - 60, 60); ctx.clip();
      ctx.globalAlpha *= 1 - lim; text(ctx, str, x0 + 64, y0 + 39, 24, { wt: 700, ls: 0 });
      ctx.globalAlpha = ca * lim; text(ctx, str2, x0 + 64, y0 + 39, 24, { wt: 700, ls: 0 });
      ctx.restore(); ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- S7: morning, the order
  const bedCamDay = t => keys(t, [[T.s7.out[0], { cx: 330, cy: 1150, s: 1.45 }], [T.s7.push[0], { cx: 315, cy: 1205, s: 1.62 }], [T.s7.push[1], { cx: 300, cy: 1215, s: 1.75 }]], E.sine);
  const ALERT = 'New order 🎉 ₦34,500 · 1× Èkó Tote · Tobi A.';
  function drawMorning(ctx, t) {
    const s7 = T.s7, s8 = T.s8;
    const dawn = ep(t, s7.dawn[0], s7.dawn[1], E.io3), al = prog(t, s7.alert, s7.alert + .3);
    const screen = UI.lockScreen({ time: dawn > .5 ? '7:00' : '11:53', day: dawn > .5, date: dawn > .5 ? 'Wednesday 13 May' : 'Tuesday 12 May',
      notes: [{ selmo: 1, app: 'Selmo', title: 'New order 🎉 ₦34,500', body: '1× Èkó Tote · Tobi A.', a: al }] });
    NIGHT.draw(ctx, { cam: bedCamDay(t), dawn, focus: lerp(.7, .15, dawn), on: lerp(.15, 1, al), screen, buzz: t - s7.alert, breathe: t });
    // 7:00 AM
    const ca = ep(t, s7.dawn[0] + .4, s7.dawn[1]) * (1 - ep(t, s8.through[0], s8.through[0] + .3));
    if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; chip(ctx, 540, 520, '7:00 AM', { an: 'center', bg: C.l, fg: C.m, size: 30 }); ctx.restore(); }
  }
  // the alert card, over the phone; then the way into Selmo
  function drawAlert(ctx, t) {
    const s7 = T.s7, s8 = T.s8; if (t < s7.alert || t > s8.through[1] + .05) return;
    const p = pop(t, s7.alert + .05, 13, .62), push = ep(t, s7.push[0], s7.push[1], E.io3), thr = ep(t, s8.through[0], s8.through[1], E.in3);
    const cv = UI.alertPanel({ body: ALERT });
    const sc = lerp(.85, 1, clamp(p)) * lerp(1, 1.14, push) * lerp(1, 4.5, thr);
    const cy = lerp(820, 900, push);
    ctx.save(); ctx.globalAlpha = clamp(p * 2); ctx.translate(540, cy); ctx.scale(sc * 1.25, sc * 1.25);
    shadow(ctx, 1 - thr, 1.6); ctx.drawImage(cv, -380, -75, 760, 150); shadow(ctx, 0);
    ctx.restore();
    if (thr > 0) { ctx.fillStyle = `rgba(246,247,251,${E.in2(clamp((thr - .35) / .65)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------------------------------------------------------------- S8-S10: Selmo, panel by panel (3D)
  // The tour: five groups in a row, 1.35 apart, so a move always carries the next one in as the last one leaves.
  const PNL = {
    domain: { w: 820, h: 470, pos: [0, .36, 0] }, store: { w: 400, h: 800, pos: [0, -.42, .04], scale: 1.05 },
    inv: { w: 860, h: 1040, pos: [1.35, .1, -.35], rot: [0, -.12, 0] },
    inbox: { w: 620, h: 900, pos: [2.6, -.2, -.25], rot: [0, .08, 0] }, invoice: { w: 640, h: 900, pos: [2.85, -.27, .05], rot: [0, .08, 0] },
    checkout: { w: 600, h: 760, pos: [4.0, .1, -.45], rot: [0, -.1, 0] }, alert: { w: 760, h: 150, pos: [4.1, .44, -.18], rot: [0, -.1, 0], scale: .9 },
    wallet: { w: 420, h: 110, pos: [3.86, -.25, -.2], rot: [0, -.1, 0] }, sales: { w: 700, h: 560, pos: [4.2, -.12, -.34], rot: [0, -.1, 0], scale: .9 },
    order: { w: 700, h: 430, pos: [5.4, .3, 0], rot: [0, .1, 0] }, partners: { w: 820, h: 300, pos: [5.4, .3, .02], rot: [0, .1, 0], scale: .95 },
    route: { w: 820, h: 820, pos: [5.43, -.2, -.02], rot: [0, .1, 0], scale: .72 },
  };
  const camAt = (look, d, yaw = 0, ly = 0) => ({ pos: [look[0] + Math.sin(yaw) * d, look[1] + ly, look[2] + Math.cos(yaw) * d], look: [look[0], look[1] + ly, look[2]] });
  const s9 = T.s9, s10 = T.s10;
  // the carousel: the five parts of Selmo on one turning ring, all facing us (the reveal, and S10)
  const C5 = [['store', 'storeBuildPanel'], ['inv', 'inventoryPanel'], ['order', 'orderPanel'], ['checkout', 'checkoutPanel'], ['route', 'routePanel']];
  const C5S = { store: { live: 1, build: 1 }, inv: { rows: 1, sale: 1, restock: 1 }, order: { tap: 9, partner: 1 }, checkout: { method: 1, methodTap: 9 }, route: { local: 1, globe: 1, intl: 1 } };
  const RV = { c: [0, -.12, 5.4], R: 1.12 }, RS = { c: [5.4, -.12, 4.6], R: 1.12 };
  const carCam = (o, k = 0) => ({ pos: [o.c[0], o.c[1] + 1.05, o.c[2] + o.R + 4.15 + k], look: [o.c[0], o.c[1] + .1, o.c[2] + o.R * .15] });
  function carousel(P, o, th, a, sp = {}) {
    C5.forEach(([key, fn], i) => {
      const b = PNL[key], cv = UI.variant('c_', () => UI[fn](C5S[key])), ang = (i * 72 + th) * Math.PI / 180;
      const fit = Math.min(.8 / (b.w / 1000), .92 / (b.h / 1000)), front = (Math.cos(ang) + 1) / 2;
      const x = o.c[0] + Math.sin(ang) * o.R * 1.05, z = o.c[2] + Math.cos(ang) * o.R, y = o.c[1] + (1 - front) * .12;
      const q = sp[key] || {};
      P.push({ key: 'c_' + key, canvas: cv, w: b.w, h: b.h, pos: q.pos || [x, y, z], rot: [0, 0, 0], scale: fit * (q.scale || 1), alpha: a * lerp(.5, 1, front) * (q.alpha === undefined ? 1 : q.alpha), shadow: .8, order: 0 });
      if (q.glow > 0) P.push({ key: 'cg_' + key, canvas: glowC, w: b.w * 1.5, h: b.h * 1.5, pos: [(q.pos || [x])[0], (q.pos || [0, y])[1], (q.pos || [0, 0, z])[2] - .03], rot: [0, 0, 0], scale: fit * (q.scale || 1), alpha: q.glow * a, shadow: 0, order: 0 });
    });
  }
  const R0 = s9.store.fly[0];
  const CAMS = [
    [T.s8.through[1] - .1, carCam(RV, 1.6)],                                              // the whole platform, turning
    [R0 - .05, carCam(RV, 0)],
    [s9.store.fly[1], camAt([0, .36, 0], 3.1, .03, .05)],                                     // through it, to the domain
    [s9.store.reg + .45, camAt([0, .34, 0], 3.05, .01, .05)],
    [s9.store.build[0] + .55, camAt([0, -.42, .04], 3.95, -.05, .045)],                      // down to the store it becomes
    [s9.inv.fly[0], camAt([0, -.42, .04], 3.85, -.07, .045)],
    [s9.inv.fly[1], camAt([1.35, .1, -.35], 3.95, -.12, .055)],
    [s9.invoice.fly[0], camAt([1.35, .1, -.35], 3.85, -.14, .055)],
    [s9.invoice.fly[1], camAt([2.73, -.22, -.1], 3.45, .08, .06)],
    [s9.pay.fly[0], camAt([2.73, -.22, -.1], 3.35, .1, .06)],
    [s9.pay.fly[1], camAt([4.02, .1, -.4], 3.75, -.1, .02)],
    [s9.ship.fly[0], camAt([4.02, .1, -.4], 3.65, -.12, .02)],
    [s9.ship.fly[1], camAt([5.4, .3, 0], 3.4, .1, .06)],
    [s9.ship.partners - .1, camAt([5.4, .3, 0], 3.35, .1, .06)],
    [s9.ship.local - .3, camAt([5.42, .05, 0], 3.75, .1, .07)],
    [s10.pull[0], camAt([5.42, .05, 0], 3.65, .12, .07)],
    [s10.pull[1] + .3, carCam(RS, 0)],
    [s10.collapse[0], carCam(RS, -.15)],
  ];
  function camAtT(t) { const c = keys(t, CAMS, E.io4); c.fov = 30; return c; }
  const glowC = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.filter = 'blur(26px)'; g.fillStyle = '#C6F24E'; g.beginPath(); g.roundRect(48, 48, 160, 160, 26); g.fill(); return c; })();
  function platform(ctx, t) {
    const sv = s9, P = [];
    const add = (key, canvas, o = {}) => { const b = PNL[key]; P.push(Object.assign({ key, canvas, w: b.w, h: b.h, pos: b.pos, rot: b.rot || [0, 0, 0], scale: b.scale || 1, alpha: 1 }, o)); };
    // the reveal: the carousel turns until the store faces us, then we go through it
    if (t < sv.store.fly[1] + .1) {
      const th = -150 * (1 - E.out3(prog(t, T.s8.through[1] - .1, R0))), a = 1 - ep(t, R0 - .02, R0 + .2, E.in2);
      carousel(P, RV, th, a);
    }
    const tour = t < s10.pull[0] ? ep(t, R0 + .1, R0 + .45) : 1 - ep(t, s10.pull[0] + .1, s10.pull[0] + .55);
    if (tour > 0) {
      const n0 = P.length;
      // A. store: the domain, then it becomes the store's address
      const n = Math.round(10 * clamp(prog(t, sv.store.type[0], sv.store.type[1]))), reg = ep(t, sv.store.reg, sv.store.reg + .4, E.out3);
      const dk = ep(t, sv.store.reg + .55, sv.store.build[0] + .45, E.io3);
      add('domain', UI.domainPanel({ n, cursor: t < sv.store.reg && (t * 2.2) % 1 < .6, reg: reg ? t - sv.store.reg : 0 }),
        { pos: lr(PNL.domain.pos, [0, -.038, .06], dk), scale: lerp(1, .47, dk), alpha: 1 - ep(t, sv.store.build[0] + .2, sv.store.build[0] + .45), order: 2 });
      add('store', UI.storeBuildPanel({ build: ep(t, sv.store.build[0], sv.store.build[1], E.lin), live: prog(t, sv.store.live, sv.store.live + .3) }), { alpha: lerp(.3, 1, ep(t, sv.store.build[0] - .4, sv.store.build[0])) });
      // B. inventory
      add('inv', UI.inventoryPanel({ rows: ep(t, sv.inv.fly[1] - .2, sv.inv.rows + .5, E.lin), sale: prog(t, sv.inv.sale, sv.inv.sale + .5), restock: prog(t, sv.inv.restock, sv.inv.restock + .5) }));
      // C. invoice: the inbox, then "Create an invoice" over it, then the link back in the chat
      const iv = sv.invoice, mod = ep(t, iv.icon + .05, iv.icon + .35, E.out3) * (1 - ep(t, iv.send + .2, iv.link, E.in3));
      add('inbox', UI.inboxPanel({ iconTap: t - iv.icon, link: prog(t, iv.link, iv.link + .3) }));
      if (mod > 0) add('invoice', UI.invoicePanel({ search: Math.round(3 * clamp(prog(t, iv.search - .1, iv.search + .25))), add: prog(t, iv.add, iv.add + .2), addTap: t - iv.add,
        name: prog(t, iv.name - .2, iv.name + .25), sendTap: t - iv.send }), { alpha: mod, scale: lerp(.92, 1, mod), pos: lr([2.85, -.5, -.1], PNL.invoice.pos, mod), order: 2 });
      // D. payments: the customer's checkout; the order lands on the business side
      const py = sv.pay;
      add('checkout', UI.checkoutPanel({ method: ep(t, py.method, py.method + .2), methodTap: t - py.method }));
      const al = pop(t, py.alert, 13, .62); if (al > 0) add('alert', UI.alertPanel({ body: ALERT }), { alpha: clamp(al * 2), pos: lr([4.1, .7, -.18], PNL.alert.pos, clamp(al)), order: 3 });
      const wl = pop(t, py.wallet, 14, .6); if (wl > 0) add('wallet', UI.walletPanel({}), { alpha: clamp(wl * 2), scale: lerp(.6, 1, clamp(wl)), order: 4 });
      const sl = ep(t, py.chart - .1, py.chart + .4, E.out3); if (sl > 0) add('sales', UI.salesPanel({ grow: prog(t, py.chart, py.chart + .9) }), { alpha: sl, pos: lr([4.5, -.12, -.34], PNL.sales.pos, sl), scale: .9, order: 2 });
      // E. delivery: send out; the partners take the order's place; the route below
      const sh = sv.ship, ox = ep(t, sh.partners - .45, sh.partners + .05, E.in2);
      add('order', UI.orderPanel({ tap: t - sh.tap, partner: prog(t, sh.booked, sh.booked + .5) }), { pos: lr(PNL.order.pos, [5.4, .5, -.1], ox), alpha: 1 - ox });
      const pa = ep(t, sh.partners - .2, sh.partners + .25, E.out3);
      if (pa > 0) add('partners', UI.partnersPanel({ n: prog(t, sh.partners, sh.partners + .9) }), { alpha: pa, pos: lr([5.4, .18, .02], PNL.partners.pos, pa) });
      const ra = ep(t, sh.local - .95, sh.local - .45, E.out3);
      if (ra > 0) add('route', UI.routePanel({ local: prog(t, sh.local - .3, sh.local + 1), globe: ep(t, sh.intl - .45, sh.intl + .15, E.io3), intl: prog(t, sh.intl, sh.intl + .9) }), { alpha: ra, pos: lr([5.43, -.36, -.02], PNL.route.pos, ra) });
      for (let i = n0; i < P.length; i++) P[i].alpha *= tour;
    }
    // S10: back out through the carousel; each part comes round to the front as it is named; all light; they fold into one
    if (t >= s10.pull[0]) {
      const st = s10.stops; let th = 0;
      for (let i = 1; i < 5; i++) th -= 72 * E.io4(prog(t, st[i] - .32, st[i] + .08));
      th -= 360 * E.io3(prog(t, s10.together[0] - .1, s10.collapse[0] + .35)) * .2;
      const a = ep(t, s10.pull[0] + .42, s10.pull[1] + .2), cu = ep(t, s10.collapse[0], s10.collapse[1] - .2, E.in3), sp = {};
      C5.forEach(([key], i) => {
        const lit = t >= st[i] - .05 ? pop(t, st[i] - .05, 16, .5) : 0, all = bump(t - s10.together[0] - i * .07, 10, .2, 3), keep = t >= s10.together[0] ? ep(t, s10.together[0], s10.together[0] + .3) : 0;
        const ang = (i * 72 + th) * Math.PI / 180, pos = [RS.c[0] + Math.sin(ang) * RS.R * 1.05, RS.c[1] + (1 - (Math.cos(ang) + 1) / 2) * .12, RS.c[2] + Math.cos(ang) * RS.R];
        sp[key] = { pos: lr(pos, [RS.c[0], RS.c[1] + .03, RS.c[2] + RS.R * .4], E.in2(cu)), scale: (1 + .07 * Math.max(0, 1 - Math.abs(lit - 1) * 3) + .05 * all) * Math.max(.001, 1 - cu * .92),
          alpha: 1 - clamp((cu - .75) / .25), glow: Math.max(t < st[i] + .9 ? clamp(lit) * (1 - prog(t, st[i] + .5, st[i] + .9)) : 0, keep) * .85 * (1 - cu) };
      });
      carousel(P, RS, th, a, sp);
    }
    S3D.panels(ctx, { cam: camAtT(t), panels: P });
  }
  const TILE = [460, 850, 160, 160];
  function drawPlatform(ctx, t) {
    const s8 = T.s8; if (t < s8.through[0] + .25 || t > s10.collapse[1] + .4) return;
    platform(ctx, t);
    // through the alert: white, then the space opens
    const ta = 1 - ep(t, s8.through[1] - .05, s8.through[1] + .5, E.out2);
    if (ta > 0) { ctx.fillStyle = `rgba(246,247,251,${ta.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    // the five fold into the Selmo tile
    const cu = ep(t, s10.collapse[0] + .3, s10.collapse[1] + .1, E.out3);
    if (cu > 0) {
      const p = pop(t, s10.collapse[0] + .35, 12, .55), s = Math.max(0, p);
      ctx.save(); ctx.translate(TILE[0] + 80, TILE[1] + 80); ctx.scale(s, s); ctx.drawImage(A.logo, -80, -80, 160, 160); ctx.restore();
    }
  }

  // ---------------------------------------------------------------- S11: the day the busywork used to fill (v3)
  const DC = [72, 520, 936, 712], HOURS = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM'], ICON = [112, 552, 64, 64];
  const BLK = [
    { t: 'Replying to customer chats', y: 676, h: 188, pill: 'Amaka · customer chats', av: 1 },
    { t: 'Checking stock', y: 876, h: 88, pill: 'Selmo · inventory' },
    { t: 'Arranging deliveries', y: 976, h: 88, pill: 'Selmo · delivery' },
  ];
  const NEW = ['bag-bucket', 'bag-mini', 'bag-shopper'];
  function drawDay(ctx, t) {
    const s = T.s11; if (t < s.dayIn[0] || t > s.out[1] + .02) return;
    const ui = E.io4(prog(t, s.dayIn[0], s.dayIn[1])), uo = E.io4(prog(t, s.out[0], s.out[1]));
    const R = lr(lr(TILE, DC, ui), TILE, uo), rad = lerp(160 * .19, 44, ui * (1 - uo));
    const icon = uo > 0 ? lr(ICON, TILE, uo) : lr(TILE, ICON, ui);
    const push = 1 + .03 * ep(t, s.dayIn[1], s.out[0], E.sine) * (1 - uo);
    ctx.save(); ctx.translate(540, 880); ctx.scale(push, push); ctx.translate(-540, -880);
    shadow(ctx, 1); fillRR(ctx, ...R, rad, mix(C.l, '#fff', clamp(ui * 1.8) * (1 - clamp(uo * 1.8)))); shadow(ctx, 0);
    ctx.beginPath(); ctx.roundRect(...R, rad); ctx.clip();
    const ca = clamp((ui - .55) / .45) * (1 - clamp(uo * 3));
    if (ca > 0) {
      ctx.save(); ctx.globalAlpha *= ca;
      text(ctx, 'Today', 200, 598, 40, { ls: 0 }); text(ctx, 'Nkem Studio', 960, 596, 24, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
      ctx.fillStyle = C.s2; ctx.fillRect(112, 640, 856, 2);
      HOURS.forEach((h, i) => { const y = 672 + i * 100; text(ctx, h, 112, y + 8, 20, { wt: 600, fill: C.s5, ls: 0 }); ctx.fillStyle = C.s1; ctx.fillRect(206, y, 762, 2); });
      BLK.forEach((b, i) => {
        const f = E.io4(prog(t, s.fold[i], s.fold[i] + .5)), y = lerp(b.y, 676 + i * 66, f), h = lerp(b.h, 56, f);
        fillRR(ctx, 222, y, 738, h, lerp(20, 28, f), mix(C.s1, C.ls, f));
        ctx.save(); ctx.beginPath(); ctx.rect(222, y, 738, h); ctx.clip();
        const oa = 1 - clamp(f * 2.5), na = clamp((f - .45) / .4);
        if (oa > 0) { ctx.save(); ctx.globalAlpha *= oa; text(ctx, b.t, 252, b.y + 52, 30); ctx.restore(); }
        if (na > 0) { ctx.save(); ctx.globalAlpha *= na; const cy = y + 28; if (b.av) avatar(ctx, 258, cy, 20); else ctx.drawImage(A.logo, 238, cy - 20, 40, 40); text(ctx, b.pill, 294, cy + 9, 24, { wt: 700, ls: 0 }); ctx.restore(); }
        ctx.restore();
      });
      const g = E.io4(prog(t, s.grow[0], s.grow[1]));
      if (g > 0) {
        const y = 876, h = 340 * g;
        fillRR(ctx, 222, y, 738, Math.max(h, 1), 28, C.l);
        ctx.save(); ctx.beginPath(); ctx.rect(222, y, 738, h); ctx.clip();
        const ta = ep(t, s.grow[0] + .25, s.grow[0] + .7);
        ctx.save(); ctx.globalAlpha *= ta;
        text(ctx, 'New collection', 254, y + 62 + (1 - ta) * 16, 36); text(ctx, 'Launch day', 254, y + 98 + (1 - ta) * 16, 24, { wt: 600, fill: C.m2, ls: 0 });
        ctx.restore();
        NEW.forEach((k2, i) => {
          const p = pop(t, s.items[i], 16, .6); if (p <= 0) return;
          const x = 254 + i * 232, ty = y + 132;
          ctx.save(); ctx.globalAlpha *= clamp(p * 2); ctx.translate(x + 105, ty + 90); ctx.scale(lerp(.7, 1, p), lerp(.7, 1, p)); ctx.translate(-(x + 105), -(ty + 90));
          fillRR(ctx, x, ty, 210, 180, 22, '#fff'); bag(ctx, k2, x + 105, ty + 164, 140, .6); ctx.restore();
        });
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.drawImage(A.logo, ...icon);
  }

  // ---------------------------------------------------------------- S12: sign up (navy), S13: Selmo (light)
  const TC = [TILE[0] + 80, TILE[1] + 80];
  function drawCTA(ctx, t) {
    const s = T.s12; if (t < s.in[0] || t > s.out[1] + .02) return;
    const ri = ep(t, s.in[0], s.in[1], E.in3), ro = ep(t, s.out[0], s.out[1], E.in3);
    // navy opens from the Selmo tile, and closes into the lockup's logo
    const LC = [316, 720];
    const c = lr(TC, LC, ro), R = lerp(lerp(60, 2300, ri), 0, ro);
    ctx.save(); ctx.beginPath(); ctx.arc(c[0], c[1], Math.max(0, R), 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H);
    // faint grid, so the navy has depth
    ctx.beginPath(); for (let x = 0; x < W; x += 72) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 54; y < H; y += 72) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.drawImage(A.logo, 492, 300, 96, 96);
    // the three lines, word by word as she says them
    for (const cd of T.subs.filter(z => z.cta)) {
      if (t < cd.t0 || t > cd.t1 + .25) continue;
      const out = ep(t, cd.t1, cd.t1 + .2, E.in3);
      cd.lines.forEach((ln, li) => {
        const str = ln.map(w => w.w).join(' '); setFont(ctx, 84, 800); const full = ctx.measureText(str).width; let x = 540 - full / 2;
        ln.forEach(w => {
          const e = ep(t, w.s - .1, w.s + .3, E.out3), ww = tw(ctx, w.w + ' ', 84);
          if (e > 0) { ctx.save(); ctx.globalAlpha = clamp(e * 1.6) * (1 - out); text(ctx, w.w, x, 610 + li * 96 + (1 - e) * 24 - out * 20, 84, { fill: /sign-up|AMAKA/.test(w.w) ? C.l : '#fff' }); ctx.restore(); }
          x += ww;
        });
      });
    }
    // secondary: comment AMAKA (she says it; this stays as a reminder until the logo)
    if (s.showComment) {
      const ca = ep(t, s.comment, s.comment + .45);
      if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; rich(ctx, 'or comment *AMAKA* to get started', 540, 960 + (1 - ca) * 16, 36, { an: 'center', wt: 600, fill: C.s7, hb: C.l, hf: C.m }); ctx.restore(); }
    }
    // the sign-up button is below the video: point to it, inside the safe area
    const pp = pop(t, s.pill, 14, .55);
    if (pp > 0) {
      const bob = t > s.arrow ? 14 * Math.abs(Math.sin((t - s.arrow) * Math.PI * 1.6)) * Math.exp(-(t - s.arrow) * .4) : 0;
      ctx.save(); ctx.globalAlpha = clamp(pp * 2); ctx.translate(540, 1090); ctx.scale(lerp(.6, 1, pp), lerp(.6, 1, pp));
      fillRR(ctx, -170, -46, 340, 92, 46, C.l); text(ctx, 'Sign up', 0, 14, 40, { an: 'center', ls: 0 });
      ctx.translate(0, 98 + bob); ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 22); ctx.moveTo(-18, 6); ctx.lineTo(0, 24); ctx.lineTo(18, 6);
      ctx.strokeStyle = C.l; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawEnd(ctx, t) {
    const s = T.s13; if (t < s.logo - .1) return;
    const card = T.subs.find(c => c.lockup && c.lines.length === 2), l1 = card.lines[0][0].s, l2 = card.lines[1][0].s;
    const push = 1 + .025 * ep(t, s.logo, s.end, E.sine);
    ctx.save(); ctx.translate(540, 860); ctx.scale(push, push); ctx.translate(-540, -860);
    const lk = 1 + .045 * Math.sin(clamp((t - s.logo) / .32) * Math.PI);
    ctx.save(); ctx.translate(316, 720); ctx.scale(lk, lk); ctx.drawImage(A.logo, -80, -80, 160, 160); ctx.restore();
    const wsz = 140, wx = 424, wy = 768, wi = ep(t, s.logo + .05, s.logo + .55, E.xout);
    ctx.save(); ctx.beginPath(); ctx.rect(wx - 10, wy - wsz, 2000, wsz * 1.4); ctx.clip();
    ctx.globalAlpha = clamp(wi * 1.5); text(ctx, 'selmo', wx - 40 * (1 - wi), wy, wsz); ctx.restore();
    const line = (str, t0, y, hl) => { const e = ep(t, t0, t0 + .5); if (e <= 0) return; ctx.save(); ctx.globalAlpha = clamp(e * 1.5); rich(ctx, str, 540, y + (1 - e) * 26, 60, { an: 'center', hl: hl === undefined ? 1 : hl, hb: C.l, hf: C.m }); ctx.restore(); };
    line('Sell Better with', l1 - .1, 930);
    line('Full Business *Automation.*', l2 - .1, 1008, ep(t, s.hl, s.hl + .45, E.io3));
    const ua = ep(t, s.url, s.url + .6);
    if (ua > 0) { ctx.save(); ctx.globalAlpha = ua; text(ctx, 'useselmo.com', 540, 1112 + (1 - ua) * 14, 32, { an: 'center', wt: 700, fill: C.s6, ls: 0 }); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- subtitles: the script, word by word as it is spoken
  function inkAt(t) {      // 1 = white words (night), 0 = navy (day)
    const s3 = T.s3, s4 = T.s4, s7 = T.s7;
    if (t < s3.whipIn[0]) return 1;
    if (t < s3.whipIn[1] + .2) return 1 - ep(t, s3.whipIn[0], s3.whipIn[1], E.io3);
    if (t < s4.whipBack[0]) return 0;
    if (t < s7.dawn[0]) return ep(t, s4.whipBack[0], s4.whipBack[1], E.io3);
    return 1 - ep(t, s7.dawn[0], s7.dawn[1], E.io3);
  }
  function subCard(ctx, t, c, size, lh, y0, out, fill, a) {
    setFont(ctx, size, 800); const sp = ctx.measureText(' ').width;
    c.lines.forEach((ln, li) => {
      const y = y0 + li * lh - out * 18;
      let x = 72; const pos = ln.map(w => { const p = [x, tw(ctx, w.w, size)]; x += p[1] + sp; return p; });
      const bars = [];
      for (let i = 0; i < ln.length;) {
        if (!ln[i].hl) { i++; continue; }
        let j = i; while (j + 1 < ln.length && ln[j + 1].hl) j++;
        const x0 = pos[i][0] - size * .1, x1 = pos[j][0] + pos[j][1] + size * .1, hl = ep(t, ln[i].s + .08, ln[j].e + .05, E.io3);
        if (hl > 0) { ctx.save(); ctx.globalAlpha = a * (1 - out); fillRR(ctx, x0, y - size * .84, (x1 - x0) * hl, size * 1.06, size * .1, C.ls); ctx.restore(); bars.push([x0, y - size * .84, (x1 - x0) * hl, size * 1.06]); }
        i = j + 1;
      }
      const words = (col, clip) => ln.forEach((w, wi) => {
        const e = ep(t, w.s - .1, w.s + .3, E.out3); if (e <= 0) return;
        ctx.save(); ctx.globalAlpha = a * (1 - out) * clamp(e * 1.6);
        if (clip) { ctx.beginPath(); bars.forEach(b => ctx.rect(...b)); ctx.clip(); }
        text(ctx, w.w, pos[wi][0], y + (1 - e) * 20, size, { fill: col }); ctx.restore();
      });
      if (bars.length && fill !== C.m) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); bars.forEach(b => ctx.rect(b[0] + b[2], b[1], -b[2], b[3])); ctx.clip('evenodd'); words(fill); ctx.restore(); words(C.m, 1); }
      else words(fill);
    });
  }
  function drawSubs(ctx, t) {
    for (const c of T.subs) {
      if (c.lockup || c.cta || t < c.t0 || t > c.t1 + .2) continue;
      const base = c.big ? 76 : 56; let size = base;
      const mw = Math.max(...c.lines.map(ln => tw(ctx, ln.map(w => w.w).join(' '), size))); if (mw > 936) size *= 936 / mw;
      const lh = (c.big ? 84 : 68) * size / base, y0 = c.big ? 360 : 372, out = ep(t, c.t1, c.t1 + .18, E.in3);
      const k = c.ink !== undefined ? c.ink : inkAt(t);
      // a soft scrim keeps white words readable over busy night shots
      if (k > 0) { ctx.save(); ctx.globalAlpha = k * .55 * (1 - out); const g = ctx.createLinearGradient(0, y0 - 140, 0, y0 + lh * c.lines.length + 40); g.addColorStop(0, 'rgba(6,12,36,0)'); g.addColorStop(.35, 'rgba(6,12,36,.8)'); g.addColorStop(.75, 'rgba(6,12,36,.8)'); g.addColorStop(1, 'rgba(6,12,36,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0 - 140, W, lh * c.lines.length + 180); ctx.restore(); }
      if (k < 1) subCard(ctx, t, c, size, lh, y0, out, C.m, 1 - k);
      if (k > 0) subCard(ctx, t, c, size, lh, y0, out, '#ffffff', k);
    }
  }

  // ---------------------------------------------------------------- frame
  function draw(ctx, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; shadow(ctx, 0);
    const s1 = T.s1, s3 = T.s3, s4 = T.s4, s5 = T.s5, sb = T.s5b, s6 = T.s6, s7 = T.s7, s8 = T.s8;
    ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H);
    if (t < CITY[0] + .3) drawS1(ctx, t);
    if (t >= CITY[0] && t < BED0 + .1) { if (t < CITY[0] + .3) { ctx.save(); ctx.globalAlpha = ep(t, CITY[0], CITY[0] + .3); drawCity(ctx, t); ctx.restore(); } else drawCity(ctx, t); }
    if (t >= BED0 - .05 && t < s3.whipIn[1]) {
      const u = wh(t, s3.whipIn);
      ctx.save(); ctx.globalAlpha = ep(t, BED0 - .05, BED0 + .15); drawBedNight(ctx, t, -1080 * u); ctx.restore();
    }
    if (t >= s3.whipIn[0] && t < s4.whipBack[1]) { ctx.save(); ctx.beginPath(); const x0 = t < s3.whipIn[1] ? 1080 * (1 - wh(t, s3.whipIn)) : 0, x1 = t >= s4.whipBack[0] ? -1080 * wh(t, s4.whipBack) : 0; ctx.rect(x0 + x1, 0, W, H); ctx.clip(); drawSeller(ctx, t); ctx.restore(); }
    if (t >= s4.whipBack[0] && t < s5.push[1] + .1) drawS4(ctx, t, t < s4.whipBack[1] ? 1080 * (1 - wh(t, s4.whipBack)) : 0);
    if (t >= s5.push[1] - .25 && t < sb.into[1] + .1) { ctx.save(); ctx.globalAlpha = (t < s5.push[1] + .1 ? ep(t, s5.push[1] - .25, s5.push[1] + .1) : 1) * (1 - ep(t, sb.into[1] - .34, sb.into[1] - .1, E.in2)); drawReveal(ctx, t); drawWhere(ctx, t); ctx.restore(); }
    if (t >= s6.cardIn - .1 && t < s7.out[1]) {
      const bg = t < sb.into[1] + .3 ? ep(t, s6.cardIn - .1, sb.into[1] + .3) : 1;
      if (t >= sb.into[1] + .3) { ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H); }
      else { ctx.save(); ctx.globalAlpha = bg * .9; ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    }
    if (t >= s7.out[0] && t < s8.through[1] + .1) { ctx.save(); ctx.globalAlpha = ep(t, s7.out[0], s7.out[1], E.io3); drawMorning(ctx, t); ctx.restore(); }
    drawChat(ctx, t);
    drawAlert(ctx, t);
    drawPlatform(ctx, t);
    if (t >= T.s11.dayIn[0] - .02 && t < T.s12.in[1] + .05) { if (t >= s10.collapse[1] + .4) ground(ctx, 0); drawDay(ctx, t); }
    if (t >= T.s12.out[0]) ground(ctx, 0);
    drawCTA(ctx, t);
    drawEnd(ctx, t);
    drawSubs(ctx, t);
  }
  // motion blur: frames in these windows average several sub-frames (fewer where 3D is drawn)
  const BL = [
    [[0, .3], 8], [[s1Fly()[0], s1Fly()[1]], 8], [T.s3.whipIn, 24], [T.s3.whips[0], 24], [T.s3.whips[1], 24], [T.s4.whipBack, 8], [[T.s5.push[0] + .15, T.s5.push[1]], 8],
    [[T.s3.pull[0], T.s3.pull[0] + .7], 16], [T.s5b.into, 6], [T.s8.through, 6],
    [T.s9.store.fly, 16], ...['inv', 'invoice', 'pay', 'ship'].map(k => [T.s9[k].fly, 8]), [[T.s10.pull[0], T.s10.pull[1] + .2], 16], [T.s10.collapse, 6],
  ].map(([w, n]) => [w[0] - .01, w[1] + .02, n]);
  function s1Fly() { return [T.s1.send + .2, T.s1.flyA + .2]; }
  const needsBlur = t => { for (const [a, b, n] of BL) if (t >= a && t <= b) return n; return 0; };
  return { init(a, am, pm) { A = a; AM = am; PM = pm; UI.init(a, pm); }, draw, needsBlur };
})();
