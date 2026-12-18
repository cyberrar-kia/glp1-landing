/* Selmo · "Meet Amaka" · 9:16 master timeline (v4: midnight story + the whole platform).
   Single source of truth for picture (index.html) and sound (audio/*.py reads timeline.json,
   written by `node tools/export_timeline.js`). Times are seconds.
   Picture is timed to the narration: vo/vo.js holds every word of the approved script with the time it is
   spoken in the ElevenLabs take (measured by an independent Scribe transcription of the downloaded file).
   Music grid: 119.13 BPM. Amaka's reveal (the drop) lands on "Meet"; the platform's second peak lands on
   "With Selmo", exactly eleven bars later. */
(function (root) {
  const VO = typeof window !== 'undefined' ? Function('return VO')() : require('./vo/vo.js');   // vo.js loads first in the page
  const norm = s => s.toLowerCase().replace(/[^a-z']/g, '');
  // when a phrase of the script is spoken: V('Meet Amaka.') -> {s, e}; k picks the k-th occurrence
  const V = (phrase, k = 0) => {
    const p = phrase.split(/\s+/).map(norm), W = VO.words;
    for (let i = 0; i + p.length <= W.length; i++) {
      if (p.every((x, j) => norm(W[i + j].w) === x) && k-- === 0) return { s: W[i].s, e: W[i + p.length - 1].e, i };
    }
    throw new Error('not in narration: ' + phrase);
  };
  const s = (p, k) => V(p, k).s, e = (p, k) => V(p, k).e;
  const DROP = s('Meet Amaka.'), BAR = (s('With Selmo,') - DROP) / 11, BEAT = BAR / 4, BPM = 60 / BEAT;
  const b = k => +(DROP + k * BEAT).toFixed(4);                                       // beat k from the drop

  const TL = {
    fps: 30, W: 1080, H: 1920, duration: 86.63,
    bpm: BPM, beat: BEAT, drop: DROP, b,

    scenes: [
      { id: 'S1', name: 'Midnight: shopping / asleep', t0: 0.0, t1: s('But what') },
      { id: 'S2', name: 'The message crosses the city', t0: s('But what'), t1: s('Or you\'re') },
      { id: 'S3', name: 'Busy all day', t0: s('Or you\'re'), t1: s('a potential') },
      { id: 'S4', name: 'The sale slips', t0: s('a potential'), t1: s('even when') },
      { id: 'S5', name: 'Meet Amaka', t0: s('even when'), t1: s('She lives') },
      { id: 'S5b', name: 'Where she lives', t0: s('She lives'), t1: s('She answers') },
      { id: 'S6', name: 'The midnight sale', t0: s('She answers'), t1: s('So you wake') },
      { id: 'S7', name: 'Morning: the order', t0: s('So you wake'), t1: s("But Selmo doesn't") },
      { id: 'S8', name: 'More than a sales agent', t0: s("But Selmo doesn't"), t1: s('With Selmo,') },
      { id: 'S9', name: 'Store · inventory · invoices · payments · delivery', t0: s('With Selmo,'), t1: s('Your online store,', 1) },
      { id: 'S10', name: 'One system', t0: s('Your online store,', 1), t1: s('So you can') },
      { id: 'S11', name: 'More time', t0: s('So you can'), t1: s('Ready to') - 0.3 },
      { id: 'S12', name: 'Sign up', t0: s('Ready to') - 0.3, t1: s('Selmo.', 3) - 0.25 },
      { id: 'S13', name: 'Selmo', t0: s('Selmo.', 3) - 0.25, t1: 86.63 },
    ],

    // ---- S1: 11:47 PM. Top: Tobi shopping on Nkem's store. Bottom: Nkem asleep. Then into Tobi's phone.
    s1: {
      slam: [0.0, 0.55],                                  // the two halves land
      clock: 0.35,                                        // 11:47 PM chip on the seam
      scroll: [0.25, 1.6],                                // Tobi scrolls the store (top half)
      merge: [s('Your next') - 0.1, s('Your next') + 0.75],  // the top half takes the screen: we are in Tobi's phone
      tapTile: s('customer') + 0.15, open: [s('customer') + 0.2, s('could be') + 0.15],
      tapMsg: s('message') - 0.05,                        // "Message" (chat with the store)
      compose: [s('message') + 0.15, s('from buying.') - 0.1], send: s('buying.') + 0.05,
      flyA: s('buying.') + 0.25, flyB: s('But what') + 0.3,
    },
    // ---- S2: the message travels over the rooftops and in through her window; her phone wakes on the nightstand
    s2: {
      city: [s('buying.') + 0.25, s('in…') + 0.3],
      window: s('in…') - 0.05,
      buzz: [s('in…') + 0.35, s('in…') + 1.25],
      focus: [s('asleep?') - 0.15, s('asleep?') + 0.5],    // focus racks from the phone to her
      tm: '11:47 PM',
    },

    // ---- S3: the day she can't answer either. Whips land on the words
    s3: {
      whipIn: [s("Or you're") - 0.12, s("Or you're") + 0.35],
      ask: s('another customer.') - 0.1,                   // the customer at the counter asks
      totes: [s('customer.', 1) + 0.05, s('customer.', 1) + 0.19, s('customer.', 1) + 0.33],
      whips: [[s('Packing') - 0.3, s('Packing') + 0.1], [s('Arranging') - 0.3, s('Arranging') + 0.1]],
      tape: [s('orders.') - 0.05, s('orders.') + 0.4],
      label: s('deliveries.') + 0.25,
      pull: [s('And somewhere') - 0.1, s('And somewhere') + 0.85],     // pull back: three jobs, one person
      push: [s('all that,') - 0.1, s('a potential') - 0.3],             // focus on the unanswered chats
      badge: [[s('another') + 0.1, 3], [s('orders.') + 0.2, 6], [s('deliveries.') + 0.4, 9], [s('somewhere') + 0.3, 14]],
    },

    // ---- S4: back at midnight. Tobi is about to leave; then the business answers
    s4: {
      whipBack: [s('a potential') - 0.35, s('a potential') + 0.1],
      m2: s('a potential') + 0.12,
      typeA: s('sale') - 0.15, typeB: s('lost.') + 0.2, text: "Ok never mind, I'll just check anoth",
      dimA: s('gets') - 0.1, dimB: e('lost.'),
      dots: s('What if'),
      backA: s('your business') + 0.25, backB: s('respond,') + 0.2,
    },

    // ---- S5: the dots float up into the night; the middle one becomes the moon; Amaka rises
    s5: {
      push: [s('even when') - 0.05, s('even when') + 0.5],
      pings: [b(-1.5), b(-1), b(-0.5)],
      disc: DROP, rise: [s('Amaka.') - 0.2, s('Amaka.') + 0.45],
      gesture: s('Amaka.'),
    },
    // ---- S5b: she lives in your WhatsApp, your Instagram and your online store
    s5b: {
      side: [s('She lives') - 0.1, s('She lives') + 0.6],
      ch: [s('WhatsApp,'), s('Instagram'), s('online store.')],
      into: [s('She answers') - 0.45, s('She answers') + 0.15],     // the WhatsApp phone comes forward: the sale
    },

    // ---- S6: the conversation (11:53 PM). who: c = Tobi, a = Nkem Studio (Amaka, as the shop)
    s6: {
      cardIn: s('She answers') - 0.2,
      msgs: [
        { id: 'A1', who: 'a', t: s('She answers') + 0.06, lines: ['Hi Tobi! So sorry for the wait 🙏🏾', "Yes, it's still available."] },
        { id: 'C2', who: 'c', t: s('customer questions,') + 0.3, lines: ['Do you have it in brown?', 'And how much to Lekki?'] },
        { id: 'TY1', who: 'a', k: 'typ', t: s('customer questions,') + 0.75, end: s('checks') },
        { id: 'A2', who: 'a', t: s('checks'), lines: ['Brown just sold out, but black', 'and tan are in stock 👌🏾'] },
        { id: 'TY2', who: 'a', k: 'typ', t: s('checks') + 0.85, end: s('calculates') },
        { id: 'A3', who: 'a', t: s('calculates'), lines: ['Delivery to Lekki is ₦2,500.'] },
        { id: 'C3', who: 'c', t: s('calculates') + 0.95, lines: ['Black. But 35k is too much o', 'Do 30 for me abeg 🙏🏾'] },
        { id: 'TY3', who: 'a', k: 'typ', t: s('handles') - 0.45, end: s('handles') + 0.05 },
        { id: 'A4', who: 'a', t: s('handles') + 0.05, lines: ["I can't do 30, but I can do", "₦32,000. That's my best price 🤝🏾"] },
        { id: 'C4', who: 'c', t: s('within your limits,') + 0.45, lines: ['Deal! 🙌🏾'] },
        { id: 'TY4', who: 'a', k: 'typ', t: s('within your limits,') + 0.8, end: s('and helps') },
        { id: 'A5', who: 'a', t: s('and helps'), lines: ["Here's your payment link 👇🏾"] },
        { id: 'PAY', who: 'a', k: 'pay', t: s('customers complete') - 0.1 },
      ],
      // the seller's limit: list ₦35,000, at most 10% off (floor ₦31,500). ₦30,000 is refused, ₦32,000 offered.
      price: { list: 35000, floor: 31500, ask: 30000, offer: 32000, delivery: 2500 },
      limit: [s('within your limits,') - 0.05, s('within your limits,') + 1.0],
      payTap: s('their orders.') - 0.05,
    },

    // ---- S7: night turns to morning; the order is waiting
    s7: {
      out: [s('their orders.') + 0.25, s('So you wake') + 0.1],        // chat leaves, back to the bedroom
      dawn: [s('So you wake') - 0.1, s('up to new') + 0.2],            // moonlight -> morning light, 11:53 PM -> 7:00 AM
      alert: s('new orders,') - 0.05,
      push: [s('not missed') - 0.1, e('messages.') + 0.3],
    },
    // ---- S8: through the alert into Selmo
    s8: {
      through: [s("But Selmo doesn't") - 0.15, s("But Selmo doesn't") + 0.55],
      reveal: [s('just give') - 0.1, e('sales agent.', 1) + 0.1],     // pull back: the whole platform, around the order
    },
    // ---- S9: each part of Selmo, doing its job. Camera flies panel to panel.
    s9: {
      store: { fly: [s('With Selmo,') - 0.2, s('With Selmo,') + 0.45], type: [s('you can') - 0.1, s('build') + 0.2], reg: s('your own') + 0.05,
        build: [s('online store', 1) - 0.1, s('in minutes.') + 0.1], live: s('minutes.') + 0.1 },
      inv: { fly: [s('Manage') - 0.35, s('Manage') + 0.25], rows: s('products'), sale: s('inventory') + 0.1, restock: s('one place.') - 0.1 },
      inv2: s('one place.'),
      invoice: { fly: [s('Generate') - 0.35, s('Generate') + 0.25], icon: s('invoices') - 0.05, search: s('for your'), add: s('customers', 1) + 0.1,
        name: s('with ease.') - 0.25, send: s('ease.') + 0.05, link: s('ease.') + 0.4 },
      pay: { fly: [s('Receive') - 0.35, s('Receive') + 0.25], method: s('payments,') + 0.1, alert: s('and keep') - 0.1, wallet: s('track'), chart: s('your sales.') },
      ship: { fly: [s('And send') - 0.35, s('And send') + 0.25], tap: s('out your') + 0.05, booked: s('orders through') + 0.1,
        partners: s('logistics partners,') - 0.1, local: s('locally'), intl: s('internationally.') },
    },
    // ---- S10: the parts light as they are named, then fold into one system
    s10: {
      pull: [s('Your online store,', 1) - 0.25, s('Your online store,', 1) + 0.6],
      stops: [s('store,', 2), s('inventory,', 1), s('orders, payments'), s('payments and', 1), s('delivery, all')],
      together: [s('all working'), s('in one system.')],
      collapse: [s('in one system.'), s('system.') + 0.4],
    },
    // ---- S11: more time (the approved "Today" card)
    s11: {
      dayIn: [e('system.') + 0.05, s('spend less') + 0.1],
      fold: [s('less time'), s('managing the busywork,'), s('busywork,') + 0.25],
      grow: [s('more time') - 0.1, s('growing') + 0.25],
      items: [s('growing') + 0.15, s('your business.', 1) - 0.05, s('your business.', 1) + 0.25],
      out: [s('Ready to') - 0.45, s('Ready to') - 0.1],
    },
    // ---- S12: the call to action (navy). Sign-up is primary; comment AMAKA is the secondary invitation, said and shown.
    s12: {
      in: [s('Ready to') - 0.3, s('Ready to') + 0.15],
      l1: s('Ready to'), l2: s('Get started'), pill: s('Tap the'), arrow: s('button below.'),
      comment: e('to get started.') + 0.15,   // the small reminder takes over as the spoken card leaves
      out: [s('Selmo.', 3) - 0.3, s('Selmo.', 3) + 0.05],
      showComment: true,
    },
    // ---- S13: lockup (light). Visually distinct from the CTA.
    s13: { logo: s('Selmo.', 3), tagA: s('Sell better') - 0.05, hl: s('automation.') + 0.05, url: e('automation.') + 0.3, end: 86.63 },
  };

  // ---------------- subtitles: the approved script, exactly, in short cards; each word appears as it is spoken.
  // Every word is checked against the narration, in order, so a card can never say something the voice does not.
  // *...* marks the brand emphasis.
  const CARDS = [
    ["It's midnight."],
    ['Your next customer could be', 'one message away from buying.'],
    ['But what happens when', 'that message comes in…'],
    ["and you're asleep?"],
    ["Or you're attending to", 'another customer.'],
    ['Packing orders.'],
    ['Arranging deliveries.'],
    ['And somewhere in all that,', 'a potential sale gets lost.'],
    ['What if your business could', "respond, even when you can't?"],
    { big: 1, ink: 1, lines: ['Meet Amaka.', 'Your *AI sales agent.*'] },
    ['She lives right inside', 'your WhatsApp,'],
    ['your Instagram', 'and your online store.'],
    ['She answers', 'customer questions,'],
    ['checks product', 'availability,'],
    ['calculates', 'delivery fees,'],
    ['handles negotiations', 'within your limits,'],
    ['and helps customers', 'complete their orders.'],
    ['So you wake up to new orders,', 'not missed messages.'],
    ['But Selmo doesn’t just give you', 'a sales agent.'],
    ['With Selmo, you can build your', 'own online store in minutes.'],
    ['Manage your products and', 'inventory from one place.'],
    ['Generate invoices for', 'your customers with ease.'],
    ['Receive payments, and', 'keep track of your sales.'],
    ['And send out your', "customers' orders"],
    ['through your favourite', 'logistics partners,'],
    ['locally and internationally.'],
    ['Your online store,', 'inventory, orders,'],
    ['payments and delivery,'],
    ['all working together', 'in *one system.*'],
    ['So you can spend less time', 'managing the busywork,'],
    ['and more time', 'growing your business.'],
    { cta: 1, lines: ['Ready to run your', 'business smarter?'] },
    { cta: 1, lines: ['Get started', 'with Selmo today.'] },
    { cta: 1, lines: ['Tap the sign-up', 'button below.'] },
    { cta: 1, lines: ['Or comment *AMAKA*', 'to get started.'] },
    { lockup: 1, lines: ['Selmo.'] },                                         // the logo says it
    { lockup: 1, lines: ['Sell better with', 'full business *automation.*'] }, // the tagline says it
  ];
  {
    let i = 0; const W = VO.words, out = [];
    const same = (a, b) => a === b || a.replace(/’/g, "'") === b.replace(/’/g, "'");
    for (const c0 of CARDS) {
      const c = Array.isArray(c0) ? { lines: c0 } : c0;
      let hl = false;
      const lines = c.lines.map(ln => ln.split(' ').map(tok => {
        const w = tok.replace(/\*/g, '');
        if (tok.startsWith('*')) hl = true; const h = hl; if (tok.endsWith('*')) hl = false;
        const v = W[i++];
        if (!v || !same(v.w, w)) throw new Error(`subtitle "${w}" does not match narration "${v && v.w}"`);
        return { w: v.w, s: v.s, e: v.e, hl: h };
      }));
      const f = lines[0][0], l = lines[lines.length - 1].slice(-1)[0];
      out.push({ lines, t0: f.s - 0.12, t1: l.e + 0.3, big: !!c.big, ink: c.ink, lockup: !!c.lockup, cta: !!c.cta });
    }
    if (i !== W.length) throw new Error('subtitles cover ' + i + ' of ' + W.length + ' words');
    out.forEach((c, k) => { const n = out[k + 1]; if (n && c.t1 > n.t0 - 0.2) c.t1 = n.t0 - 0.2; });     // gone before the next card's first word
    TL.subs = out;
  }

  // Sound cues (names map to audio/build.py). Sparse on purpose: a sound only where something real happens.
  const S = [];
  const add = (t, name, o = {}) => S.push(Object.assign({ t: +t.toFixed(4), name }, o));
  const s1 = TL.s1, s2 = TL.s2, s3 = TL.s3, s4 = TL.s4, s5 = TL.s5, s6 = TL.s6, s7 = TL.s7, s9 = TL.s9;
  add(0, 'night_room', { dur: s1.merge[0] + 0.6 });                   // bedroom tone under the split
  add(s1.slam[0] + 0.02, 'open_hit');                                  // the two halves land
  add(s1.tapTile, 'glass_tap', { v: 0.5 });
  add(s1.tapMsg, 'glass_tap', { v: 0.6 });
  add(s1.compose[0], 'thumb_typing', { dur: s1.compose[1] - s1.compose[0] });
  add(s1.send, 'msg_send');
  add(s2.city[0], 'night_city', { dur: s2.city[1] - s2.city[0] + 0.4 });
  add(s2.window - 0.1, 'night_room', { dur: s3.whipIn[0] - s2.window + 0.2 });
  add(s2.buzz[0], 'phone_buzz');
  add(s3.whipIn[0], 'whip');
  add(s3.whipIn[0] + 0.2, 'shop_day', { dur: s4.whipBack[0] - s3.whipIn[0] });
  s3.totes.forEach((t, i) => add(t, 'tote_down', { v: 0.8 - i * 0.12, i }));
  add(s3.tape[0], 'tape');
  add(s3.label, 'label_slap');
  add(s3.whips[0][0], 'whip', { v: 0.6 }); add(s3.whips[1][0], 'whip', { v: 0.6 });
  add(s4.whipBack[0], 'whip', { v: 0.7 });
  add(s4.whipBack[1], 'night_room', { dur: s5.disc - s4.whipBack[1] });
  add(s4.typeA, 'thumb_typing', { dur: s4.typeB - s4.typeA });
  add(s4.backA, 'backspace', { dur: s4.backB - s4.backA });
  s5.pings.forEach((t, i) => add(t, 'ping_off', { i }));
  add(s5.disc, 'drop');
  add(e('Amaka.') + 0.03, 'motif_amaka');
  TL.s5b.ch.forEach((t, i) => add(t, 'channel', { i }));              // three different, original tones
  s6.msgs.forEach(m => { if (m.k === 'typ') return; if (m.k === 'pay') return add(m.t, 'card'); add(m.t, m.who === 'a' ? 'reply' : 'incoming', { v: 0.7 }); });
  add(s6.limit[0] + 0.2, 'tick', { v: 0.5 });
  add(s6.payTap, 'glass_tap');
  add(s7.dawn[0], 'morning', { dur: TL.s8.through[1] - s7.dawn[0] + 0.5 });
  add(s7.alert, 'order_alert');
  add(TL.s8.through[0], 'push_through');
  add(s9.store.type[0], 'keys', { dur: s9.store.type[1] - s9.store.type[0] });
  add(s9.store.reg, 'confirm');
  add(s9.store.live, 'store_live');
  add(s9.inv.sale, 'counter_flick');
  add(s9.inv.restock, 'counter_flick', { v: 0.7 });
  add(s9.invoice.icon, 'glass_tap', { v: 0.5 });
  add(s9.invoice.send, 'paper_slide');
  add(s9.pay.method, 'glass_tap', { v: 0.5 });
  add(s9.pay.alert, 'payment_success');
  add(s9.ship.tap, 'glass_tap', { v: 0.6 });
  add(s9.ship.booked, 'confirm');
  add(s9.ship.local - 0.25, 'moto_away');            // the rider leaves the studio on the route map
  TL.s10.stops.forEach((t, i) => add(t, 'stop', { i }));
  add(TL.s10.collapse[0], 'gather');
  add(TL.s11.grow[0], 'bloom');
  add(TL.s12.in[0], 'cta_hit');
  add(TL.s12.pill, 'pill');
  add(TL.s13.logo, 'logo_hit');
  add(b(118), 'motif_selmo');                                          // the sign-off, after the last word
  TL.sfx = S.sort((a, b2) => a.t - b2.t);

  if (typeof module !== 'undefined' && module.exports) module.exports = TL; else root.TL = TL;
})(typeof self !== 'undefined' ? self : this);
