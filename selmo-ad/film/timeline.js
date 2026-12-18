/* Selmo · "Meet Amaka" · 9:16 master timeline (v3, narration-led).
   Single source of truth for picture (index.html) and sound (audio/*.py reads timeline.json,
   written by `node tools/export_timeline.js`). Times are seconds.
   Picture is timed to the narration: vo/vo.js holds every word of the approved script with the time it is
   spoken in the ElevenLabs take (measured by an independent transcription of the downloaded file).
   Music grid: 112 BPM; the drop (Amaka's reveal) lands on "Meet", exactly ten bars after frame one. */
(function (root) {
  const VO = typeof window !== 'undefined' ? Function('return VO')() : require('./vo/vo.js');   // vo.js loads first in the page
  const BPM = 112, BEAT = 60 / BPM, DROP = +(40 * BEAT).toFixed(4);                 // 21.4286
  const b = k => +(DROP + k * BEAT).toFixed(4);                                       // beat k from the drop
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

  const TL = {
    fps: 30, W: 1080, H: 1920, duration: 53.0,
    bpm: BPM, beat: BEAT, drop: DROP, b,

    scenes: [
      { id: 'S1', name: 'The store',            t0: 0.0,   t1: 3.3 },
      { id: 'S2', name: 'One message',          t0: 3.3,   t1: 5.15 },
      { id: 'S3', name: 'You are busy',         t0: 5.15,  t1: 14.85 },
      { id: 'S4', name: 'The sale slips',       t0: 14.85, t1: 19.55 },
      { id: 'S5', name: 'Meet Amaka',           t0: 19.55, t1: 24.45 },
      { id: 'S6', name: 'Amaka sells',          t0: 24.45, t1: 33.3 },
      { id: 'S7', name: 'New order',            t0: 33.3,  t1: 34.3 },
      { id: 'S8', name: "Doesn't stop there",   t0: 34.3,  t1: 35.9 },
      { id: 'S9', name: 'One system',           t0: 35.9,  t1: 42.2 },
      { id: 'S10', name: 'More time',           t0: 42.2,  t1: b(48) },
      { id: 'S11', name: 'Selmo',               t0: b(48), t1: 53.0 },
    ],

    // ---- S1: the customer finds the bag on the store and shares it to the chat
    s1: { scroll: [0.05, 0.95], tapTile: 0.98, open: [1.05, 1.6], tap: s('away'), flyA: 2.62, flyB: 3.3 },
    // ---- S2: the message is on its way
    s2: { m1: 3.0 },

    // ---- S3: the seller's day. Whips land on the words, then a pull-back to the whole business
    s3: {
      whipIn: [s('comes in') - 0.05, s('comes in') + 0.55],    // the message lands as a notification; whip into the day
      tape: [s('managing') + 0.1, s('managing') + 0.55],
      whips: [[s('Checking') - 0.3, s('Checking') + 0.1], [s('Arranging') - 0.3, s('Arranging') + 0.1]],
      totes: [s('stock.') - 0.05, s('stock.') + 0.09, s('stock.') + 0.23],
      label: s('deliveries.') + 0.25,
      pull: [s('Running') - 0.1, s('Running') + 0.95],             // pull back: three jobs, one person
      push: [s('somewhere') - 0.2, s('a potential') - 0.3],        // and somewhere in all that...
      badge: [[s('busy') + 0.05, 2], [s('stock.') + 0.3, 4], [s('deliveries.') + 0.5, 7], [s('entire') + 0.2, 11]],
      hello: s('all that,') + 0.1,                                 // Tobi follows up, unanswered
    },

    // ---- S4: the customer is about to leave
    s4: {
      whipBack: [s('a potential') - 0.35, s('a potential') + 0.1],
      m2: s('a potential') + 0.12,
      typeA: s('sale') - 0.15, typeB: s('lost.') + 0.2, text: "Ok never mind, I'll just check anoth",
      dimA: s('gets') - 0.1, dimB: e('lost.'),
      dots: s('What if'),                                          // a reply starts: the business responds
      backA: s('your business') + 0.25, backB: s('respond,') + 0.2,
    },

    // ---- S5: the reveal
    s5: {
      push: [s('even when') - 0.05, s('even when') + 0.5],
      pings: [b(-1.5), b(-1), b(-0.5)],                            // out-of-tune pings in the breath, then the drop
      disc: DROP, rise: [s('Amaka.') - 0.2, s('Amaka.') + 0.45],
      gesture: s('Amaka.'),
      shrink: [e('agent.') - 0.2, e('agent.') + 0.4],
    },

    // ---- S6: the conversation. who: c = Tobi (customer), a = Amaka. Replies land on the words that name them.
    s6: {
      cardIn: e('agent.') - 0.2,
      msgs: [
        { id: 'TY0', who: 'a', k: 'typ', t: s('What if'), end: s('She answers') + 0.06 },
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
      end: 33.9,
    },

    // ---- S7 / S8: the seller hears about it; then the order opens into the system
    s7: { whip: [s('their orders.') + 0.2, s('their orders.') + 0.62], alert: e('their orders.') + 0.05 },
    s8: { morph: [s("Selmo doesn't") - 0.05, s("Selmo doesn't") + 0.55] },

    // ---- S9: one order travels through the system; each part lights as it is named
    s9: {
      railIn: s('stop there.') - 0.1,
      stops: [s('online store,'), s('inventory,'), s('orders, payments'), s('payments'), s('delivery, all')],
      together: [s('all working'), s('in one system.')],
      collapse: [s('in one system.'), s('system.') + 0.35],
    },

    // ---- S10: more time. The day the busywork used to fill
    s10: {
      dayIn: [e('system.') + 0.05, s('spend less') + 0.1],
      fold: [s('less time'), s('managing the busywork,'), s('busywork,') + 0.25],
      grow: [s('more time') - 0.1, s('growing') + 0.25],
      items: [s('growing') + 0.15, s('your business.', 1) - 0.05, s('your business.', 1) + 0.25],
      out: [b(48) - 0.5, b(48)],
    },

    // ---- S11: lockup
    s11: { logo: b(48), tagA: s('Sell better.') - 0.05, tagB: s('Full business') - 0.05, hl: s('automation.') + 0.1, url: e('automation.') + 0.35, end: 53.0 },
  };

  // ---------------- subtitles: the approved script, exactly, in short cards; each word appears as it is spoken.
  // Lines are written out here only to choose where cards and lines break: every word is checked against the
  // narration, in order, so a card can never say something the voice does not. *...* marks the brand emphasis.
  const CARDS = [
    ['Your next customer could be', 'one message away from buying.'],
    ['But what happens when', 'that message comes in…'],
    ["and you're too busy to reply?"],
    ["You're managing orders."],
    ['Checking stock.'],
    ['Arranging deliveries.'],
    ['Running an entire business.'],
    ['And somewhere in all that,', 'a potential sale gets lost.'],
    ['What if your business could', "respond, even when you can't?"],
    { big: 1, ink: 1, lines: ['Meet Amaka.', 'Your *AI sales agent.*'] },
    ['She answers', 'customer questions,'],
    ['checks product', 'availability,'],
    ['calculates', 'delivery fees,'],
    ['handles negotiations', 'within your limits,'],
    ['and helps customers', 'complete their orders.'],
    ['But Selmo', "doesn't stop there."],
    ['Your online store,', 'inventory, orders,'],
    ['payments and delivery,'],
    ['all working together', 'in *one system.*'],
    ['So you can spend less time', 'managing the busywork,'],
    ['and more time', 'growing your business.'],
    { lockup: 1, lines: ['Selmo.'] },                                     // the logo says it
    { lockup: 1, lines: ['Sell better.', 'Full business *automation.*'] }, // the tagline says it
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
        return { w, s: v.s, e: v.e, hl: h };
      }));
      const f = lines[0][0], l = lines[lines.length - 1].slice(-1)[0];
      out.push({ lines, t0: f.s - 0.12, t1: l.e + 0.3, big: !!c.big, ink: c.ink, lockup: !!c.lockup });
    }
    if (i !== W.length) throw new Error('subtitles cover ' + i + ' of ' + W.length + ' words');
    out.forEach((c, k) => { const n = out[k + 1]; if (n && c.t1 > n.t0 - 0.2) c.t1 = n.t0 - 0.2; });     // gone before the next card's first word
    TL.subs = out;
  }

  // Sound cues (names map to audio/build.py voices). Built here so picture edits move the sound with them.
  const S = [];
  const add = (t, name, o = {}) => S.push(Object.assign({ t: +t.toFixed(4), name }, o));
  add(TL.s1.tapTile, 'tap', { v: 0.6 });
  add(TL.s1.open[0], 'swish_soft', { v: 0.6 });
  add(TL.s1.tap, 'tap');
  add(TL.s1.flyA + 0.1, 'swish_soft');
  add(TL.s2.m1, 'udu_low');                       // Tobi's voice: low udu on F
  add(TL.s3.whipIn[0], 'talk_glide_up');
  TL.s3.whips.forEach(w => add(w[0], 'talk_glide_up'));
  add(TL.s3.tape[0], 'tape');
  TL.s3.totes.forEach((t, i) => add(t, 'thud', { v: 0.7 - i * 0.1 }));
  add(TL.s3.label, 'slap');
  TL.s3.badge.forEach(([t]) => add(t, 'tick'));
  add(TL.s3.pull[0], 'air_out');
  add(TL.s3.push[0], 'air_in');
  add(TL.s3.hello, 'udu_low', { v: 0.55 });
  add(TL.s4.whipBack[0], 'talk_glide_down');
  add(TL.s4.typeA, 'typing', { dur: TL.s4.typeB - TL.s4.typeA });
  add(TL.s4.dots, 'dots');
  add(TL.s4.backA, 'backspace', { dur: TL.s4.backB - TL.s4.backA });
  add(TL.s5.push[0], 'air_in');
  TL.s5.pings.forEach((t, i) => add(t, 'ping_off', { i }));
  add(TL.s5.disc, 'drop');
  add(e('Amaka.') + 0.03, 'motif_amaka');           // answers her name, in the pause before "Your AI sales agent"
  add(TL.s5.shrink[0], 'swish_soft');
  TL.s6.msgs.forEach(m => {
    if (m.k === 'typ') return;
    if (m.k === 'pay') return add(m.t, 'chip');
    add(m.t, m.who === 'a' ? 'udu_high' : 'udu_low', { v: 0.75 });
  });
  add(TL.s6.limit[0] + 0.2, 'tick', { v: 0.5 });
  add(TL.s6.payTap, 'tap');
  add(TL.s7.whip[0], 'talk_glide_up');
  add(TL.s7.alert, 'alert');
  add(TL.s8.morph[0], 'swish_soft');
  TL.s9.stops.forEach((t, i) => add(t, 'stop', { i }));
  add(TL.s9.together[0], 'shimmer');
  add(TL.s9.collapse[0], 'gather');
  add(TL.s10.dayIn[0], 'swish_soft', { v: 0.7 });
  TL.s10.fold.forEach((t, i) => add(t, 'fold', { i }));
  add(TL.s10.grow[0], 'bloom');
  TL.s10.items.forEach(t => add(t, 'tick', { v: 0.6 }));
  add(TL.s10.out[0], 'gather_short');
  add(b(55), 'motif_selmo');                      // the sign-off, after the last word
  TL.sfx = S.sort((a, b2) => a.t - b2.t);

  if (typeof module !== 'undefined' && module.exports) module.exports = TL; else root.TL = TL;
})(typeof self !== 'undefined' ? self : this);
