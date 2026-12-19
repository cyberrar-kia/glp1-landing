/* Selmo · Advert 02 "Why are you still running your business without a website?" · 9:16 master timeline.
   Single source of truth for picture (index.html) and sound (audio/build.py reads timeline.json, written by
   `node tools/export_timeline.js`). Times are seconds, all taken from the words of the narration:
   vo/vo.js holds every word of the approved script with the time it is spoken in narration_final.flac. */
(function (root) {
  const VO = typeof window !== 'undefined' ? Function('return VO')() : require('../vo/vo.js');
  const norm = s => s.toLowerCase().replace(/[^a-z0-9']/g, '');
  const V = (phrase, k = 0) => {
    const p = phrase.split(/\s+/).map(norm), W = VO.words;
    for (let i = 0; i + p.length <= W.length; i++)
      if (p.every((x, j) => norm(W[i + j].w) === x) && k-- === 0) return { s: W[i].s, e: W[i + p.length - 1].e, i };
    throw new Error('not in narration: ' + phrase);
  };
  const s = (p, k) => V(p, k).s, e = (p, k) => V(p, k).e;
  const END = 90.64;                                  // = length of vo/narration_final.flac

  const TL = {
    fps: 30, W: 1080, H: 1920, duration: END, V, s, e,
    scenes: [
      { id: 'S1', name: 'Hook', t0: 0, t1: s('Think about') - 0.2 },
      { id: 'S2', name: 'The DM problem', t0: s('Think about') - 0.2, t1: e('gallery.') + 0.05 },
      { id: 'S3', name: 'The customer leaves; what if', t0: e('gallery.') + 0.05, t1: s("That's exactly") - 0.2 },
      { id: 'S4', name: 'Your own store', t0: s("That's exactly") - 0.2, t1: s("But here's") - 0.25 },
      { id: 'S5', name: 'The other headache', t0: s("But here's") - 0.25, t1: s('Imagine') - 0.2 },
      { id: 'S6', name: 'One dashboard', t0: s('Imagine') - 0.2, t1: s('And getting') - 0.15 },
      { id: 'S7', name: 'Getting started', t0: s('And getting') - 0.15, t1: s("If you're") - 0.25 },
      { id: 'S8', name: 'Sign up · comment WEBSITE · Selmo', t0: s("If you're") - 0.25, t1: END },
    ],

    // ---- S1: the shop, the question, the empty website frame, FREE in under five minutes
    s1: {
      push: [0, s('without') - 0.15],                     // into her phone
      through: [s('business') - 0.05, s('without') + 0.05], // the phone fills the frame
      empty: s('without') + 0.05,                         // the empty website frame draws itself
      fill: [s('create') - 0.05, e('minutes?') - 0.2],    // products fill the frame: the store assembles
      timer: s('less'), free: s('FREE'),
      out: [s('Think') - 0.3, s('Think') + 0.05],         // whip to the shop
    },
    // ---- S2: a customer messages; DMs; photos one by one from the gallery
    s2: {
      clip0: s('customer') - 1.12,                        // face clip frame 0; at clip time 1.0 s her DM bubble pops (before the clip's own pop-up at 1.29 s)
      notif: s('customer') - 0.12,                        // DM notification by her phone
      into: [s('They') - 0.15, s('They') + 0.25],         // into the phone: the thread
      msgs: [s('DM,') - 0.05, s('pictures,') - 0.05, s('prices') - 0.05, s('options.') - 0.25],
      sheet: s('You spent') - 0.1,                        // gallery sheet slides up
      sends: [0, 1, 2, 3, 4, 5].map(i => +(s('sending') + 0.05 + i * 0.36).toFixed(3)),
      sheetOut: e('gallery.') + 0.05,
      clock: [s('You spent'), e('gallery.')],             // 2:14 -> 2:41
    },
    // ---- S3: silence; she waits; "Ok, let me think about it."; her face falls; then what if
    s3: {
      typing: [e('gallery.') + 0.25, e('gallery.') + 1.0],
      reply: e('gallery.') + 1.0,
      face: [e('gallery.') + 1.35, s('But what') - 0.35],  // cut to her face; it falls
      fall: [e('gallery.') + 1.6, e('gallery.') + 2.15],
      back: s('But what') - 0.35,                         // back to the quiet thread
      lift: [s('that customer') - 0.05, s('everything', 1) + 0.1],   // photos lift out of the chat
      grid: [s('everything', 1) + 0.1, s('sell') + 0.2],     // and snap into a clean grid
      store: [s('without', 1) - 0.1, e('to ask you?') + 0.1],    // the storefront builds around them
    },
    // ---- S4: her store on her phone; browse, view, check, add to cart
    s4: {
      reveal: [s("That's exactly") - 0.2, s("That's exactly") + 0.6],   // pull back: it's on her phone
      super: s('own website'),
      into: [s('Customers') - 0.3, s('Customers') + 0.2],
      scroll: [s('browse') - 0.1, s('view') - 0.05],
      view: s('view'), check: s('check'), place: s('place'), tap: s('orders') - 0.02,
      supProducts: s('Customers'), supBrand: s('all in one place.') - 0.05,
    },
    // ---- S5: only one part; inventory, invoices, payments, delivery; another headache; freeze
    s5: {
      think: s("But here's") - 0.25,
      tiles: [s('having a website') - 0.2, s('only one part') + 0.3],
      only: s('only one part'),
      orders: s('Because after'),
      win: { inv: s('inventory'), invc: s('invoices'), pay: s('payments'), del: s('deliveries') },
      headache: s('And managing') - 0.08,
      crowd: [s('managing') , e('headache.')],
      super: s('another headache.'),
      freeze: e('headache.') + 0.02,
    },
    // ---- S6: five windows converge on the words; into the laptop; the dashboard; the sidebar
    s6: {
      in: s('Imagine') - 0.2,
      words: [s('your website,'), s('inventory,', 1), s('invoices,', 1), s('payments', 1), s('order management')],
      laptop: [s('all working') - 0.1, s('one place.', 1) - 0.1],
      glow: s('one place.', 1),
      into: [s("That's what") - 0.3, s("That's what") + 0.35],
      count: [s("That's what") + 0.05, e('to your business.') - 0.1],
      side: [s('With Selmo,') - 0.15, s('With Selmo,') + 0.3],
      walk: [s('you can do') - 0.05, e('dashboard.') - 0.05],
      super: s('one dashboard.'),
    },
    // ---- S7: back in the shop; a new order arrives; she packs it (silent beat)
    s7: {
      out: [s('And getting') - 0.15, s('And getting') + 0.45],
      alert: s('started is') - 0.05,
      row: s('easier') - 0.05,
      pack: e('than you think.') + 0.05,
    },
    // ---- S8: sign up; five minutes; comment WEBSITE; Selmo
    s8: {
      in: s("If you're") - 0.25,
      l1: s("If you're"), l2: s('click'), arrow: s('sign-up') - 0.05,
      store: s('create your') - 0.2, timer: [s('create your'), e('next five minutes.')],
      help: s('Prefer') - 0.25, type: [s('comment') + 0.05, e('comment WEBSITE,')], reply: s('a member'),
      logo: s('Selmo. Sell') - 0.25, tag: s('Sell better'),
    },
  };

  // ---- subtitles: the approved script, word for word, in reading-sized lines (*...* = lime emphasis)
  const CARDS = [
    ['Why are you still running', 'your business without a website'],
    ['when you can create one', 'for *FREE* in less than five minutes?'],
    ['Think about the last time a', 'customer wanted to buy from you.'],
    ['They sent you a DM,', 'asked for pictures,'],
    ['requested prices and wanted', 'to see more options.'],
    ['You spent time sending everything', 'individually from your gallery.'],
    ['But what if that customer could', 'see everything you sell'],
    ['without having to ask you?'],
    ["That's exactly what having your", 'own website makes possible.'],
    ['Customers can browse your', 'products, view pictures,'],
    ['check prices and place orders', 'all in one place.'],
    ["But here's something most", "business owners don't realise:"],
    ['having a website is', 'only one part of running'],
    ['a successful online business.'],
    ['Because after customers', 'place their orders,'],
    ['you still have inventory to manage,', 'invoices to generate,'],
    ['payments to receive and', 'deliveries to arrange.'],
    ['And managing all these separately', 'can become another headache.'],
    ['Imagine having your website,', 'inventory, invoices,'],
    ['payments and order management'],
    ['all working together', 'in one place.'],
    ["That's what Selmo brings", 'to your business.'],
    ['With Selmo, you can do all', 'this in *one dashboard.*'],
    ['And getting started is', 'easier than you think.'],
    ["If you're ready to give your", 'business its own website,'],
    ['click the *sign-up button*', 'below this video,'],
    ['create your Selmo account and get', 'your online store up and running'],
    ['in the next five minutes.'],
    ['Prefer a little help', 'getting started?'],
    ['Simply comment *WEBSITE,*', 'and a member of our team'],
    ['will reach out to guide you', 'through the process.'],
    { lockup: 1, lines: ['Selmo.'] },                                   // the lockup says it
    { lockup: 1, lines: ['Sell better with full', 'business automation.'] },
  ];
  {
    let i = 0; const W = VO.words, out = [];
    for (const c0 of CARDS) {
      const c = Array.isArray(c0) ? { lines: c0 } : c0;
      let hl = false;
      const lines = c.lines.map(ln => ln.split(' ').map(tok => {
        const w = tok.replace(/\*/g, '');
        if (tok.startsWith('*')) hl = true; const h = hl; if (tok.endsWith('*')) hl = false;
        const v = W[i++];
        if (!v || v.w !== w) throw new Error(`subtitle "${w}" does not match narration "${v && v.w}"`);
        return { w: v.w, s: v.s, e: v.e, hl: h };
      }));
      const f = lines[0][0], l = lines[lines.length - 1].slice(-1)[0];
      out.push({ lines, t0: f.s - 0.12, t1: l.e + 0.35, lockup: !!c.lockup });
    }
    if (i !== W.length) throw new Error('subtitles cover ' + i + ' of ' + W.length + ' words');
    out.forEach((c, k) => { const n = out[k + 1]; if (n && c.t1 > n.t0 - 0.12) c.t1 = n.t0 - 0.12; });
    TL.subs = out;
  }

  // ---- on-screen supers (the approved storyboard text)
  TL.supers = [
    { t0: 0.12, t1: s('without') - 0.12, lines: ['WHY ARE YOU', 'STILL…'] },
    { t0: s('without') + 0.1, t1: s('when') - 0.05, lines: ['YOUR BUSINESS DESERVES', 'A *WEBSITE.*'], size: 64 },
    { t0: TL.s4.super - 0.1, t1: s('Customers') - 0.3, lines: ['YOUR OWN', '*ONLINE STORE.*'] },
    { t0: TL.s4.supProducts, t1: s('place orders') - 0.1, lines: ['YOUR *PRODUCTS.*'] },
    { t0: TL.s4.supBrand, t1: s("But here's") - 0.35, lines: ['YOUR *BRAND.*'] },
    { t0: TL.s5.only - 0.05, t1: s('Because after') - 0.2, lines: ['ONLY *ONE PART.*'] },
    { t0: TL.s5.super - 0.05, t1: s('Imagine') - 0.3, lines: ['ANOTHER', '*HEADACHE.*'] },
    { t0: TL.s6.super - 0.05, t1: s('And getting') - 0.2, lines: ['ALL IN *ONE*', '*DASHBOARD.*'] },
  ];

  // ---- sound cues (names map to audio/build.py). Only where something real happens.
  const S = [];
  const add = (t, name, o = {}) => S.push(Object.assign({ t: +t.toFixed(4), name }, o));
  const s1 = TL.s1, s2 = TL.s2, s3 = TL.s3, s4 = TL.s4, s5 = TL.s5, s6 = TL.s6, s7 = TL.s7, s8 = TL.s8;
  add(0.0, 'hook_hit');
  add(0.05, 'shop_room', { dur: s1.through[0] + 0.3 });
  add(s1.through[0], 'push_through');
  add(s1.empty, 'hollow_tick');
  add(s1.fill[0] + 0.1, 'build_ticks', { dur: s1.fill[1] - s1.fill[0] - 0.2 });
  add(s1.free, 'free_pop');
  add(s1.timer, 'clock_tick', { dur: e('minutes?') - s1.timer });
  add(s1.out[0] - 0.4, 'riser', { dur: 0.5 });
  add(s1.out[0], 'whip');
  add(s1.out[0] + 0.1, 'shop_room', { dur: s2.into[0] - s1.out[0] });
  add(s2.notif, 'dm_notify');
  add(s2.into[0], 'push_through', { v: 0.6 });
  s2.msgs.forEach((t, i) => add(t, 'dm_in', { i }));
  add(s2.sheet, 'sheet_up');
  s2.sends.forEach((t, i) => add(t, 'photo_send', { i }));
  add(s3.typing[0], 'typing', { dur: s3.typing[1] - s3.typing[0] });
  add(s3.reply, 'dm_in', { i: 0, v: 0.7 });
  add(s3.reply + 0.15, 'leave_tone');
  add(s3.lift[0], 'reverse_swell', { dur: s3.grid[1] - s3.lift[0] });
  add(s3.grid[1] - 0.05, 'snap');
  add(s3.store[1] - 0.1, 'site_chime');
  add(s4.reveal[0], 'shimmer');
  add(s4.scroll[0], 'scroll', { dur: s4.scroll[1] - s4.scroll[0] });
  add(s4.view, 'ui_tick', { v: 0.6 }); add(s4.check, 'ui_tick', { v: 0.6 });
  add(s4.tap, 'tap_add');
  add(s5.think, 'filter_down');
  add(s5.tiles[0], 'low_thud');
  add(s5.win.inv, 'paper_scratch'); add(s5.win.invc, 'keys', { dur: 0.6 }); add(s5.win.pay, 'waiting_tick', { dur: 0.8 }); add(s5.win.del, 'dial_tone');
  add(s5.crowd[0], 'ping_pile', { dur: s5.freeze - s5.crowd[0] });
  add(s5.freeze, 'freeze_cut');
  s6.words.forEach((t, i) => add(t, 'rise_tick', { i }));
  add(s6.glow, 'dash_chord');
  add(s6.count[0], 'counter', { dur: s6.count[1] - s6.count[0] });
  add(s6.side[0], 'whoosh_soft');
  for (let i = 0; i < 6; i++) add(s6.walk[0] + i * (s6.walk[1] - s6.walk[0]) / 6, 'ui_tick', { v: 0.55, i });
  add(s7.alert, 'order_alert');
  add(s7.pack, 'paper_rustle', { dur: s8.in - s7.pack + 0.1 });
  add(s8.in, 'cta_hit');
  add(s8.arrow, 'impact_soft');
  add(s8.timer[1] - 0.05, 'timer_done');
  add(s8.type[0], 'typing', { dur: s8.type[1] - s8.type[0] }); add(s8.type[1] + 0.12, 'send_pop'); add(s8.reply, 'dm_in', { i: 2, v: 0.6 });
  add(s8.logo + 0.25, 'logo_hit');
  TL.sfx = S.sort((a, b) => a.t - b.t);

  if (typeof module !== 'undefined' && module.exports) module.exports = TL; else root.TL = TL;
})(typeof self !== 'undefined' ? self : this);
