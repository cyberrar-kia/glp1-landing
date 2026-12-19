/* Selmo · Advert 02. Every frame is drawn from t alone; every time comes from timeline.js (the narration's words).
   People are flat 2D cartoon illustrations (assets/cartoon, assets/clips); the Selmo storefront and dashboard are
   the real templates (assets/ui, rendered from ui/*.html); the other phone screens are neutral (src/ui.js). */
const FILM = (() => {
  const T = TL, W = 1080, H = 1920;
  let A = null, M = null, AS = null;
  const bump = (d, up = 8, hold = .3, down = 2.4) => d <= 0 ? 0 : (1 - Math.exp(-d * up)) * Math.exp(-Math.max(0, d - hold) * down);
  const DASH_BG = '#F6F7FB', LIGHT = '#f3f4f9';

  // ---------------------------------------------------------------- camera over a still / clip frame
  /* The image covers the frame; the point (fx, fy) of the 768-wide reference space sits at screen (sx, sy), zoom z.
     Clamped so the image always covers the frame unless o.free. Returns {k, map(x, y) -> screen}. */
  function coverXf(im, fx, fy, z = 1, o = {}) {
    const u = im.width / 768, k0 = Math.max(W / im.width, H / im.height), k = k0 * z;
    const sx = o.sx === undefined ? 540 : o.sx, sy = o.sy === undefined ? 960 : o.sy;
    let x0 = sx - fx * u * k, y0 = sy - fy * u * k;
    if (!o.free) { x0 = clamp(x0, W - im.width * k, 0); y0 = clamp(y0, H - im.height * k, 0); }
    return { k: k * u, x0, y0, w: im.width * k, h: im.height * k, map: (x, y) => [x0 + x * u * k, y0 + y * u * k] };
  }
  function cover(ctx, im, fx, fy, z = 1, o = {}) {
    const X = coverXf(im, fx, fy, z, o);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, X.x0, X.y0, X.w, X.h);
    return X;
  }
  // the focus point that puts the image's top-left at (x0, y0) for zoom z (so a framing never jumps when free)
  const rest = (im, z, x0, y0) => { const k = Math.max(W / im.width, H / im.height) * z * im.width / 768; return { fx: (540 - x0) / k, fy: (960 - y0) / k, z }; };
  const k0of = im => Math.max(W / im.width, H / im.height) * im.width / 768;   // screen px per reference px at z = 1
  const clipFrame = (name, ct) => { const c = AS.clips[name]; return A.clip(name, clamp(Math.floor(ct * c.fps), 0, c.n - 1)); };
  const lz = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));          // zoom interpolates in log space

  function navy(ctx, o = {}) {
    ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H);
    const gy = o.gy || 760, g = ctx.createRadialGradient(540, gy, 40, 540, gy, 1100);
    g.addColorStop(0, 'rgba(40,58,140,.55)'); g.addColorStop(1, 'rgba(11,20,55,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); const ox = o.gx || 0;
    for (let x = ((ox % 72) + 72) % 72; x < W; x += 72) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 54; y < H; y += 72) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  function veil(ctx, col, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // a lime ring that draws itself around a rect
  function ringRect(ctx, x, y, w, h, r, u, a = 1) {
    if (u <= 0 || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; rr(ctx, x - 6, y - 6, w + 12, h + 12, r + 6);
    const per = 2 * (w + h + 24); ctx.setLineDash([per * clamp(u), per]); ctx.strokeStyle = C.l; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  function arrowDown(ctx, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * .9); ctx.moveTo(-s * .62, s * .3); ctx.lineTo(0, s * .95); ctx.lineTo(s * .62, s * .3);
    ctx.strokeStyle = col; ctx.lineWidth = s * .26; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }
  // "< 5 MIN" timer badge: ring progress p; done -> lime check
  function timerChip(ctx, x, y, r, p, a, done = 0) {
    if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a;
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; circle(ctx, x, y, r + 14, '#fff'); ctx.restore();
    ctx.lineWidth = r * .2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = C.s1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p)); ctx.strokeStyle = C.m; ctx.stroke();
    if (done < 1) {
      ctx.save(); ctx.globalAlpha *= 1 - done; const ang = -Math.PI / 2 + Math.PI * 2 * clamp(p);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r * .55, y + Math.sin(ang) * r * .55); ctx.moveTo(x, y); ctx.lineTo(x, y - r * .42);
      ctx.strokeStyle = C.m; ctx.lineWidth = r * .12; ctx.stroke(); circle(ctx, x, y, r * .09, C.m); ctx.restore();
    }
    if (done > 0) { ctx.save(); ctx.globalAlpha *= clamp(done); const s = lerp(.5, 1, done); ctx.translate(x, y); ctx.scale(s, s); UI.check(ctx, 0, 0, r * .66, C.l, C.m); ctx.restore(); }
    fillRR(ctx, x - 78, y + r + 24, 156, 46, 23, C.m); text(ctx, '< 5 MIN', x, y + r + 56, 25, { an: 'center', fill: C.l, ls: .5 });
    ctx.restore();
  }

  // ---------------------------------------------------------------- the real dashboard, placed in screen space
  /* v: {s: screen px per CSS px, ax, ay: the CSS point that sits at screen (sx, sy)} or {k, x0, y0}.
     st.full: the captured render with its figures; otherwise the empty capture with figures counted up here. */
  const DX = { c1: 0, c2: 0, c3: 0, c4: 0, rev: 0 }, DY = { c1: .5, c2: .5, c3: .5, c4: .5, rev: .5 };   // sub-pixel fit to the capture (QC'd)
  const dashXf = v => ({ k: v.s, x0: v.sx - v.ax * v.s, y0: v.sy - v.ay * v.s });
  const dashRect = (X, r) => [X.x0 + r[0] * X.k, X.y0 + r[1] * X.k, r[2] * X.k, r[3] * X.k];
  function dashDraw(ctx, v, st = {}) {
    const D = M.dash, X = v.k ? v : dashXf(v), im = st.full ? (st.norow ? A.dashNoRow : A.dashFull) : A.dashBase;
    if (!st.noFill) { ctx.fillStyle = DASH_BG; ctx.fillRect(0, 0, W, H); }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, X.x0, X.y0, D.w * X.k, D.h * X.k);
    if (!st.full) {
      const cnt = st.count === undefined ? 1 : st.count;
      const num = (str, u) => { const n = +str.replace(/\.00$/, '').replace(/[^0-9]/g, ''); const v0 = Math.round(n * E.out3(clamp(u))); return (str.startsWith('₦') ? '₦' : '') + v0.toLocaleString('en-US') + (str.endsWith('.00') ? '.00' : ''); };
      ['c1', 'c2', 'c3', 'c4', 'rev'].forEach((id, i) => {
        const o = D.vals[id], r = o.r, f = o.f, u = clamp(cnt * 1.25 - i * .06);
        ctx.save(); ctx.font = `${f.wt} ${f.size * X.k}px ${FONT}`; ctx.letterSpacing = '0px';
        ctx.fillStyle = f.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
        const y = X.y0 + (r[1] + f.size * 1.008 + (r[3] - f.size * 1.215) / 2 + DY[id]) * X.k, ls = (parseFloat(f.ls) || 0) * X.k;
        let x = X.x0 + (r[0] + DX[id]) * X.k;
        if (id === 'rev') { ctx.letterSpacing = ls + 'px'; ctx.fillText(num(o.text, u), x, y); }
        else for (const chr of num(o.text, u)) {       // tabular figures, as the page sets them (font-feature-settings: 'tnum')
          const w = ctx.measureText(chr).width, tab = /[0-9]/.test(chr) ? A.tnum * f.size * X.k : 0;
          ctx.fillText(chr, tab ? x + (tab - w) / 2 : x, y); x += (tab || w) + ls;
        }
        ctx.restore();
      });
      const ch = D.chart, cr = ch.r, ck = Math.min(cr[2] / ch.vb[0], cr[3] / ch.vb[1]);
      const lx = X.x0 + (cr[0] + (cr[2] - ch.vb[0] * ck) / 2) * X.k, ly = X.y0 + (cr[1] + (cr[3] - ch.vb[1] * ck) / 2) * X.k, kk = ck * X.k;
      const ln = clamp(st.line === undefined ? 1 : st.line);
      if (ln > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(lx - 10, ly - 20, ch.vb[0] * ln * kk + 10, ch.vb[1] * kk + 40); ctx.clip();
        ctx.translate(lx, ly); ctx.scale(kk, kk);
        const g = ctx.createLinearGradient(0, 20, 0, 168); g.addColorStop(0, 'rgba(79,107,255,.16)'); g.addColorStop(1, 'rgba(79,107,255,0)');
        ctx.fillStyle = g; ctx.fill(new Path2D(ch.area));
        ctx.strokeStyle = '#4f6bff'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke(new Path2D(ch.d));
        ctx.restore();
        if (ln > .98) { const [dx, dy] = ch.dot; circle(ctx, lx + dx * kk, ly + dy * kk, 6.2 * kk, '#fff'); circle(ctx, lx + dx * kk, ly + dy * kk, 4.2 * kk, '#4f6bff'); }
      }
    }
    return X;
  }
  // the dashboard on the cartoon laptop's screen (fit to the screen's width; page colour below)
  function laptopScreen(ctx, map, st = {}) {
    const q = AS.screens.laptop, [x0, y0] = map(q.tl[0], q.tl[1]), [x1, y1] = map(q.br[0] + 1, q.br[1] + 1);
    const s = (x1 - x0) / M.dash.w, rect = [x0, y0, x1 - x0, y1 - y0];
    ctx.save(); ctx.beginPath(); ctx.rect(...rect); ctx.clip();
    ctx.fillStyle = DASH_BG; ctx.fillRect(...rect);
    const X = dashDraw(ctx, { k: s, x0, y0 }, Object.assign({ noFill: 1 }, st));
    if (st.extra) st.extra(X);
    const wh = st.white === undefined ? 0 : st.white; if (wh > 0) { ctx.fillStyle = `rgba(255,255,255,${wh.toFixed(3)})`; ctx.fillRect(...rect); }
    ctx.restore();
    return { X, rect, s };
  }
  function demoLabel(ctx, t, a, b) {
    const u = ep(t, a, a + .4) * (1 - ep(t, b - .25, b)); if (u <= 0) return;
    ctx.save(); ctx.globalAlpha = u; setFont(ctx, 24, 700, .2); const w = ctx.measureText('Demo figures · illustration').width + 40;
    fillRR(ctx, 72, 1036, w, 48, 24, 'rgba(11,20,55,.8)'); text(ctx, 'Demo figures · illustration', 92, 1068, 24, { wt: 700, fill: '#fff', ls: .2 }); ctx.restore();
  }

  // ---------------------------------------------------------------- shared phone placement
  const PHN = { cx: 540, cy: 905, sw: 600 };            // the UI phone in S2-S4 (screen 600 x 1299, top at y 255)
  const Y_TC = 580;                                     // store scroll that puts the Top Collection cards mid-screen
  const CARD_KEYS = ['black', 'tan', 'brown', 'indigo'];

  // ---------------------------------------------------------------- S1 · hook
  const HOOK_PHONE = [386, 858];
  function drawS1(ctx, t) {
    const s = T.s1;
    if (t < s.through[1]) {
      const im = A.cartoon.hook_shop, u = prog(t, 0, s.through[1]);
      const z = lerp(1.0, 1.75, E.in3(prog(t, 0, s.push[1]))) * lerp(1, 2.3, E.in3(prog(t, s.through[0], s.through[1])));
      const hit = 1 + .05 * Math.exp(-t * 9);
      ctx.save(); ctx.translate(540, 960); ctx.scale(hit, hit); ctx.translate(-540, -960);
      cover(ctx, im, lerp(400, HOOK_PHONE[0], u), lerp(700, HOOK_PHONE[1], E.in2(u)), z);
      ctx.restore();
      veil(ctx, C.m, ep(t, s.through[0] + .1, s.through[1], E.in2));
      return;
    }
    navy(ctx);
    const inn = ep(t, s.through[1] - .05, s.through[1] + .45, E.xout);
    const fillU = prog(t, s.fill[0], s.fill[1]);
    const mv = ep(t, s.fill[0] - .1, s.fill[0] + .55, E.io3);           // the frame moves to centre, her profile leaves
    const pa = clamp(inn * 1.5) * (1 - mv);                             // her social profile: product photos, "DM to order"
    if (pa > 0) UI.phone(ctx, 320 - mv * 520, 990 + (1 - inn) * 120, 420 * lerp(.85, 1, inn), c => UI.profile(c, { grid: ep(t, s.through[1], s.through[1] + .6) }), { a: pa, tilt: -.05 * (1 - mv), key: 'prof' });
    const fa = ep(t, s.empty, s.empty + .35);                           // the empty website frame, then the store inside it
    if (fa > 0) {
      const cx = lerp(760, 540, mv), cy = lerp(980, 1040, mv), w = lerp(400, 440, mv), h = w * UI.PH / UI.PW;
      ctx.save(); ctx.globalAlpha = fa;
      if (fillU > 0) {
        const sy = 260 * E.io3(prog(t, s.fill[0] + 1.1, s.fill[1]));
        UI.phone(ctx, cx, cy, w, c => {
          const top = UI.store(c, sy, { tk: t, tm: '2:13' }), m = M.store;
          const hide = (r, u) => { if (u >= 1) return; const [x, y, ww, hh] = UI.storeRect(r, sy, top); c.save(); c.globalAlpha = 1 - clamp(u); fillRR(c, x, y, ww, hh, 14, '#e6e9f1'); c.restore(); };
          hide([0, m.ticker[1], 412, m.ticker[3] + m.hero[3]], ep(t, s.fill[0], s.fill[0] + .45));
          hide([16, m.sec[1] + 14, 220, m.sec[3] - 28], ep(t, s.fill[0] + .3, s.fill[0] + .6));
          CARD_KEYS.forEach((k, i) => { const a = s.fill[0] + .45 + i * .3; hide(m.cards[k].card, ep(t, a, a + .3)); });
        }, { key: 'fill', a: ep(t, s.fill[0], s.fill[0] + .25) });
      }
      const da = 1 - ep(t, s.fill[0], s.fill[0] + .3);
      if (da > 0) {                     // dashed outline, an empty address bar with a blinking caret
        ctx.save(); ctx.globalAlpha *= da;
        rr(ctx, cx - w / 2, cy - h / 2, w, h, 44); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
        ctx.setLineDash([22, 16]); ctx.lineDashOffset = -t * 40; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
        fillRR(ctx, cx - w / 2 + 30, cy - h / 2 + 34, w - 60, 52, 26, 'rgba(255,255,255,.1)');
        if (Math.floor(t * 2.4) % 2 === 0) { ctx.fillStyle = C.l; ctx.fillRect(cx - w / 2 + 58, cy - h / 2 + 46, 4, 28); }
        [0, 1, 2].forEach(i => fillRR(ctx, cx - w / 2 + 40, cy - h / 2 + 140 + i * 70, (w - 80) * [1, .72, .5][i], 34, 10, 'rgba(255,255,255,.07)'));
        ctx.restore();
      }
      ctx.restore();
      const ta = ep(t, s.timer - .1, s.timer + .3, E.back) * (1 - ep(t, s.out[0], s.out[0] + .2));
      timerChip(ctx, cx + w / 2 - 6, cy - h / 2 + 34, 48, prog(t, s.timer, s.out[0]) * .82, clamp(ta));
    }
    const fr = pop(t, s.free, 16, .5);                                  // FREE, with its condition beneath
    if (fr > 0) {
      ctx.save(); ctx.translate(540, 400); const sc = lerp(.4, 1, fr); ctx.scale(sc, sc); ctx.rotate(-.04 * (1 - clamp(fr)));
      setFont(ctx, 120, 800, -2); const fw = ctx.measureText('FREE').width;
      fillRR(ctx, -fw / 2 - 34, -98, fw + 68, 134, 30, C.l); text(ctx, 'FREE', 0, 10, 120, { an: 'center', ls: -2 });
      ctx.restore();
      const la = ep(t, s.free + .15, s.free + .55);
      if (la > 0) { ctx.save(); ctx.globalAlpha = la; text(ctx, 'Get 2 days of free access when you sign up.', 540, 516 + (1 - la) * 12, 34, { an: 'center', wt: 600, fill: '#fff', ls: 0 }); ctx.restore(); }
    }
  }

  // ---------------------------------------------------------------- S2 · the shop; a customer's DM
  function dmBubble(ctx, x0, y0, x1, y1, sc) {
    // covers the area of the face clip where the video model drew its own pop-up (from clip time 1.29 s)
    const x = x0 - 30, y = y0 - 26, w = Math.max(400, x1 - x0 + 60), h = y1 - y0 + 52;
    ctx.save(); ctx.translate(x + 40, y + h); ctx.scale(sc, sc); ctx.translate(-(x + 40), -(y + h));
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    rr(ctx, x, y, w, h, 34); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 46, y + h - 2); ctx.lineTo(x + 30, y + h + 26); ctx.lineTo(x + 82, y + h - 2); ctx.fill(); ctx.restore();
    const cy = y + h / 2; fillRR(ctx, x + 22, cy - 34, 68, 68, 20, C.m);
    ctx.save(); ctx.translate(x + 56, cy); ctx.beginPath(); ctx.roundRect(-17, -14, 34, 25, 9); ctx.moveTo(-8, 11); ctx.lineTo(-12, 19); ctx.lineTo(2, 11); ctx.fillStyle = C.l; ctx.fill(); ctx.restore();
    text(ctx, 'New message', x + 108, cy + 11, 31, { wt: 800, ls: -.4 });
    circle(ctx, x + w - 34, cy, 13, C.l);
    ctx.restore();
  }
  function drawS2(ctx, t) {
    const s = T.s2, ct = t - s.clip0, im = clipFrame('face_fall', ct);
    const iu = ep(t, s.into[0], s.into[1], E.in3), ip = E.in2(prog(t, s.into[0], s.into[1]));
    const z = lerp(1.0, 1.06, ep(t, T.s1.out[0], s.into[0], E.sine)) * lerp(1, 2.5, iu);
    const X = cover(ctx, im, lerp(384, 300, ip), lerp(700, 1110, ip), z);
    if (ct >= 1.0) {
      const U = AS.popupUnion, u = im.width / 768, [x0, y0] = X.map(U[0] / u, U[1] / u), [x1, y1] = X.map(U[2] / u, U[3] / u);
      dmBubble(ctx, x0, y0, x1, y1, lerp(.55, 1, ep(ct, 1.0, 1.12, E.out3)));
    }
    const na = pop(t, s.notif, 15, .62);                                // the same message as a notification, where it can be read
    if (na > 0) UI.notif(ctx, 72, lerp(170, 292, clamp(na)), 936, { title: 'Kemi', body: 'Hi, is this bag available?', when: 'now', a: clamp(na * 2) });
    veil(ctx, '#fff', ep(t, s.into[0] + .15, s.into[1], E.in2));
  }

  // ---------------------------------------------------------------- S2-S3 · the thread, the gallery, photos into the store
  const MSGS = ['Hi, is this bag available?', 'Can I see more pictures?', 'How much?', 'Any other colours?'];
  const REPLIES = { 0: 'Yes, it is! 😊', 2: '₦35,000', 3: 'Black, tan and brown' };   // her answers in the thread
  const SENT = [0, 1, 2, 3, 4, 5];                     // gallery indices, in the order they are sent
  const SHEET_Y = 340;
  function dmItems(t) {
    const s2 = T.s2, s3 = T.s3, items = [];
    MSGS.forEach((m, i) => {
      items.push({ k: 'in', text: m, a: ep(t, s2.msgs[i], s2.msgs[i] + .35, E.out2) });
      if (REPLIES[i]) { const r = s2.msgs[i] + (i === 3 ? .45 : .5); items.push({ k: 'out', text: REPLIES[i], a: ep(t, r, r + .3, E.out2) }); }
    });
    SENT.forEach((g, i) => { const land = s2.sends[i] + .32; items.push({ k: 'img', img: UI.GAL[g], a: ep(t, land - .3, land, E.io3), hide: t < land, sending: prog(t, land, land + .28) }); });
    items.push({ k: 'typing', a: t >= s3.typing[0] && t < s3.reply ? ep(t, s3.typing[0], s3.typing[0] + .2) : 0 });
    items.push({ k: 'in', text: 'Ok, let me think about it.', a: ep(t, s3.reply, s3.reply + .3, E.out2) });
    return items;
  }
  function drawThread(ctx, t) {
    const s = T.s2, s3 = T.s3;
    navy(ctx, { gy: 900 });
    const inn = ep(t, s.into[1] - .05, s.into[1] + .4, E.xout);
    const sheetY = lerp(UI.PH + 30, SHEET_Y, ep(t, s.sheet, s.sheet + .45, E.xout)) + (UI.PH + 30 - SHEET_Y) * ep(t, s.sheetOut - .1, s.sheetOut + .3, E.in3);
    const mm = Math.round(lerp(14, 41, E.io3(prog(t, s.clock[0], s.clock[1])))), tm = t < s3.typing[0] ? `2:${String(mm).padStart(2, '0')}` : '2:43';
    const items = dmItems(t), NI = items.findIndex(it => it.k === 'img');
    const yMax = lerp(580, SHEET_Y - 10, ep(t, s.sheet, s.sheet + .45, E.xout) * (1 - ep(t, s.sheetOut - .1, s.sheetOut + .3, E.in3)));
    const L0 = s3.lift[0];
    UI.phone(ctx, PHN.cx, PHN.cy + (1 - inn) * 70, PHN.sw * lerp(.92, 1, inn), c => {
      if (t < L0) {
        const dim = ep(t, s3.reply + .5, s3.reply + 1.2);
        UI.dm(c, items, { tm, yMax, ph: t, dim });
        if (sheetY < UI.PH) UI.gallery(c, sheetY, { sent: SENT.filter((g, i) => t >= s.sends[i] + .32) });
        SENT.forEach((g, i) => {                       // a photo in flight from the sheet to the chat
          const a = s.sends[i], b = a + .32; if (t < a || t >= b) return;
          const u = E.io3(prog(t, a, b)), gr = UI.galleryRect(g, sheetY);
          const end = UI.dmLayout(items.map((it, j) => j === NI + i ? Object.assign({}, it, { a: 1 }) : it), yMax);
          const it = end.L.find(z => z.it.img === UI.GAL[g]), tx = UI.PW - 16 - 168, ty = it ? it.y - end.scroll : 200;
          const x = lerp(gr[0], tx, u), y = lerp(gr[1], ty, u) - Math.sin(u * Math.PI) * 50, w = lerp(gr[2], 168, u);
          c.save(); c.shadowColor = 'rgba(11,20,55,.3)'; c.shadowBlur = 24; c.shadowOffsetY = 10; UI.photo(c, UI.GAL[g], x, y, w, w, lerp(6, 18, u)); c.restore();
        });
        return;
      }
      // S3: scroll back up the thread; the four product photos lift out and become the store's Top Collection
      const lay = UI.dmLayout(items, 580), first = lay.L.find(z => z.it.k === 'img'), back = Math.max(0, first.y - 118);
      const scAt = tt => lerp(lay.scroll, back, ep(tt, L0, L0 + .9, E.io3)), sc = scAt(t);
      const storeA = ep(t, s3.store[0], s3.store[0] + .6);
      const sy = lerp(Y_TC, 0, ep(t, s3.store[1] - .7, s3.store[1] + .35, E.io3));
      fillRR(c, 0, 0, UI.PW, UI.PH, 0, LIGHT);
      if (storeA > 0) {
        c.save(); c.globalAlpha = storeA; const top = UI.store(c, sy, { tk: t, tm: '2:43' }); c.restore();
        CARD_KEYS.forEach((k, i) => {                  // the cards' own text arrives card by card
          const m = M.store.cards[k], u = ep(t, s3.store[0] + .25 + i * .12, s3.store[0] + .6 + i * .12);
          if (u >= 1) return; const r = UI.storeRect([m.t[0], m.t[1], m.card[2], m.add[1] + m.add[3] - m.t[1]], sy, top);
          c.save(); c.globalAlpha = storeA * (1 - u); fillRR(c, r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4, 8, LIGHT); c.restore();
        });
      }
      const dmA = 1 - ep(t, L0 + .7, L0 + 1.2);
      if (dmA > 0) { c.save(); c.globalAlpha = dmA; UI.dm(c, items.map(it => it.k === 'img' && SENT.indexOf(UI.GAL.indexOf(it.img)) < 4 ? Object.assign({}, it, { hide: 1 }) : it), { tm: '2:43', yMax: 580, dim: .6, extraScroll: sc - lay.scroll }); c.restore(); }
      const MID = [[30, 170, -.07], [214, 150, .06], [24, 470, .05], [220, 452, -.06]];
      SENT.slice(0, 4).forEach((g, i) => {
        const it = lay.L.find(z => z.it.img === UI.GAL[g]); if (!it) return;
        const d0 = L0 + .36 + (3 - i) * .13, fy0 = it.y - (t < d0 ? sc : scAt(d0)), fx0 = UI.PW - 16 - 168;
        const r = UI.storeRect(M.store.cards[CARD_KEYS[i]].im, sy);
        const u1 = ep(t, d0, d0 + .45, E.out3), u2 = ep(t, s3.grid[0] - .25 + i * .07, s3.grid[1] + i * .05, E.io4);
        if (storeA >= 1 && t > s3.grid[1] + .4) return;
        const x = lerp(lerp(fx0, MID[i][0], u1), r[0], u2), y = lerp(lerp(fy0, MID[i][1], u1), r[1], u2), w = lerp(lerp(168, 176, u1), r[2], u2);
        c.save(); c.translate(x + w / 2, y + w / 2); c.rotate(MID[i][2] * u1 * (1 - u2)); c.translate(-w / 2, -w / 2);
        c.shadowColor = 'rgba(11,20,55,.3)'; c.shadowBlur = 30 * u1 * (1 - u2 * .9); c.shadowOffsetY = 14 * u1 * (1 - u2);
        UI.photo(c, UI.GAL[g], 0, 0, w, w, lerp(18, 16, u2)); c.restore();
      });
    }, { a: clamp(inn * 2), key: 'dm' });
    veil(ctx, '#fff', 1 - ep(t, s.into[1] - .02, s.into[1] + .3, E.out2));
  }

  // ---------------------------------------------------------------- S3 · her face falls
  function drawS3face(ctx, t) {
    const s = T.s3, z = lerp(1.02, 1.12, prog(t, s.face[0], s.face[1]));
    const X = cover(ctx, A.cartoon.face_hopeful, 384, 640, z);
    const f = ep(t, s.fall[0], s.fall[1], E.io3);
    if (f > 0) {
      // only the face changes: the edit kept the framing, so the second drawing is blended in a soft circle
      const [cx, cy] = X.map(366, 612), R = 190 * X.k;
      const S = UI.surf('facemask', W, H, 1), c = S.ctx; c.clearRect(0, 0, W, H);
      cover(c, A.cartoon.face_flat, 384, 640, z);
      const g = c.createRadialGradient(cx, cy, R * .62, cx, cy, R * 1.05); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.globalAlpha = f; ctx.drawImage(S.c, 0, 0, W, H); ctx.restore();
    }
  }

  // ---------------------------------------------------------------- S4 · it's on her phone; browse, view, check, add to cart
  function drawS4(ctx, t) {
    const s = T.s4, im = A.cartoon.smile_phone, q = AS.screens.smile_phone;
    const qw = (q.tr[0] - q.tl[0] + q.br[0] - q.bl[0]) / 2, qh = (q.bl[1] - q.tl[1] + q.br[1] - q.tr[1]) / 2;
    const qc = [(q.tl[0] + q.tr[0] + q.br[0] + q.bl[0]) / 4, (q.tl[1] + q.tr[1] + q.br[1] + q.bl[1]) / 4];
    const zFull = PHN.sw / (qw * k0of(im)), R0 = rest(im, 1.04, -43, 0);
    if (t < s.into[1]) {
      const r = ep(t, s.reveal[0], s.reveal[1], E.io4), pin = ep(t, s.into[0], s.into[1], E.in3), u = Math.max(1 - r, pin);
      const X = cover(ctx, im, lerp(R0.fx, qc[0], u), lerp(R0.fy, qc[1], u), lz(R0.z, zFull, E.io3(u)), { free: 1, sx: 540, sy: lerp(960, PHN.cy, u) });
      const [x0, y0] = X.map(qc[0] - qw / 2, qc[1] - qh / 2), sw = qw * X.k, sh = qh * X.k;
      const S = UI.surf('s4store', UI.PW, UI.PW * qh / qw, 2.5); UI.store(S.ctx, 0, { tk: t, tm: '2:43', ph: UI.PW * qh / qw });
      ctx.save(); rr(ctx, x0, y0, sw, sh, sw * .1); ctx.clip(); ctx.drawImage(S.c, x0, y0, sw, sh); ctx.restore();
      const ua = 1 - ep(t, s.reveal[0], s.reveal[0] + .3) + ep(t, s.into[1] - .15, s.into[1]);
      if (ua > 0) UI.phone(ctx, PHN.cx, PHN.cy, PHN.sw, c => UI.store(c, 0, { tk: t, tm: '2:43' }), { a: clamp(ua), key: 's4ui' });
      return;
    }
    navy(ctx, { gy: 900 });
    const tan = M.store.cards.tan, sy = lerp(0, Y_TC, ep(t, s.scroll[0], s.scroll[1], E.io3));
    const press = t >= s.tap ? bump(t - s.tap, 30, .08, 9) : 0;
    UI.phone(ctx, PHN.cx, PHN.cy, PHN.sw, c => {
      const top = UI.store(c, sy, { tk: t, tm: '2:43' });
      const ir = UI.storeRect(tan.im, sy, top), pr = UI.storeRect(tan.p, sy, top), ar = UI.storeRect(tan.add, sy, top);
      const vz = ep(t, s.view - .05, s.view + .4, E.out3) * (1 - ep(t, s.check, s.check + .4));   // view pictures
      if (vz > 0) { c.save(); rr(c, ir[0], ir[1], ir[2], ir[3], 14); c.clip(); const zz = 1 + .14 * vz, cx = ir[0] + ir[2] / 2, cy = ir[1] + ir[3] / 2; c.translate(cx, cy); c.scale(zz, zz); c.translate(-cx, -cy); UI.img(c, A.prod.tote_tan, ir[0], ir[1], ir[2], ir[3]); c.restore(); }
      ringRect(c, ir[0], ir[1], ir[2], ir[3], 14, ep(t, s.view, s.view + .45, E.out3), 1 - ep(t, s.check - .05, s.check + .2));
      ringRect(c, pr[0] - 4, pr[1] - 2, pr[2] + 8, pr[3] + 4, 8, ep(t, s.check, s.check + .4, E.out3), 1 - ep(t, s.place - .1, s.place + .15));
      if (press > 0) fillRR(c, ar[0], ar[1], ar[2], ar[3], 12, `rgba(198,242,78,${(.4 * press).toFixed(3)})`);   // the press state only
      UI.tap(c, ar[0] + ar[2] * .55, ar[1] + ar[3] / 2, t - s.tap, 20);
    }, { key: 's4full', res: 3 });
  }

  // ---------------------------------------------------------------- S5 · only one part; the other jobs; another headache
  const TILE_Y = 580, TILE = 164, TILE_GAP = 16, TILE_X0 = (W - (5 * TILE + 4 * TILE_GAP)) / 2;
  const JOBS = [
    { k: 'web', label: 'Website', ic: 'store' }, { k: 'inv', label: 'Inventory', ic: 'shopping-bag' },
    { k: 'invc', label: 'Invoices', ic: 'receipt' }, { k: 'pay', label: 'Payments', ic: 'wallet' }, { k: 'del', label: 'Delivery', ic: 'truck' },
  ];
  function tile(ctx, x, y, s, job, filled, named, a = 1, sc = 1) {
    if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x + s / 2, y + s / 2); ctx.scale(sc, sc); ctx.translate(-s / 2, -s / 2);
    if (filled) { ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; fillRR(ctx, 0, 0, s, s, 32, C.m); ctx.restore(); UI.icon(ctx, job.ic, s / 2, s * .4, s * .36, C.l); }
    else {
      fillRR(ctx, 0, 0, s, s, 32, named ? '#fff' : 'rgba(255,255,255,.6)'); rr(ctx, 2, 2, s - 4, s - 4, 30); ctx.setLineDash([14, 10]); ctx.strokeStyle = 'rgba(11,20,55,.4)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      if (named) UI.icon(ctx, job.ic, s / 2, s * .4, s * .34, C.m); else text(ctx, '?', s / 2, s * .58, s * .42, { an: 'center', fill: 'rgba(11,20,55,.45)' });
    }
    if (named || filled) text(ctx, job.label, s / 2, s * .82, s * .14, { an: 'center', wt: 800, fill: filled ? '#fff' : C.m, ls: 0 });
    if (filled) UI.check(ctx, s - 18, 18, 17);
    ctx.restore();
  }
  function winBody(job, t) {
    const s = T.s5;
    if (job === 'inv') return (c, x, y, w, h) => {
      c.fillStyle = '#FFFDF6'; c.fillRect(x, y, w, h);
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(11,20,55,.08)'; c.fillRect(x + 30, y + 88 + i * 60, w - 60, 2); }
      c.fillStyle = 'rgba(198,80,80,.25)'; c.fillRect(x + 96, y, 2, h);
      [['Èkó Tote · Black', ['5', '4', '3 left?']], ['Èkó Tote · Tan', ['2', '1?']], ['Silk scarf · Indigo', ['?']]].forEach(([n, cs], i) => {
        const yy = y + 76 + i * 60; text(c, n, x + 120, yy, 30, { wt: 600, fill: C.m, ls: 0 });
        let cx = x + w - 56;
        for (let j = cs.length - 1; j >= 0; j--) {
          const st = cs[j]; setFont(c, 30, 700, 0); const tw0 = c.measureText(st).width; cx -= tw0;
          text(c, st, cx, yy, 30, { wt: 700, fill: j === cs.length - 1 ? C.m : C.s5, ls: 0 });
          if (j < cs.length - 1) { const a = s.win.inv + .25 + j * .25 + i * .1, u = ep(t, a, a + .2); c.fillStyle = C.m; c.fillRect(cx - 4, yy - 11, (tw0 + 8) * u, 3.5); }
          cx -= 26;
        }
      });
    };
    if (job === 'invc') return (c, x, y, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
      const lines = ['INVOICE — Nkem Studio', '1 × Èkó Tote (Tan) ........ ₦35,000', 'Delivery ........................ ₦ ?', 'Total .............................. ₦'];
      let left = Math.floor(prog(t, s.win.invc, s.win.invc + 1.2) * lines.join('').length), last = [x + 40, y + 70];
      lines.forEach((l, i) => {
        const part = l.slice(0, Math.max(0, left)); left -= l.length; if (!part) return;
        const yy = y + 70 + i * 62, sz = i ? 28 : 30, wt = i ? 500 : 800;
        text(c, part, x + 40, yy, sz, { wt, fill: C.m, ls: 0 }); last = [x + 40 + tw(c, part, sz, wt, 0), yy];
      });
      if (Math.floor(t * 2.6) % 2 === 0) { c.fillStyle = C.m; c.fillRect(last[0] + 4, last[1] - 24, 3, 30); }
    };
    if (job === 'pay') return (c, x, y, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
      UI.spinner(c, x + w / 2, y + 96, 40, t * 1.1);
      text(c, 'Did the transfer come in?', x + w / 2, y + 196, 34, { an: 'center', wt: 800, ls: -.3 });
      text(c, 'Checking…', x + w / 2, y + 240, 26, { an: 'center', wt: 500, fill: C.s5, ls: 0 });
    };
    if (job === 'del') return (c, x, y, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
      // the real GIG Logistics logo, its own proportions, on a white tile, marked as an example partner
      const g = A.gig, lh = 80, lw = lh * g.width / g.height;
      rr(c, x + 36, y + 26, lw + 40, lh + 28, 18); c.strokeStyle = C.s2; c.lineWidth = 2; c.stroke();
      c.drawImage(g, x + 56, y + 40, lw, lh);
      text(c, 'Example delivery partner', x + 36 + lw + 66, y + 80, 24, { wt: 600, fill: C.s5, ls: 0 });
      text(c, 'Book a pickup', x + 40, y + 190, 34, { wt: 800, ls: -.3 });
      fillRR(c, x + 40, y + 210, w - 80, 2, 1, C.s2);
      text(c, 'Pickup: Nkem Studio · Drop-off: customer', x + 40, y + 252, 25, { wt: 500, fill: C.s6, ls: 0 });
    };
  }
  const WIN = { inv: ['Inventory', 'shopping-bag'], invc: ['Invoices', 'receipt'], pay: ['Payments', 'wallet'], del: ['Delivery', 'truck'] };
  const CROWD = [[150, 640, -.08], [930, 590, .07], [130, 1010, .06], [950, 970, -.07]];
  function drawWindows(ctx, t, crowd = 0) {
    const s = T.s5;
    ['inv', 'invc', 'pay', 'del'].forEach((k, i) => {
      const a = s.win[k] - .08, u = ep(t, a, a + .5, E.xout); if (u <= 0) return;
      const w = 860, h = 360, side = i % 2 ? 1 : -1;
      let cx = 110 + i * 12 + w / 2 + side * (1 - u) * 1200, cy = 520 + i * 70 + h / 2, sc = 1, rot = 0;
      if (crowd > 0) {
        const P = CROWD[i];
        cx = lerp(cx, P[0] + Math.sin(t * 23 + i * 2) * 5 * crowd, crowd); cy = lerp(cy, P[1] + Math.cos(t * 19 + i) * 5 * crowd, crowd);
        sc = lerp(1, .5, crowd); rot = lerp(0, P[2], crowd);
      }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
      UI.win(ctx, 0, 0, w, h, WIN[k][0], WIN[k][1], winBody(k, t));
      ctx.restore();
    });
  }
  function pill(ctx, str, x, y, u, dot = C.l) {
    if (u <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(u * 2); ctx.translate(x, y); const sc = lerp(.5, 1, u); ctx.scale(sc, sc);
    setFont(ctx, 28, 700, 0); const w = ctx.measureText(str).width + 74;
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; fillRR(ctx, -w / 2, -29, w, 58, 29, '#fff'); ctx.restore();
    circle(ctx, -w / 2 + 30, 0, 10, dot); text(ctx, str, -w / 2 + 52, 10, 28, { wt: 700, ls: 0 });
    ctx.restore();
  }
  const PILE = [['New message', 640, 905], ['Restock?', 190, 860], ['Did they pay?', 650, 1010], ['Pickup at 3?', 210, 965], ['Invoice?', 860, 790], ['Where is my order?', 230, 760]];
  function drawS5(ctx, t) {
    const s = T.s5;
    if (t < s.orders - .25) {
      cover(ctx, A.cartoon.thinking, 430, 700, lerp(1.0, 1.08, prog(t, s.think, s.orders)));
      JOBS.forEach((j, i) => { const p = pop(t, s.tiles[0] + i * .16, 15, .55); tile(ctx, TILE_X0 + i * (TILE + TILE_GAP), TILE_Y, TILE, j, i === 0, 0, clamp(p * 2), lerp(.5, 1, p)); });
      return;
    }
    if (t < s.headache) {
      navy(ctx, { gx: -t * 20 });
      const up = ep(t, s.orders, s.orders + .5, E.io3);
      JOBS.forEach((j, i) => {
        const named = i > 0 && t >= s.win[j.k] - .05;
        tile(ctx, TILE_X0 + i * (TILE + TILE_GAP), lerp(TILE_Y, 330, up), TILE, j, i === 0, named, 1, 1 + (i > 0 ? .1 * bump(t - s.win[j.k], 14, .05, 6) : 0));
      });
      const po = s.orders + .55, out = ep(t, s.win.inv - .3, s.win.inv + .1);   // customers place their orders on the website
      [0, 1, 2].forEach(i => pill(ctx, 'New order', 540 + [-190, 170, -10][i], 660 + i * 92, pop(t, po + i * .28, 15, .6) * (1 - out)));
      drawWindows(ctx, t);
      return;
    }
    // she presses her temple; the jobs crowd in; questions pile up; then everything stops
    const tf = Math.min(t, s.freeze), shake = Math.sin(tf * 37) * 3 * ep(tf, s.crowd[0], s.crowd[1]);
    cover(ctx, A.cartoon.headache, 390 + shake / 2, 640, lerp(1.04, 1.13, prog(tf, s.headache, s.freeze)));
    drawWindows(ctx, tf, ep(tf, s.headache - .05, s.headache + .5, E.io3));
    PILE.forEach(([p, x, y], i) => pill(ctx, p, x, y, pop(tf, s.crowd[0] + .15 + i * .38, 16, .55)));
    if (t >= s.freeze) veil(ctx, C.m, .32);
  }

  // ---------------------------------------------------------------- S6 · together; the laptop; the dashboard
  const HUB = [[540, 590], [290, 790], [790, 790], [370, 1000], [710, 1000]];
  const HUB_JOBS = [{ label: 'Website', ic: 'store' }, { label: 'Inventory', ic: 'shopping-bag' }, { label: 'Invoices', ic: 'receipt' }, { label: 'Payments', ic: 'wallet' }, { label: 'Orders', ic: 'receipt-text' }];
  const HUB_FROM = [[540, -300], [-300, 790], [1380, 790], [-300, 1300], [1380, 1300]];
  const VIEW = { s: 1.25, ax: 680, ay: 380, sx: 540, sy: 720 };            // the dashboard, close enough to read
  const WALK = ['Orders', 'Products', 'Inventory', 'Delivery', 'Invoices', 'Wallet'];
  function hubTile(ctx, i, x, y, s, a) {
    if (a <= 0) return; const j = HUB_JOBS[i];
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14; fillRR(ctx, -s / 2, -s / 2, s, s, s * .2, '#fff'); ctx.restore();
    UI.icon(ctx, j.ic, 0, -s * .1, s * .38, C.m);
    text(ctx, j.label, 0, s * .33, s * .13, { an: 'center', wt: 800, ls: 0 });
    ctx.restore();
  }
  // camera on the laptop: u 0 = resting framing (laptop and her), 1 = dashboard CSS point (ax, ay) at screen (sx, sy), scale s
  function lapCam(u, v = VIEW) {
    const im = A.cartoon.laptop, q = AS.screens.laptop, qw = q.br[0] + 1 - q.tl[0], R = rest(im, 1.2089, -100, -346);
    const zEnd = v.s * M.dash.w / (qw * k0of(im));
    const ax = q.tl[0] + v.ax / M.dash.w * qw, ay = q.tl[1] + v.ay / M.dash.w * qw;
    return { im, fx: lerp(R.fx, ax, u), fy: lerp(R.fy, ay, u), z: lz(R.z, zEnd, u), o: { free: 1, sx: lerp(540, v.sx, u), sy: lerp(960, v.sy, u) } };
  }
  function drawS6(ctx, t) {
    const s = T.s6, L0 = s.laptop[0];
    const cnt = prog(t, s.count[0], s.count[1]), ln = ep(t, s.count[0] + .3, s.count[1] + .3, E.io3);
    if (t < s.into[1]) {
      const lapA = ep(t, L0 + .3, L0 + .75, E.io3), cu = ep(t, L0 + .45, s.laptop[1], E.in3);
      const pin = ep(t, s.into[0], s.into[1], E.in3);
      const cam = lapCam(pin); cam.z *= lerp(1, 1.04, prog(t, L0, s.into[0]));
      const X = coverXf(cam.im, cam.fx, cam.fy, cam.z, cam.o);
      if (lapA > 0) {
        ctx.drawImage(cam.im, X.x0, X.y0, X.w, X.h);
        if (t >= s.glow - .05) {
          const scr = laptopScreen(ctx, X.map, { count: cnt, line: ln, white: 1 - ep(t, s.glow - .05, s.glow + .45) });
          const gl = bump(t - s.glow, 10, .15, 3);
          if (gl > 0) { ctx.save(); ctx.globalAlpha = gl; ctx.shadowColor = C.l; ctx.shadowBlur = 60; ctx.strokeStyle = C.l; ctx.lineWidth = 6; ctx.strokeRect(...scr.rect); ctx.restore(); }
        }
      }
      if (lapA < 1) { ctx.save(); ctx.globalAlpha = 1 - lapA; navy(ctx); ctx.restore(); }
      const q = AS.screens.laptop, [scx, scy] = X.map((q.tl[0] + q.br[0]) / 2, (q.tl[1] + q.br[1]) / 2);
      const join = ep(t, L0 - .1, L0 + .3) * (1 - cu);
      if (join > 0) {
        ctx.save(); ctx.globalAlpha = join * .75; ctx.strokeStyle = C.l; ctx.lineWidth = 4; ctx.beginPath();
        const P = HUB.map(([x, y]) => [lerp(x, scx, cu), lerp(y, scy, cu)]);
        P.forEach(([x, y], i) => P.forEach(([x2, y2], k) => { if (k > i) { ctx.moveTo(x, y); ctx.lineTo(x2, y2); } })); ctx.stroke(); ctx.restore();
      }
      HUB.forEach(([x, y], i) => {
        const land = s.words[i] + .1, u = ep(t, land - .38, land, E.out3), pp = 1 + .12 * bump(t - land, 20, .05, 7);
        const hx = lerp(HUB_FROM[i][0], x, u), hy = lerp(HUB_FROM[i][1], y, u);
        hubTile(ctx, i, lerp(hx, scx, cu), lerp(hy, scy, cu), lerp(200 * pp, 44, cu), clamp(u * 3) * (1 - ep(t, s.laptop[1] - .12, s.laptop[1])));
      });
      const hv = ep(t, s.into[1] - .22, s.into[1]);       // hand over to the flat dashboard at the end of the push
      if (hv > 0) { ctx.save(); ctx.globalAlpha = hv; dashDraw(ctx, VIEW, { count: cnt, line: ln }); ctx.restore(); }
      demoLabel(ctx, t, s.count[0] - .1, s.side[0] + .3);
      return;
    }
    const X = dashDraw(ctx, dashView(t), { count: cnt, line: ln }), D = M.dash;
    if (t >= s.walk[0] - .05) {                          // the sidebar, item by item
      const per = (s.walk[1] - s.walk[0]) / WALK.length, idx = clamp(Math.floor((t - s.walk[0]) / per), 0, WALK.length - 1);
      for (let i = 0; i <= idx; i++) {
        const r = dashRect(X, D.nav[WALK[i]]), u = ep(t, s.walk[0] + i * per, s.walk[0] + i * per + .2, E.out3);
        if (i === idx) { fillRR(ctx, r[0], r[1], r[2] * u, r[3], 10 * X.k, 'rgba(198,242,78,.5)'); fillRR(ctx, r[0] - 3 * X.k, r[1] + 6 * X.k, 4 * X.k, r[3] - 12 * X.k, 2 * X.k, C.m); }
        UI.check(ctx, r[0] + r[2] - 22 * X.k, r[1] + r[3] / 2, Math.max(.01, (i === idx ? 9 * u : 8) * X.k));
      }
    }
    demoLabel(ctx, t, s.count[0] - .1, s.side[0] + .3);   // off for the sidebar walk (no figures in view)
  }
  // camera over the flat dashboard: the figures, then down the sidebar following the highlighted item
  function dashView(t) {
    const s = T.s6, D = M.dash, sideU = ep(t, s.side[0], s.side[1] + .25, E.io4);
    const per = (s.walk[1] - s.walk[0]) / WALK.length, wk = (t - s.walk[0]) / per, idx = clamp(Math.floor(wk), 0, WALK.length - 1);
    const yOf = n => D.nav[n][1] + D.nav[n][3] / 2;
    const nxt = Math.min(idx + 1, WALK.length - 1), cy = lerp(yOf(WALK[idx]), yOf(WALK[nxt]), E.io3(clamp((wk - idx - .55) / .45)));
    const SIDE = { s: 2.6, ax: 150, ay: clamp(t < s.walk[0] ? yOf('Orders') : cy, 330, 620), sy: 700 };
    const push = lerp(1, 1.06, prog(t, s.count[0], s.side[0]));
    return { s: lz(VIEW.s * push, SIDE.s, sideU), ax: lerp(VIEW.ax, SIDE.ax, sideU), ay: lerp(VIEW.ay, SIDE.ay, sideU), sx: 540, sy: lerp(VIEW.sy, SIDE.sy, sideU) };
  }

  // ---------------------------------------------------------------- S7 · back in the shop; a new order; she packs it
  function drawS7(ctx, t) {
    const s = T.s7;
    if (t < s.pack) {
      const o = ep(t, s.out[0], s.out[1], E.io3);
      const cam = lapCam(1 - o, { s: .9, ax: 600, ay: 460, sx: 540, sy: 860 }); cam.z *= lerp(1, 1.04, prog(t, s.out[1], s.pack));
      const X = cover(ctx, cam.im, cam.fx, cam.fy, cam.z, cam.o);
      const rowU = ep(t, s.row, s.row + .45, E.out3);
      laptopScreen(ctx, X.map, { full: 1, norow: 1, extra: Xd => {     // the new order arrives in Recent orders
        if (rowU <= 0) return; const r = dashRect(Xd, M.dash.orders[0]);
        ctx.save(); ctx.globalAlpha = rowU; ctx.drawImage(A.dashRow, r[0], r[1] - (1 - rowU) * r[3] * .6, r[2], r[3]); ctx.restore();
        const d = t - s.row; if (d > 0 && d < .9) { ctx.save(); ctx.globalAlpha = 1 - d / .9; rr(ctx, r[0] - 3, r[1] - 2, r[2] + 6, r[3] + 4, 6); ctx.strokeStyle = C.l; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      } });
      veil(ctx, DASH_BG, 1 - ep(t, s.out[0], s.out[0] + .22));            // out of the flat dashboard
      const al = pop(t, s.alert, 14, .62), out = ep(t, s.pack - .3, s.pack, E.in3);
      if (al > 0) UI.notif(ctx, 72, lerp(170, 292, clamp(al)) - out * 260, 640, { selmo: 1, title: 'Selmo', when: 'now', body: 'New order 🎉 ₦35,000', body2: 'Èkó Tote · Adaeze O.', a: clamp(al * 2) * (1 - out), h: 170 });
      demoLabel(ctx, t, s.out[0] + .1, s.pack);          // back with the figures (and the demo order)
      return;
    }
    cover(ctx, clipFrame('packing', .15 + (t - s.pack) * 1.22), 470, 900, lerp(1.0, 1.05, prog(t, s.pack, T.s8.in + .4)));   // she packs it
  }

  // ---------------------------------------------------------------- S8 · sign up; five minutes; comment WEBSITE; Selmo
  function drawS8(ctx, t) {
    const s = T.s8;
    navy(ctx);
    if (t < s.store - .1) {
      const line = (str, t0, y, hl) => {
        const e = ep(t, t0, t0 + .5, E.xout); if (e <= 0) return;
        ctx.save(); ctx.globalAlpha *= clamp(e * 1.5); rich(ctx, str, 540, y + (1 - e) * 40, 92, { an: 'center', fill: '#fff', hl, hb: C.l, hf: C.m }); ctx.restore();
      };
      const out = ep(t, s.store - .45, s.store - .1, E.in3);
      ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -out * 60);
      line('CREATE YOUR', s.l1 - .05, 470); line('*ONLINE STORE.*', s.l1 + .25, 576, ep(t, s.l1 + .5, s.l1 + .9, E.io3));
      line('GET STARTED', s.l2 - .05, 770); line('WITH *SELMO.*', s.l2 + .2, 876, ep(t, s.l2 + .45, s.l2 + .85, E.io3));
      const ar = ep(t, s.arrow, s.arrow + .3);
      if (ar > 0) { ctx.save(); ctx.globalAlpha *= ar; arrowDown(ctx, 540, 1010 + 16 * Math.abs(Math.sin((t - s.arrow) * Math.PI * 1.5)), 40, C.l); ctx.restore(); }
      ctx.restore();
      return;
    }
    if (t < s.help + .1) {
      const e = ep(t, s.store - .1, s.store + .5, E.xout), out = ep(t, s.help - .3, s.help + .1, E.in3);
      ctx.save(); ctx.globalAlpha = 1 - out;
      UI.phone(ctx, 540, 1040 + (1 - e) * 200 - out * 80, 440, c => UI.store(c, 0, { tk: t, tm: '9:41' }), { a: clamp(e * 1.5), key: 's8' });
      const done = ep(t, s.timer[1] - .1, s.timer[1] + .3, E.back);
      timerChip(ctx, 800, 600, 54, Math.min(1, prog(t, s.timer[0], s.timer[1])), ep(t, s.timer[0], s.timer[0] + .3), clamp(done));
      const la = ep(t, s.store + .2, s.store + .6);
      ctx.globalAlpha *= la;
      text(ctx, 'Get 2 days of free access', 72, 360 + (1 - la) * 14, 44, { fill: '#fff', wt: 800, ls: -.3 });
      text(ctx, 'when you sign up.', 72, 416 + (1 - la) * 14, 44, { fill: '#fff', wt: 800, ls: -.3 });
      ctx.restore();
      return;
    }
    if (t < s.logo) {
      const e = ep(t, s.help, s.help + .5, E.xout), out = ep(t, s.logo - .35, s.logo, E.in3);
      ctx.save(); ctx.globalAlpha = 1 - out;
      const n = Math.floor(prog(t, s.type[0], s.type[1]) * 7), posted = ep(t, s.type[1] + .12, s.type[1] + .45);
      UI.comments(ctx, 72, 470 + (1 - e) * 120, 936, { typed: posted > 0 ? '' : 'WEBSITE'.slice(0, n), caret: posted <= 0 && t > s.help + .3 && Math.floor(t * 2.6) % 2 === 0, posted, reply: ep(t, s.reply, s.reply + .4) });
      const ch = pop(t, s.type[0] - .1, 14, .6);
      if (ch > 0) { ctx.save(); ctx.globalAlpha *= clamp(ch * 2); ctx.translate(540, 390); const sc = lerp(.5, 1, ch); ctx.scale(sc, sc); setFont(ctx, 64, 800, -1); const w = ctx.measureText('COMMENT WEBSITE').width + 70; fillRR(ctx, -w / 2, -58, w, 100, 50, C.l); text(ctx, 'COMMENT WEBSITE', 0, 14, 64, { an: 'center', ls: -1 }); ctx.restore(); }
      ctx.restore();
      return;
    }
    // the lockup
    const lk = pop(t, s.logo + .2, 12, .6), push = 1 + .03 * ep(t, s.logo, T.duration, E.sine);
    ctx.save(); ctx.translate(540, 800); ctx.scale(push, push); ctx.translate(-540, -800);
    if (lk > 0) { ctx.save(); ctx.globalAlpha = clamp(lk * 2); ctx.translate(540, 560); const sc = lerp(.6, 1, lk); ctx.scale(sc, sc); ctx.drawImage(A.logo, -110, -110, 220, 220); ctx.restore(); }
    const wa = ep(t, s.logo + .3, s.logo + .8);
    if (wa > 0) { ctx.save(); ctx.globalAlpha = wa; text(ctx, 'SELMO.', 540, 840 + (1 - wa) * 24, 132, { an: 'center', fill: '#fff', ls: -3 }); ctx.restore(); }
    const ta = ep(t, s.tag - .1, s.tag + .4), tb = ep(t, s.tag + .7, s.tag + 1.1);
    if (ta > 0) { ctx.save(); ctx.globalAlpha = ta; text(ctx, 'SELL BETTER WITH FULL', 540, 962 + (1 - ta) * 20, 54, { an: 'center', fill: '#fff', ls: -.5 }); ctx.restore(); }
    if (tb > 0) { ctx.save(); ctx.globalAlpha = tb; rich(ctx, 'BUSINESS *AUTOMATION.*', 540, 1038 + (1 - tb) * 20, 54, { an: 'center', fill: '#fff', hl: ep(t, s.tag + 1.2, s.tag + 1.6, E.io3), hb: C.l, hf: C.m, ls: -.5 }); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- supers (chips) and subtitles
  function drawSupers(ctx, t) {
    for (const su of T.supers) {
      if (t < su.t0 - .05 || t > su.t1 + .3) continue;
      const size = su.size || 84, lh = size * 1.22, out = ep(t, su.t1, su.t1 + .25, E.in3), y0 = su.y || 352;
      su.lines.forEach((ln, i) => {
        const e = ep(t, su.t0 + i * .1, su.t0 + i * .1 + .45, E.xout); if (e <= 0) return;
        const segs = ln.split('*').map((g, k) => ({ g: g.trim(), h: k % 2 === 1 })).filter(z => z.g.length);
        setFont(ctx, size, 800, -size * .02); const ws = segs.map(z => ctx.measureText(z.g).width), padX = size * .28, gap = size * .14;
        const tot = ws.reduce((p, w) => p + w + padX * 2, 0) + gap * (segs.length - 1);
        let x = 540 - tot / 2; const y = y0 + i * lh;
        ctx.save(); ctx.globalAlpha = clamp(e * 1.4) * (1 - out); ctx.translate(0, (1 - e) * 30 - out * 20);
        segs.forEach((z, k) => {
          const w = ws[k] + padX * 2, sw = w * clamp(e * 1.3);
          fillRR(ctx, x, y - size * .9, sw, size * 1.12, size * .18, z.h ? C.l : C.m);
          ctx.save(); ctx.beginPath(); ctx.rect(x, y - size, sw, size * 1.3); ctx.clip(); text(ctx, z.g, x + padX, y, size, { fill: z.h ? C.m : '#fff' }); ctx.restore();
          x += w + gap;
        });
        ctx.restore();
      });
    }
  }
  function drawSubs(ctx, t) {
    for (const c of T.subs) {
      if (c.lockup || t < c.t0 || t > c.t1 + .2) continue;
      let size = 46; const lh = 62;
      const mw = Math.max(...c.lines.map(ln => tw(ctx, ln.map(w => w.w).join(' '), size, 700, 0))); if (mw > 900) size *= 900 / mw;
      const out = ep(t, c.t1, c.t1 + .16, E.in3), y0 = 1232 - (c.lines.length - 1) * lh;
      c.lines.forEach((ln, li) => {
        setFont(ctx, size, 700, 0); const sp = ctx.measureText(' ').width;
        const ws = ln.map(w => ctx.measureText(w.w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
        const shown = ln.filter(w => t >= w.s - .1).length; if (!shown) return;
        let bw = 0; for (let i = 0; i < shown; i++) bw += ws[i] + (i ? sp : 0);
        const x0 = 540 - tot / 2, y = y0 + li * lh;
        ctx.save(); ctx.globalAlpha = 1 - out;
        fillRR(ctx, x0 - 22, y - size * .92, bw + 44, size * 1.3, 16, 'rgba(11,20,55,.84)');
        let x = x0;
        ln.forEach((w, i) => {
          const e = ep(t, w.s - .1, w.s + .2, E.out3);
          if (e > 0) { ctx.save(); ctx.globalAlpha *= clamp(e * 1.6); text(ctx, w.w, x, y + (1 - e) * 10, size, { wt: 700, fill: w.hl ? C.l : '#fff', ls: 0 }); ctx.restore(); }
          x += ws[i] + sp;
        });
        ctx.restore();
      });
    }
  }

  // ---------------------------------------------------------------- frame
  function draw(ctx, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; shadow(ctx, 0); ctx.imageSmoothingQuality = 'high'; ctx.letterSpacing = '0px';
    ctx.fillStyle = C.m; ctx.fillRect(0, 0, W, H);
    const s1 = T.s1, s2 = T.s2, s3 = T.s3, s4 = T.s4, s5 = T.s5, s6 = T.s6, s7 = T.s7, s8 = T.s8;
    if (t < s1.out[1]) { const u = ep(t, s1.out[0], s1.out[1], E.io4); ctx.save(); ctx.translate(-W * u, 0); drawS1(ctx, t); ctx.restore(); }
    if (t >= s1.out[0] && t < s4.reveal[0]) {
      if (t >= s3.face[0] && t < s3.back) drawS3face(ctx, t);
      else { const u = 1 - ep(t, s1.out[0], s1.out[1], E.io4); ctx.save(); ctx.translate(W * u, 0); if (t < s2.into[1]) drawS2(ctx, t); else drawThread(ctx, t); ctx.restore(); }
    }
    if (t >= s4.reveal[0] && t < s5.think) drawS4(ctx, t);
    if (t >= s5.think && t < s6.in) drawS5(ctx, t);
    if (t >= s6.in && t < s7.out[0]) drawS6(ctx, t);
    if (t >= s7.out[0] && t < s8.in) drawS7(ctx, t);
    if (t >= s8.in) {
      const u = ep(t, s8.in, s8.in + .4, E.io4);
      if (u < 1) { drawS7(ctx, t); ctx.save(); ctx.beginPath(); ctx.rect(0, H * (1 - u), W, H * u); ctx.clip(); drawS8(ctx, t); ctx.restore(); } else drawS8(ctx, t);
    }
    drawSupers(ctx, t);
    drawSubs(ctx, t);
  }
  // motion blur: frames in these windows average sub-frames (180° shutter)
  const BL = [
    [[0, .2], 6], [[T.s1.push[1] - .5, T.s1.through[1] + .2], 10], [T.s1.out, 16], [[T.s2.into[0], T.s2.into[1] + .25], 10],
    ...T.s2.sends.map(a => [[a, a + .34], 8]), [[T.s3.lift[0], T.s3.grid[1] + .3], 8],
    [T.s4.reveal, 10], [T.s4.into, 10], [T.s4.scroll, 6], [[T.s5.orders - .25, T.s5.orders + .35], 8],
    ...Object.values(T.s5.win).map(a => [[a - .08, a + .45], 8]), [[T.s5.headache - .05, T.s5.headache + .5], 8],
    ...T.s6.words.map(a => [[a - .3, a + .12], 8]), [[T.s6.laptop[0] + .4, T.s6.laptop[1] + .05], 8], [T.s6.into, 10], [[T.s6.side[0], T.s6.side[1] + .25], 8],
    [T.s7.out, 10], [[T.s8.in, T.s8.in + .4], 8],
  ].map(([w, n]) => [w[0] - .01, w[1] + .02, n]);
  const needsBlur = t => { let n = 0; for (const [a, b, k] of BL) if (t >= a && t <= b) n = Math.max(n, k); return n; };
  // which motion-clip frames a time needs (index.html loads them before drawing)
  function clipNeeds(t0, t1) {
    const out = [], add = (name, ct) => { const c = AS.clips[name]; out.push([name, clamp(Math.floor(ct * c.fps), 0, c.n - 1)]); };
    for (const t of [t0, t1]) {
      if (t >= T.s1.out[0] - .05 && t < T.s2.into[1] + .02) add('face_fall', t - T.s2.clip0);
      if (t >= T.s7.pack - .05 && t < T.s8.in + .45) add('packing', .15 + (t - T.s7.pack) * 1.22);
    }
    return out;
  }
  return { init(a, m, as) { A = a; M = m; AS = as; UI.init(a, m); }, draw, needsBlur, clipNeeds, dbg: { dashDraw } };
})();
