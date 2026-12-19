/* Interface pieces for Advert 02. Neutral phone screens (social profile, DMs, gallery, comment box) that do not
   pretend to be any app; the real Selmo storefront and dashboard come from ui/store.html and ui/dashboard.html
   (rendered by tools/capture_ui.js) and are only placed, scrolled and annotated here. Navy, lime and white. */
const UI = (() => {
  let A = null, M = null;
  const cache = new Map();
  // an offscreen surface with a logical size, drawn at k x resolution
  function surf(key, w, h, k = 3) {
    let s = cache.get(key);
    if (!s) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); s = { c, ctx: c.getContext('2d'), w, h, k }; cache.set(key, s); }
    const x = s.ctx; x.setTransform(s.k, 0, 0, s.k, 0, 0); x.globalAlpha = 1; x.filter = 'none'; shadow(x, 0); x.imageSmoothingQuality = 'high';
    return s;
  }
  const PW = 412, PH = 892, UI_PH = PH;      // phone screen, logical (CSS) pixels
  const stroke = (c, x, y, w, h, r, col = C.s2, lw = 1.5) => { rr(c, x, y, w, h, r); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  function img(c, im, x, y, w, h, r = 0, fit = 'cover', fx = .5, fy = .5) {
    c.save(); if (r) { rr(c, x, y, w, h, r); c.clip(); }
    const k = fit === 'cover' ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height);
    const iw = im.width * k, ih = im.height * k;
    c.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih); c.restore();
  }
  function check(c, x, y, r, bg = C.l, fg = C.m) {
    circle(c, x, y, r, bg); c.beginPath(); c.moveTo(x - r * .42, y + r * .02); c.lineTo(x - r * .1, y + r * .34); c.lineTo(x + r * .45, y - r * .3);
    c.strokeStyle = fg; c.lineWidth = Math.max(1.5, r * .22); c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function spinner(c, x, y, r, ph, col = C.m) {
    c.save(); c.lineWidth = r * .28; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = 'rgba(11,20,55,.12)'; c.stroke();
    c.beginPath(); c.arc(x, y, r, ph * Math.PI * 2, ph * Math.PI * 2 + Math.PI * 1.2); c.strokeStyle = col; c.stroke(); c.restore();
  }
  function tap(c, x, y, d, r = 22) {                    // finger tap: press shade + lime ring
    if (d < -.06 || d > .7) return;
    const f = clamp((d + .06) / .12) * (1 - clamp((d - .2) / .3));
    circle(c, x, y, r, `rgba(11,20,55,${(.16 * f).toFixed(3)})`);
    if (d > 0) { c.save(); c.globalAlpha = .9 * (1 - d / .7); c.beginPath(); c.arc(x, y, lerp(r * .5, r * 2, E.out3(d / .7)), 0, Math.PI * 2); c.strokeStyle = C.l; c.lineWidth = 3; c.stroke(); c.restore(); }
  }
  function statusBar(c, tm, dark) {
    const f = dark ? '#fff' : C.m;
    text(c, tm, 28, 33, 15.5, { fill: f, wt: 700, ls: 0 });
    for (let i = 0; i < 4; i++) { c.fillStyle = f; c.fillRect(PW - 92 + i * 6, 29 - i * 3, 4, 4 + i * 3); }
    fillRR(c, PW - 56, 20, 27, 13, 4, f); fillRR(c, PW - 54, 22, 23, 9, 2.5, dark ? '#0B1437' : '#fff'); fillRR(c, PW - 54, 22, 17, 9, 2.5, f);
    fillRR(c, PW - 28, 24, 2.5, 5, 1, f);
  }
  // Lucide icon (from ui/icons) tinted to a colour
  function icon(c, name, x, y, s, col) {
    const im = A.icon(name, col); if (!im) return;
    c.drawImage(im, x - s / 2, y - s / 2, s, s);
  }

  // ---------------------------------------------------------------- the phone device
  /* Draws a phone at screen-space centre (cx, cy) with screen width sw; paint(c) draws the logical 412x892 screen.
     a: alpha. tilt: radians. */
  function phone(ctx, cx, cy, sw, paint, o = {}) {
    const k = sw / PW, sh = PH * k, bz = 13 * k, R = 54 * k;
    const s = surf('phone' + (o.key || ''), PW, PH, o.res || 3);
    s.ctx.clearRect(0, 0, PW, PH); s.ctx.save(); paint(s.ctx); s.ctx.restore();
    ctx.save(); ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
    ctx.translate(cx, cy); if (o.tilt) ctx.rotate(o.tilt);
    if (!o.bare) {
      ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.45)'; ctx.shadowBlur = 80 * k; ctx.shadowOffsetY = 40 * k;
      fillRR(ctx, -sw / 2 - bz, -sh / 2 - bz, sw + bz * 2, sh + bz * 2, R + bz, '#10131f'); ctx.restore();
      rr(ctx, -sw / 2 - bz + 2 * k, -sh / 2 - bz + 2 * k, sw + bz * 2 - 4 * k, sh + bz * 2 - 4 * k, R + bz - 2 * k); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2 * k; ctx.stroke();
    }
    ctx.save(); rr(ctx, -sw / 2, -sh / 2, sw, sh, R); ctx.clip();
    ctx.drawImage(s.c, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
    if (!o.bare) fillRR(ctx, -46 * k, -sh / 2 + 11 * k, 92 * k, 26 * k, 13 * k, '#10131f');      // camera island
    ctx.restore();
    return { k, sw, sh };
  }

  // ---------------------------------------------------------------- social profile (neutral; no app marks)
  const GRID9 = ['tote_black', 'tote_tan', 'hero', 'scarf_indigo', 'tote_brown', 'scarf_cream', 'tote_tan@d', 'hero@d', 'tote_black@d'];
  const DETAIL = { tote_black: [.5, .34], tote_tan: [.5, .34], hero: [.66, .6] };    // close-up crops ('@d')
  function photo(c, key, x, y, w, h, r = 0) {
    const [k, d] = key.split('@'); const im = A.prod[k];
    if (!d) return img(c, im, x, y, w, h, r);
    const [px, py] = DETAIL[k], sc = Math.max(w / im.width, h / im.height) * 1.9;
    c.save(); if (r) { rr(c, x, y, w, h, r); c.clip(); }
    c.drawImage(im, x + w / 2 - px * im.width * sc, y + h / 2 - py * im.height * sc, im.width * sc, im.height * sc); c.restore();
  }
  function profile(c, o = {}) {
    fillRR(c, 0, 0, PW, PH, 0, '#fff'); statusBar(c, o.tm || '2:13');
    text(c, 'nkem.studio', PW / 2, 84, 17, { an: 'center', wt: 800, ls: -.2 });
    // avatar
    circle(c, 66, 160, 46, C.m); circle(c, 66, 160, 42, '#fff'); circle(c, 66, 160, 38, C.m);
    c.font = '700 38px PF, serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('N', 66, 173); c.textAlign = 'left';
    text(c, 'Nkem Studio', 130, 146, 18, { wt: 800, ls: -.2 });
    text(c, 'Bags & silk scarves · Lagos', 130, 170, 14, { wt: 500, fill: C.s6, ls: 0 });
    text(c, 'DM to order 💬', 130, 192, 14, { wt: 700, fill: C.m, ls: 0 });
    fillRR(c, 20, 222, PW - 40, 40, 10, C.s1); text(c, 'Message', PW / 2, 248, 15, { an: 'center', wt: 700, ls: 0 });
    // grid
    const g = 3, gw = (PW - 2 * 2) / 3;
    GRID9.forEach((k, i) => { const x = (i % 3) * (gw + 2), y = 278 + Math.floor(i / 3) * (gw + 2); const a = o.grid === undefined ? 1 : clamp(o.grid * 9 - i); if (a <= 0) return; c.save(); c.globalAlpha = a; photo(c, k, x, y, gw, gw); c.restore(); });
  }

  // ---------------------------------------------------------------- the store (real template render), scrolled
  // y: scroll offset in store CSS px. noTicker: draw the ticker text ourselves (it scrolls).
  function store(c, y, o = {}) {
    const m = M.store, im = o.ticker === undefined ? A.storeNT : A.store, k = m.scale, PH = o.ph || UI_PH;
    fillRR(c, 0, 0, PW, PH, 0, '#f3f4f9');
    const top = o.top === undefined ? 44 : o.top;     // under the status bar
    c.save(); c.beginPath(); c.rect(0, top, PW, PH - top); c.clip();
    c.drawImage(im, 0, y * k, im.width, Math.min(im.height - y * k, (PH - top) * k), 0, top, PW, Math.min(im.height / k - y, PH - top));
    // ticker text scrolls
    if (o.ticker === undefined) {
      const ty = top + m.ticker[1] - y; if (ty > top - 50) {
        c.save(); c.beginPath(); c.rect(0, Math.max(top, ty), PW, m.ticker[3]); c.clip();
        setFont(c, 15, 700, 0); c.fillStyle = C.l; const str = 'Shop with confidence — fast, secure checkout. ✦ '; const w = c.measureText(str).width; const off = ((o.tk || 0) * 60) % w;
        for (let x = -off; x < PW; x += w) c.fillText(str, x + 6, ty + 27);
        c.restore();
      }
    }
    c.restore();
    // status bar on the store's ticker (dark)
    fillRR(c, 0, 0, PW, top, 0, C.m); statusBar(c, o.tm || '2:41', true);
    return top;
  }
  // a store element's rect in phone-screen logical coords for a scroll y
  const storeRect = (r, y, top = 44) => [r[0], top + r[1] - y, r[2], r[3]];

  // ---------------------------------------------------------------- DM thread (neutral)
  /* items: [{k:'in'|'out'|'img'|'typing'|'seen', text, img, a (0..1), sending (0..1)}]; layout top-down, scrolls
     so the newest item stays above yMax. */
  function itemH(it) { if (it.k === 'img') return 168; if (it.k === 'typing') return 46; if (it.k === 'seen') return 20; return 50; }
  function dmLayout(items, yMax = 520) {
    let y = 118; const L = [];
    items.forEach(it => { const a = it.a === undefined ? 1 : it.a; if (a <= 0) return; const h = itemH(it) * E.out3(clamp(a * 1.4)); L.push({ it, y, h: itemH(it), a }); y += h + 10; });
    const scroll = Math.max(0, y - yMax);
    return { L, scroll };
  }
  function dm(c, items, o = {}) {
    fillRR(c, 0, 0, PW, PH, 0, '#fff'); statusBar(c, o.tm || '2:14');
    // header
    c.beginPath(); c.moveTo(30, 82); c.lineTo(20, 92); c.lineTo(30, 102); c.strokeStyle = C.m; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    circle(c, 62, 92, 18, '#E8D9C4'); text(c, 'K', 62, 98, 16, { an: 'center', wt: 800, fill: '#7a5a3a', ls: 0 });
    text(c, 'Kemi', 90, 98, 17, { wt: 800, ls: -.2 });
    c.fillStyle = C.s2; c.fillRect(0, 118 - 8, PW, 1);
    const { L, scroll } = dmLayout(items, o.yMax);
    c.save(); c.beginPath(); c.rect(0, 112, PW, PH - 112 - 70); c.clip(); c.translate(0, -scroll - (o.extraScroll || 0));
    L.forEach(({ it, y, a }) => {
      const e = E.out3(clamp(a * 1.4)); c.save(); c.globalAlpha *= clamp(a * 2) * (o.dim ? 1 - o.dim * .45 : 1);
      if (it.k === 'in' || it.k === 'out') {
        setFont(c, 18, 500, 0); const w = c.measureText(it.text).width + 34, me = it.k === 'out';
        const x = me ? PW - 16 - w : 16;
        c.translate(x + (me ? w : 0), y + 25); c.scale(lerp(.7, 1, e), lerp(.7, 1, e)); c.translate(-(x + (me ? w : 0)), -(y + 25));
        fillRR(c, x, y, w, 50, 24, me ? C.m : C.s1); text(c, it.text, x + 17, y + 32, 18, { wt: 500, fill: me ? '#fff' : C.m, ls: 0 });
      } else if (it.k === 'img') {
        const x = PW - 16 - 168;
        if (it.hide) { c.restore(); return; }
        photo(c, it.img, x, y, 168, 168, 18);
        if (it.sending !== undefined && it.sending < 1) { fillRR(c, x, y, 168, 168, 18, `rgba(255,255,255,${(.55 * (1 - it.sending)).toFixed(3)})`); spinner(c, x + 84, y + 84, 14, it.sending * 1.6); }
        else if (it.sending !== undefined) check(c, x + 148, y + 148, 10, C.l, C.m);
      } else if (it.k === 'typing') {
        fillRR(c, 16, y, 70, 46, 23, C.s1);
        for (let k = 0; k < 3; k++) { const ph = ((o.ph || 0) * 2.2 - k * .18) % 1, b = ph > 0 && ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0; c.globalAlpha = clamp(a * 2) * (.45 + .55 * b); circle(c, 36 + k * 15, y + 22 - 3 * b, 4.8, C.s5); }
      } else if (it.k === 'seen') {
        text(c, it.text || 'Seen', PW - 18, y + 14, 12.5, { an: 'right', wt: 600, fill: C.s5, ls: 0 });
      }
      c.restore();
    });
    c.restore();
    // input bar
    c.fillStyle = C.s2; c.fillRect(0, PH - 70, PW, 1);
    fillRR(c, 16, PH - 58, PW - 32, 42, 21, C.s1); text(c, 'Message…', 34, PH - 31, 15, { wt: 500, fill: C.s5, ls: 0 });
    return { L, scroll };
  }

  // gallery bottom sheet; sel: indices already sent (dimmed + check); fly: index lifting now
  const GAL = ['tote_black', 'tote_tan', 'tote_brown', 'scarf_indigo', 'tote_black@d', 'tote_tan@d', 'scarf_cream', 'hero', 'hero@d'];
  function galleryRect(i, y0) { const gw = (PW - 5 * 4) / 4; return [4 + (i % 4) * (gw + 4), y0 + 58 + Math.floor(i / 4) * (gw + 4), gw, gw]; }
  function gallery(c, y0, o = {}) {
    c.save(); c.shadowColor = 'rgba(11,20,55,.25)'; c.shadowBlur = 30; c.shadowOffsetY = -8;
    fillRR(c, 0, y0, PW, PH - y0 + 40, 22, '#fff'); c.restore();
    fillRR(c, PW / 2 - 22, y0 + 10, 44, 5, 3, C.s2);
    text(c, 'Recents', 18, y0 + 44, 16, { wt: 800, ls: -.2 });
    GAL.forEach((k, i) => {
      const [x, y, w, h] = galleryRect(i, y0); photo(c, k, x, y, w, h, 6);
      if (o.sent && o.sent.includes(i)) { fillRR(c, x, y, w, h, 6, 'rgba(255,255,255,.45)'); check(c, x + w - 16, y + 16, 10); }
    });
  }

  // ---------------------------------------------------------------- notification card (screen space)
  function notif(ctx, x, y, w, o) {
    const h = o.h || 128, sc = o.sc === undefined ? 1 : o.sc;
    ctx.save(); ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.35)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18; fillRR(ctx, 0, 0, w, h, 34, 'rgba(255,255,255,.97)'); ctx.restore();
    if (o.selmo) { ctx.drawImage(A.logo, 26, h / 2 - 34, 68, 68); }
    else { fillRR(ctx, 26, h / 2 - 34, 68, 68, 18, C.m); const cx = 60, cy = h / 2; ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); ctx.roundRect(-17, -14, 34, 25, 9); ctx.moveTo(-8, 11); ctx.lineTo(-12, 19); ctx.lineTo(2, 11); ctx.fillStyle = C.l; ctx.fill(); ctx.restore(); }
    const ty = o.body2 ? h / 2 - 28 : h / 2 - 14;
    text(ctx, o.title, 116, ty, 28, { wt: 800, ls: -.3 });
    text(ctx, o.when || 'now', w - 28, ty, 22, { an: 'right', wt: 500, fill: C.s5, ls: 0 });
    text(ctx, o.body, 116, ty + 40, 26, { wt: o.body2 ? 700 : 500, fill: o.body2 ? C.m : C.s6, ls: 0 });
    if (o.body2) text(ctx, o.body2, 116, ty + 76, 25, { wt: 500, fill: C.s6, ls: 0 });
    ctx.restore();
  }

  // ---------------------------------------------------------------- task windows (neutral; not Selmo screens)
  function win(ctx, x, y, w, h, title, ic, body, o = {}) {
    ctx.save(); ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.4)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24; fillRR(ctx, x, y, w, h, 28, '#fff'); ctx.restore();
    ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip();
    ctx.fillStyle = C.st; ctx.fillRect(x, y, w, 76);
    ['#d5d9e6', '#d5d9e6', '#d5d9e6'].forEach((col, i) => circle(ctx, x + 32 + i * 24, y + 38, 7, col));
    icon(ctx, ic, x + 128, y + 38, 30, C.m);
    text(ctx, title, x + 152, y + 49, 30, { wt: 800, ls: -.4 });
    ctx.fillStyle = C.s2; ctx.fillRect(x, y + 76, w, 2);
    body(ctx, x, y + 78, w, h - 78);
    ctx.restore(); ctx.restore();
  }

  // ---------------------------------------------------------------- comment box (neutral)
  function comments(ctx, x, y, w, o) {
    const h = 640;
    ctx.save(); ctx.shadowColor = 'rgba(3,6,20,.4)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24; fillRR(ctx, x, y, w, h, 36, '#fff'); ctx.restore();
    text(ctx, 'Comments', x + w / 2, y + 62, 30, { an: 'center', wt: 800, ls: -.3 });
    ctx.fillStyle = C.s2; ctx.fillRect(x, y + 92, w, 2);
    let cy = y + 132;
    const row = (av, name, body, a, sel, bodyCol) => {
      if (a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a * 1.5); const dy = (1 - E.out3(a)) * 20;
      if (sel) ctx.drawImage(A.logo, x + 30, cy + dy - 4, 64, 64); else { circle(ctx, x + 62, cy + 28 + dy, 32, '#E8D9C4'); text(ctx, av, x + 62, cy + 38 + dy, 26, { an: 'center', wt: 800, fill: '#7a5a3a', ls: 0 }); }
      text(ctx, name, x + 112, cy + 22 + dy, 24, { wt: 800, ls: -.2 });
      body.forEach((ln, i) => rich(ctx, ln, x + 112, cy + 60 + i * 36 + dy, 27, { wt: 600, fill: bodyCol || C.m, hb: C.l, hf: C.m }));
      ctx.restore(); cy += 60 + body.length * 36 + 22;
    };
    row('T', 'tolu.makes', ['Love this! 😍'], 1);
    if (o.posted > 0) row('Y', 'You', ['*WEBSITE*'], o.posted);
    if (o.reply > 0) row('', 'Selmo', ['Thanks! A member of our team', 'will reach out to guide you.'], o.reply, 1, C.s6);
    // input
    const iy = y + h - 96;
    ctx.fillStyle = C.s2; ctx.fillRect(x, iy - 18, w, 2);
    fillRR(ctx, x + 26, iy, w - 52, 70, 35, C.s1);
    const typed = o.typed || '';
    if (typed) text(ctx, typed, x + 58, iy + 46, 30, { wt: 700, ls: 0 }); else text(ctx, 'Add a comment…', x + 58, iy + 46, 28, { wt: 500, fill: C.s5, ls: 0 });
    if (o.caret) { setFont(ctx, 30, 700, 0); const tw0 = typed ? ctx.measureText(typed).width : 0; ctx.fillStyle = C.m; ctx.fillRect(x + 60 + tw0, iy + 20, 3, 36); }
    fillRR(ctx, x + w - 96, iy + 9, 52, 52, 26, typed ? C.m : C.s2);
    ctx.save(); ctx.translate(x + w - 70, iy + 35); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.moveTo(2, -7); ctx.lineTo(9, 0); ctx.lineTo(2, 7); ctx.strokeStyle = typed ? C.l : '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    return h;
  }

  return { init(a, m) { A = a; M = m; }, surf, PW, PH, phone, profile, store, storeRect, dm, dmLayout, itemH, gallery, galleryRect, GAL, notif, win, comments, photo, img, check, spinner, tap, icon, statusBar };
})();
