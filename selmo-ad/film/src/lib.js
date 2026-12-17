/* Drawing and motion helpers. Everything is a pure function of time: no state survives a frame. */
const C = {
  m: '#0B1437', m2: '#16225A', l: '#C6F24E', ls: '#F1FCCF', st: '#F6F7FB', s1: '#EEF0F6', s2: '#E1E5EF',
  s5: '#6B7590', s6: '#4D5670', s7: '#AEB6D0', kr: '#C99A6A', kr2: '#A97C4E', kr3: '#DDBA8F',
  bk: '#25262E', bk2: '#121318', tn: '#C8935C', tn2: '#94653A',
};
const FONT = '"Plus Jakarta Sans", "Noto Color Emoji"';

// ---------- math / easing ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  lin: u => u,
  in2: u => u * u, out2: u => 1 - (1 - u) * (1 - u),
  in3: u => u * u * u, out3: u => 1 - Math.pow(1 - u, 3),
  io3: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  io4: u => u < .5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2,
  io5: u => u < .5 ? 16 * Math.pow(u, 5) : 1 - Math.pow(-2 * u + 2, 5) / 2,
  xout: u => u >= 1 ? 1 : 1 - Math.pow(2, -10 * u),
  xin: u => u <= 0 ? 0 : Math.pow(2, 10 * u - 10),
  sine: u => .5 - .5 * Math.cos(Math.PI * u),
  back: (u, s = 1.4) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
};
// eased progress between a and b
const ep = (t, a, b, f = E.xout) => f(prog(t, a, b));
// critically damped settle from 0 to 1 starting at a (w = stiffness, 1/s)
const spring = (t, a, w = 16) => { if (t <= a) return 0; const d = t - a; return 1 - (1 + w * d) * Math.exp(-w * d); };
// under-damped (a little overshoot) for pops
const pop = (t, a, w = 18, z = .55) => {
  if (t <= a) return 0; const d = t - a, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * d) * (Math.cos(wd * d) + (z * w / wd) * Math.sin(wd * d));
};
const hex = c => { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; };
const mix = (a, b, u) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`; };

// ---------- canvas primitives ----------
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function fillRR(ctx, x, y, w, h, r, fill) { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
function shadow(ctx, on = 1, k = 1) {
  if (!on) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; return; }
  ctx.shadowColor = `rgba(11,20,55,${(.12 * on).toFixed(4)})`; ctx.shadowBlur = 40 * k; ctx.shadowOffsetY = 16 * k; ctx.shadowOffsetX = 0;
}
function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }

// ---------- text ----------
function setFont(ctx, size, wt = 800, ls) {
  ctx.font = `${wt} ${size}px ${FONT}`;
  ctx.letterSpacing = (ls === undefined ? -(size * .02) : ls).toFixed(2) + 'px';
}
function tw(ctx, s, size, wt = 800, ls) { setFont(ctx, size, wt, ls); return ctx.measureText(s).width; }
// Plain text
function text(ctx, s, x, y, size, o = {}) {
  setFont(ctx, size, o.wt || 800, o.ls);
  ctx.fillStyle = o.fill || C.m; ctx.textAlign = o.an || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
}
/* Rich line: segments wrapped in *...* get a highlighter bar (site-hero style).
   o.hl: 0..1 wipe of the bar, o.hb bar colour, o.hf text colour on the bar. Returns width. */
function rich(ctx, s, x, y, size, o = {}) {
  const wt = o.wt || 800, ls = o.ls === undefined ? -(size * .02) : o.ls;
  const segs = s.split('*').map((g, i) => ({ g, h: i % 2 === 1 })).filter(z => z.g.length);
  setFont(ctx, size, wt, ls);
  const ws = segs.map(z => ctx.measureText(z.g).width), W = ws.reduce((a, b) => a + b, 0);
  let cx = o.an === 'center' ? x - W / 2 : o.an === 'right' ? x - W : x;
  const hl = o.hl === undefined ? 1 : o.hl;
  segs.forEach((z, i) => {
    if (z.h && hl > 0) {
      const bx = cx - size * .1, bw = (ws[i] + size * .2) * hl;
      fillRR(ctx, bx, y - size * .84, bw, size * 1.06, size * .1, o.hb || C.ls);
    }
    cx += ws[i];
  });
  cx = o.an === 'center' ? x - W / 2 : o.an === 'right' ? x - W : x;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  segs.forEach((z, i) => {
    ctx.fillStyle = z.h && hl > .5 ? (o.hf || C.m) : (o.fill || C.m);
    ctx.fillText(z.g, cx, y);
    cx += ws[i];
  });
  return W;
}
/* Caption block (two lines in the caption slot). Lines rise in with a stagger, the highlighter
   wipes after the line lands, the block lifts out. */
function caption(ctx, t, lines, tin, tout, o = {}) {
  if (t < tin || t > tout + .4) return;
  const x = o.x || 72, y = o.y || 360, size = o.size || 76, lh = o.lh || 84;
  const out = ep(t, tout, tout + .32, E.in3);
  lines.forEach((ln, i) => {
    const a = tin + i * .09;
    const e = ep(t, a, a + .55);
    if (e <= 0) return;
    const hl = ep(t, a + .28, a + .62, E.io3);
    ctx.save();
    const base = clamp(e * 1.4) * (1 - out) * (o.alpha === undefined ? 1 : o.alpha);
    const yy = y + i * lh + (1 - e) * 36 - out * 22;
    if (o.k === undefined) { ctx.globalAlpha = base; rich(ctx, ln, x, yy, size, { fill: o.fill, hl, hb: o.hb, hf: o.hf, an: o.an }); }
    else {   // swap text colour as the ground darkens (alpha crossfade, never a grey-on-grey mix)
      if (o.k < 1) { ctx.globalAlpha = base * (1 - o.k); rich(ctx, ln, x, yy, size, { fill: C.m, hl, an: o.an }); }
      if (o.k > 0) { ctx.globalAlpha = base * o.k; rich(ctx, ln, x, yy, size, { fill: '#ffffff', hl, an: o.an }); }
    }
    ctx.restore();
  });
}

// ---------- props (vector, from the approved storyboard) ----------
function tote(ctx, cx, by, s, c, d) {
  const X = v => cx + v * s, Y = v => by - s + v * s;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, by + s * .02, s * .56, s * .05, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(11,20,55,.14)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(X(-.2), Y(.34)); ctx.bezierCurveTo(X(-.2), Y(-.04), X(.2), Y(-.04), X(.2), Y(.34));
  ctx.strokeStyle = d; ctx.lineWidth = s * .055; ctx.lineCap = 'round'; ctx.stroke();
  const body = () => { ctx.beginPath(); ctx.moveTo(X(-.42), Y(.32)); ctx.lineTo(X(.42), Y(.32)); ctx.lineTo(X(.5), Y(.95)); ctx.quadraticCurveTo(X(.5), Y(1), X(.45), Y(1)); ctx.lineTo(X(-.45), Y(1)); ctx.quadraticCurveTo(X(-.5), Y(1), X(-.5), Y(.95)); ctx.closePath(); };
  body(); ctx.fillStyle = c; ctx.fill();
  ctx.globalAlpha = .5; ctx.beginPath(); ctx.moveTo(X(.16), Y(.32)); ctx.lineTo(X(.42), Y(.32)); ctx.lineTo(X(.5), Y(.95)); ctx.quadraticCurveTo(X(.5), Y(1), X(.45), Y(1)); ctx.lineTo(X(.22), Y(1)); ctx.closePath(); ctx.fillStyle = d; ctx.fill();
  ctx.globalAlpha = .7; ctx.beginPath(); ctx.moveTo(X(-.42), Y(.32)); ctx.lineTo(X(.42), Y(.32)); ctx.lineTo(X(.43), Y(.38)); ctx.lineTo(X(-.43), Y(.38)); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = .2; ctx.beginPath(); ctx.moveTo(X(-.4), Y(.42)); ctx.lineTo(X(-.47), Y(.92)); ctx.strokeStyle = '#fff'; ctx.lineWidth = s * .012; ctx.stroke();
  ctx.restore();
}
