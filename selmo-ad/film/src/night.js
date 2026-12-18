/* The bedroom (midnight and 7 AM) as a layered illustration: wall + window (far), bed + sleeper (mid),
   nightstand + phone (near). Layers move with parallax and take their own focus blur, so the camera can
   push, drift and rack focus. Pure function of its parameters. Navy/lime palette, natural skin tone. */
const NIGHT = (() => {
  const W = 1080, H = 1920;
  const layers = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
  // night -> morning colour pairs
  const P = {
    wall0: ['#0B1437', '#dfe5f3'], wall1: ['#101b4a', '#c9d2ea'],
    sky0: ['#16225A', '#F1FCCF'], sky1: ['#2b3a78', '#ffffff'],
    shaft: ['rgba(120,140,220,.20)', 'rgba(255,255,240,.55)'],
    head: ['#16225A', '#9aa6cf'], bed: ['#131f55', '#b4bfdf'], bedTop: ['#1d2b6c', '#cfd7ee'],
    pillow: ['#6f7cab', '#f3f5fb'], pillowSh: ['#3b4782', '#c9d1e8'],
    duvet: ['#223172', '#aab7e3'], duvetHi: ['#3a4ea6', '#dfe6fb'], duvetSh: ['#141f55', '#8796c8'],
    satin: ['#a9bf6a', '#e2f5a6'], satinHi: ['#e8f7bc', '#ffffff'], satinSh: ['#5d6d34', '#b5c97a'],
    skin: ['#3e2418', '#6a3e28'], skinHi: ['#6b4330', '#8f5a3d'],
    stand: ['#17225c', '#9eaad3'], standTop: ['#25357c', '#c3cdea'], standFront: ['#0f1848', '#8592c2'],
    lamp: ['#2a376f', '#ffffff'], lampSh: ['#1a2560', '#d7dcec'],
  };
  const col = (k, d) => mix(P[k][0].startsWith('rgba') ? '#000000' : P[k][0], P[k][1].startsWith('rgba') ? '#000000' : P[k][1], d);
  const rgba = (k, d) => { const p = s => s.match(/[\d.]+/g).map(Number); const a = p(P[k][0]), b = p(P[k][1]); return `rgba(${a.map((v, i) => i < 3 ? Math.round(lerp(v, b[i], d)) : lerp(v, b[i], d).toFixed(3)).join(',')})`; };
  // seeded city lights for the window
  const LIGHTS = (() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 70 }, () => [r(), .45 + r() * .55, 3 + r() * 9, r() < .3]); })();

  function far(c, d) {
    c.fillStyle = (() => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col('wall0', d)); g.addColorStop(1, col('wall1', d)); return g; })();
    c.fillRect(-400, -400, W + 800, H + 800);
    // window with blinds, upper right
    const wx = 560, wy = 330, ww = 470, wh = 640;
    c.save(); rr(c, wx - 18, wy - 18, ww + 36, wh + 36, 10); c.fillStyle = col('head', d); c.fill();
    rr(c, wx, wy, ww, wh, 4); c.clip();
    const g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, col('sky0', d)); g.addColorStop(1, col('sky1', d)); c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
    // city lights (fade out in the morning)
    c.globalAlpha = 1 - d;
    for (const [x, y, r, lime] of LIGHTS) { circle(c, wx + x * ww, wy + y * wh, r, lime ? 'rgba(198,242,78,.85)' : 'rgba(241,252,207,.75)'); }
    c.globalAlpha = 1;
    // slats, slightly open
    for (let y = wy + 6; y < wy + wh; y += 22) { c.fillStyle = mix('#0e1840', '#e9edf7', d); c.fillRect(wx, y, ww, 9); c.fillStyle = mix('#24326f', '#ffffff', d); c.fillRect(wx, y + 9, ww, 2); }
    c.restore();
    // light from the window falling across the room (and the bed, drawn again on the mid layer)
    c.save(); c.globalCompositeOperation = 'lighter';
    c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx + ww, wy + wh); c.lineTo(wx + ww - 260, H); c.lineTo(wx - 520, H); c.closePath();
    const sg = c.createLinearGradient(0, wy + wh, 0, H); sg.addColorStop(0, rgba('shaft', d)); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fill();
    c.restore();
  }

  function mid(c, d, breathe) {
    // headboard
    rr(c, 40, 860, 1100, 230, 40); c.fillStyle = col('head', d); c.fill();
    // mattress + bed
    c.fillStyle = col('bed', d); c.fillRect(0, 1050, W + 100, 900);
    c.fillStyle = col('bedTop', d); c.fillRect(0, 1050, W + 100, 26);
    // pillow (her head is on it)
    c.beginPath(); c.moveTo(120, 1090); c.bezierCurveTo(110, 1000, 170, 968, 300, 972); c.bezierCurveTo(430, 968, 560, 975, 600, 1000);
    c.bezierCurveTo(640, 1030, 630, 1080, 600, 1100); c.bezierCurveTo(450, 1112, 250, 1112, 120, 1090); c.closePath();
    c.fillStyle = col('pillow', d); c.fill();
    c.save(); c.clip(); const pg = c.createLinearGradient(0, 970, 0, 1110); pg.addColorStop(0, 'rgba(255,255,255,.18)'); pg.addColorStop(1, col('pillowSh', d)); c.fillStyle = pg; c.fillRect(100, 960, 560, 160); c.restore();
    // the sleeper: on her side, back to us. Shoulder and hip under the duvet, breathing
    const b = breathe;
    // nape and shoulder skin just above the duvet edge
    c.beginPath(); c.moveTo(372, 1040); c.bezierCurveTo(400, 1010, 450, 1000, 500, 1010); c.lineTo(520, 1060); c.lineTo(380, 1070); c.closePath(); c.fillStyle = col('skin', d); c.fill();
    // head under the bonnet, sunk into the pillow
    c.save(); c.translate(378, 1004); c.rotate(-.12);
    c.beginPath(); c.ellipse(52, 40, 40, 34, .3, 0, Math.PI * 2); c.fillStyle = col('skin', d); c.fill();          // ear / jaw in shadow
    const bon = () => { c.beginPath(); c.moveTo(-104, 18); c.bezierCurveTo(-118, -60, -50, -104, 18, -98); c.bezierCurveTo(86, -92, 118, -44, 108, 10);
      c.bezierCurveTo(100, 36, 70, 30, 52, 16); c.bezierCurveTo(30, 6, 0, 28, -20, 44); c.bezierCurveTo(-60, 62, -96, 50, -104, 18); c.closePath(); };
    bon(); c.fillStyle = col('satin', d); c.fill();
    c.save(); bon(); c.clip();
    const bg = c.createRadialGradient(-30, -60, 8, 0, -10, 130); bg.addColorStop(0, col('satinHi', d)); bg.addColorStop(.5, col('satin', d)); bg.addColorStop(1, col('satinSh', d)); c.fillStyle = bg; c.fillRect(-130, -110, 260, 190);
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-90 + i * 30, 40); c.quadraticCurveTo(-60 + i * 26, -30, -30 + i * 22, -96); c.stroke(); }
    c.restore();
    c.beginPath(); c.moveTo(-100, 26); c.bezierCurveTo(-60, 58, -24, 50, 6, 30); c.bezierCurveTo(30, 12, 70, 24, 100, 16); c.strokeStyle = col('satinSh', d); c.lineWidth = 10; c.lineCap = 'round'; c.stroke();
    c.restore();
    // the pillow rises in front of her face
    c.beginPath(); c.moveTo(120, 1096); c.bezierCurveTo(200, 1040, 300, 1052, 360, 1080); c.bezierCurveTo(380, 1092, 380, 1106, 360, 1110); c.lineTo(120, 1110); c.closePath(); c.fillStyle = col('pillow', d); c.fill();
    // duvet: over the shoulder, down to the waist, over the hip, off the bed
    const sy = 978 - 6 * b;
    c.beginPath(); c.moveTo(330, 1120);
    c.bezierCurveTo(360, 1060, 420, 1050, 470, sy + 30);
    c.bezierCurveTo(520, sy - 6, 640, sy - 8, 700, sy + 30);
    c.bezierCurveTo(760, 1050, 800, 1060, 850, 1040);
    c.bezierCurveTo(910, 990, 1010, 990, 1060, 1030);
    c.bezierCurveTo(1100, 1060, 1120, 1100, 1140, 1120);
    c.lineTo(1140, 1700); c.lineTo(280, 1700); c.closePath();
    c.fillStyle = col('duvet', d); c.fill();
    c.save(); c.clip();
    const dg = c.createLinearGradient(0, 960, 0, 1320); dg.addColorStop(0, col('duvetHi', d)); dg.addColorStop(.35, col('duvet', d)); dg.addColorStop(1, col('duvetSh', d)); c.fillStyle = dg; c.fillRect(260, 940, 900, 800);
    // folds
    c.strokeStyle = col('duvetSh', d); c.lineWidth = 10; c.lineCap = 'round'; c.globalAlpha = .55;
    [[520, 1090, 640, 1180, 600, 1300], [760, 1100, 840, 1180, 900, 1320], [940, 1080, 980, 1150, 1060, 1210]].forEach(([a, b1, c1, d1, e, f]) => { c.beginPath(); c.moveTo(a, b1); c.quadraticCurveTo(c1, d1, e, f); c.stroke(); });
    c.globalAlpha = 1;
    // window light on the duvet: slatted
    c.globalCompositeOperation = 'lighter';
    c.filter = 'blur(10px)'; for (let i = 0; i < 5; i++) { c.beginPath(); const y = 1000 + i * 58; c.moveTo(520, y + 80); c.lineTo(1140, y - 30); c.lineTo(1140, y); c.lineTo(520, y + 110); c.closePath(); c.fillStyle = rgba('shaft', d); c.fill(); } c.filter = 'none';
    c.restore();
  }

  // phone lying on the nightstand: an affine "lying flat" projection of a 1:2.13 phone
  const PH = { cx: 236, cy: 1282, w: 150, h: 320, rot: -1.18, squash: .36 };
  function phoneMatrix() { const { cx, cy, rot, squash } = PH; return [cx, cy, rot, squash]; }
  function near(c, d, o) {
    // nightstand, bottom left, close to camera
    c.beginPath(); c.moveTo(-60, 1230); c.lineTo(470, 1230); c.lineTo(500, 1330); c.lineTo(-60, 1330); c.closePath(); c.fillStyle = col('standTop', d); c.fill();
    c.fillStyle = col('standFront', d); c.fillRect(-60, 1330, 560, 700);
    c.fillStyle = col('stand', d); c.fillRect(-60, 1326, 560, 8);
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(20, 1450, 420, 4);
    // lamp (off at night)
    c.beginPath(); c.moveTo(18, 1010); c.lineTo(150, 1010); c.lineTo(178, 1130); c.lineTo(-10, 1130); c.closePath(); c.fillStyle = col('lamp', d * .9 + .0); c.globalAlpha = .9; c.fill(); c.globalAlpha = 1;
    c.fillStyle = col('lampSh', d); c.fillRect(70, 1130, 26, 80); c.beginPath(); c.ellipse(83, 1236, 60, 14, 0, 0, Math.PI * 2); c.fill();
    // the phone
    const [cx, cy, rot, sq] = phoneMatrix();
    c.save(); c.translate(cx + (o.buzzX || 0), cy); c.scale(1, sq); c.rotate(rot + (o.buzzR || 0));
    c.save(); c.filter = 'blur(8px)'; fillRR(c, -PH.w / 2 + 8, -PH.h / 2 + 14, PH.w, PH.h, 26, 'rgba(0,0,0,.5)'); c.restore();
    fillRR(c, -PH.w / 2, -PH.h / 2, PH.w, PH.h, 24, '#121318');
    fillRR(c, -PH.w / 2 + 6, -PH.h / 2 + 6, PH.w - 12, PH.h - 12, 19, '#05070f');
    if (o.screen && o.on > 0) { c.globalAlpha = o.on; c.save(); rr(c, -PH.w / 2 + 6, -PH.h / 2 + 6, PH.w - 12, PH.h - 12, 19); c.clip(); c.drawImage(o.screen, -PH.w / 2 + 6, -PH.h / 2 + 6, PH.w - 12, PH.h - 12); c.restore(); c.globalAlpha = 1; }
    c.restore();
    // its light on the nightstand and the wall
    if (o.on > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = o.on * (1 - d * .8);
      const g = c.createRadialGradient(cx, cy, 10, cx, cy, 420); g.addColorStop(0, 'rgba(230,246,200,.35)'); g.addColorStop(1, 'rgba(230,246,200,0)'); c.fillStyle = g; c.fillRect(cx - 440, cy - 440, 880, 880);
      c.restore();
    }
  }
  // where the phone screen's centre sits in scene space (for overlays)
  const phoneCenter = () => [PH.cx, PH.cy];

  /* o: view [x,y,w,h]; cam {cx, cy, s} (scene point at the view centre, scale); dawn 0..1; focus 0 = phone sharp .. 1 = her;
        on, screen, buzz (s since buzz start or -1), breathe (s), alpha, shake */
  function draw(ctx, o) {
    const [vx, vy, vw, vh] = o.view || [0, 0, W, H], d = o.dawn || 0, cam = o.cam || { cx: 540, cy: 1100, s: 1 };
    const bz = o.buzz >= 0 && o.buzz < .9 ? (1 - o.buzz / .9) : 0;
    const op = { on: o.on || 0, screen: o.screen, buzzX: bz * 3.2 * Math.sin((o.buzz || 0) * 120), buzzR: bz * .012 * Math.sin((o.buzz || 0) * 97) };
    const br = .5 - .5 * Math.cos(2 * Math.PI * (o.breathe || 0) / 4.2);
    const f = o.focus || 0;
    const depth = [2.6, 1.45, 1], blurs = [lerp(9, 5, f), lerp(6, 0, f), lerp(0, 9, f)];
    const fns = [c => far(c, d), c => mid(c, d, br), c => near(c, d, op)];
    ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    for (let i = 0; i < 3; i++) {
      const L = layers[i], c = L.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      // parallax: nearer layers move and scale more with the camera
      const k = 1 / depth[i], s = 1 + (cam.s - 1) * (0.55 + 0.45 * k) * 1.0;
      const dx = (cam.cx - 540) * (0.4 + 0.6 * k), dy = (cam.cy - 1100) * (0.4 + 0.6 * k);
      c.setTransform(s, 0, 0, s, vw / 2 - (540 + dx) * s, vh / 2 - (1100 + dy) * s);
      fns[i](c);
      ctx.save(); if (blurs[i] > .4) ctx.filter = `blur(${blurs[i].toFixed(1)}px)`;
      ctx.drawImage(L, 0, 0, vw, vh, vx, vy, vw, vh); ctx.restore();
    }
    // night grade: a little vignette
    const g = ctx.createRadialGradient(vx + vw / 2, vy + vh / 2, vh * .25, vx + vw / 2, vy + vh / 2, vh * .8);
    g.addColorStop(0, 'rgba(5,10,30,0)'); g.addColorStop(1, `rgba(5,10,30,${(.55 * (1 - d * .8)).toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(vx, vy, vw, vh);
    ctx.restore();
  }
  // scene -> view mapping of the near layer (to pin 2D overlays on the phone)
  function nearToView(o, x, y) {
    const [vx, vy, vw, vh] = o.view || [0, 0, W, H], cam = o.cam || { cx: 540, cy: 1100, s: 1 };
    const s = 1 + (cam.s - 1), dx = cam.cx - 540, dy = cam.cy - 1100;
    return [vx + vw / 2 + (x - 540 - dx) * s, vy + vh / 2 + (y - 1100 - dy) * s];
  }
  return { draw, phoneCenter, nearToView, PH };
})();
