/* Selmo · "Meet Amaka" · 9:16 master timeline.
   Single source of truth for picture (index.html) and sound (audio/*.py reads timeline.json,
   written by `node tools/export_timeline.js`). Times are seconds.
   Music grid: 112 BPM, the drop (Amaka's reveal) on a downbeat at 13.9 s.
   Musically important hits are snapped to the eighth-note grid with q(). */
(function (root) {
  const BPM = 112, BEAT = 60 / BPM, HALF = BEAT / 2, DROP = 13.9;
  const q = t => +(DROP + Math.round((t - DROP) / HALF) * HALF).toFixed(4);   // nearest eighth
  const b = k => +(DROP + k * BEAT).toFixed(4);                              // beat k from the drop

  const TL = {
    fps: 30, W: 1080, H: 1920, duration: 57.0,
    bpm: BPM, beat: BEAT, drop: DROP, q, b,

    scenes: [
      { id: 'S1', name: 'Website',            t0: 0.0,  t1: 3.0 },
      { id: 'S2', name: 'They want to ask',   t0: 3.0,  t1: 5.33 },
      { id: 'S3', name: 'You are busy',       t0: 5.33, t1: 9.08 },
      { id: 'S4', name: 'They are leaving',   t0: 9.08, t1: 12.56 },
      { id: 'S5', name: 'Meet Amaka',         t0: 12.56, t1: 17.6 },
      { id: 'S6', name: 'Amaka sells',        t0: 17.6, t1: 40.42 },
      { id: 'S7', name: 'Made the sale',      t0: 40.42, t1: 42.84 },
      { id: 'S8', name: 'Just the beginning', t0: 42.84, t1: 44.62 },
      { id: 'S9', name: 'One system',         t0: 44.62, t1: 51.94 },
      { id: 'S10', name: 'Selmo',             t0: 51.94, t1: 57.0 },
    ],

    // ---- S1 / S2
    s1: { capIn: 0.06, capOut: 2.45, tap: q(1.6), flyA: 2.35, flyB: 3.05 },
    s2: { capIn: 3.15, capOut: 5.0, m1: q(3.2) },

    // ---- S3: three stations, whips land on beats
    s3: {
      whipIn: [5.05, b(-16)],            // bubble -> banner, whip right into the seller's day
      whips: [[6.12, b(-14)], [7.19, b(-12)]],
      tape: [q(5.6), q(5.6) + 0.4],
      totes: [q(6.66), q(6.8), q(6.94)],
      label: q(8.0),
      badge: [[q(5.86), 2], [q(7.07), 4], [q(8.27), 7]],
      capIn: 5.42, lines: [[5.42, 'Packing orders.'], [6.26, 'Restocking.'], [7.33, 'Sorting deliveries.']], capOut: 8.86,
    },

    // ---- S4: the customer is about to leave
    s4: {
      whipBack: [8.8, b(-9)],           // world whips back to the chat, banner becomes "Hello??"
      m2: q(9.35), capIn: 9.5, capOut: 12.4,
      typeA: 9.9, typeB: 11.6, text: "Ok never mind, I'll just check anoth",
      dimA: 10.05, dimB: 10.75,
      dots: q(11.75), backA: 11.95, backB: 12.5,
    },

    // ---- S5: the reveal
    s5: {
      push: [12.56, 13.05],
      pings: [b(-2), b(-1.5), b(-1)],   // out-of-tune pings, then a breath, then the drop
      disc: DROP, rise: [14.1, 14.75],
      words: [[b(1), 'Meet'], [b(1.5), 'Amaka,'], [b(3), 'your'], [b(3.5), 'AI sales agent.']],
      hl: b(3.5) + 0.08,
      gesture: b(1.5),
      shrink: [17.0, 17.75],
    },

    // ---- S6: the conversation. who: c = Tobi (customer), a = Amaka
    s6: {
      cardIn: 17.0,
      msgs: [
        { id: 'TY0', who: 'a', k: 'typ', t: 17.75, end: q(18.6) },
        { id: 'A1', who: 'a', t: q(18.6), tm: '2:21 PM', lines: ['Hi Tobi! So sorry for the wait 🙏🏾', "Yes, it's still available."] },
        { id: 'C2', who: 'c', t: q(20.8), lines: ['Do you have it in brown?', 'Will my laptop fit?'] },
        { id: 'TY1', who: 'a', k: 'typ', t: q(21.9), end: q(22.6) },
        { id: 'A2', who: 'a', t: q(22.6), lines: ['Brown just sold out, but black', 'and tan are in stock. And yes,', 'it fits a 15-inch laptop 👌🏾'] },
        { id: 'C3', who: 'c', t: q(25.2), lines: ['Ok, black. How much is', 'delivery to Lekki?'] },
        { id: 'TY2', who: 'a', k: 'typ', t: q(25.9), end: q(26.4) },
        { id: 'A3', who: 'a', t: q(26.4), lines: ['Delivery to Lekki is ₦2,500.'] },
        { id: 'C4', who: 'c', t: q(28.4), lines: ['35k is too much o.', 'Do 30 for me abeg 🙏🏾'] },
        { id: 'TY3', who: 'a', k: 'typ', t: q(29.1), end: q(29.8) },
        { id: 'A4', who: 'a', t: q(29.8), lines: ["I can't do 30, but I can do", "₦32,000 for you. That's my", 'best price 🤝🏾'] },
        { id: 'C5', who: 'c', t: q(33.2), lines: ['Deal! Can I pay by transfer?'] },
        { id: 'TY4', who: 'a', k: 'typ', t: q(33.75), end: q(34.2) },
        { id: 'A5', who: 'a', t: q(34.2), lines: ['Of course! Please send your', 'delivery address 🏠'] },
        { id: 'C6', who: 'c', t: q(35.4), lines: ['12 Admiralty Way,', 'Lekki Phase 1'] },
        { id: 'TY5', who: 'a', k: 'typ', t: q(35.9), end: q(36.4) },
        { id: 'A6', who: 'a', t: q(36.4), lines: ['Thank you, Tobi! Your total is', '₦34,500. Transfer to the', 'account below 👇🏾'] },
        { id: 'ACC', who: 'a', k: 'acct', t: q(37.0) },
        { id: 'C7', who: 'c', t: q(39.2), lines: ['Sent! 🙏🏾'] },
      ],
      labels: [
        { t0: 18.4, t1: 22.3, text: 'Steps in for you.', chips: [{ t: 'Replies as you, in your name' }] },
        { t0: 22.5, t1: 26.1, text: 'Knows your stock.', chips: [{ t: 'Black · 6' }, { t: 'Tan · 3' }, { t: 'Brown · sold out', muted: 1 }] },
        { t0: 26.3, t1: 29.5, text: 'Quotes delivery.', chips: [{ t: 'Lagos · Lekki · ₦2,500' }] },
        { t0: 29.7, t1: 36.1, text: 'Negotiates for you.', chips: [{ t: 'Your limit · 10% off' }, { t: 'Offer · ₦32,000', lime: 1, at: q(29.8) + 0.5 }] },
        { t0: 36.3, t1: 40.2, text: 'Closes the sale.', chips: [{ t: 'Your account · in your name', lime: 1 }] },
      ],
      end: 40.42,
    },

    // ---- S7 / S8
    s7: { whip: [40.14, q(40.42)], alert: q(40.7), capIn: 40.72, capOut: 42.7 },
    s8: { morph: [q(42.84), q(42.84) + 0.55], capIn: 43.1, capOut: 44.45 },

    // ---- S9: one order travels through the system, a stop every two beats
    s9: {
      railIn: 44.62, capIn: 44.75, capOut: 50.7,
      stops: [b(58), b(60), b(62), b(64), b(66)],
      collapse: [b(68.5), b(71)],
    },

    // ---- S10: lockup, then CTA with Amaka
    s10: {
      logo: b(71), tagIn: b(72), move: [b(75), b(75) + 0.7],
      amaka: [b(75) + 0.28, b(75) + 0.95], cta: b(76), end: 57.0,
    },
  };

  // Sound cues (names map to audio/sfx.py voices). Built here so picture edits move the sound with them.
  const S = [];
  const add = (t, name, o = {}) => S.push(Object.assign({ t: +t.toFixed(4), name }, o));
  add(TL.s1.tap, 'tap');
  add(TL.s1.flyA + 0.1, 'swish_soft');
  add(TL.s2.m1, 'udu_low');                       // Tobi's voice: low udu on F
  add(TL.s3.whipIn[0], 'talk_glide_up');
  TL.s3.whips.forEach(w => add(w[0], 'talk_glide_up'));
  add(TL.s3.tape[0], 'tape');
  TL.s3.totes.forEach((t, i) => add(t, 'thud', { v: 0.7 - i * 0.1 }));
  add(TL.s3.label, 'slap');
  TL.s3.badge.forEach(([t]) => add(t, 'tick'));
  add(TL.s4.whipBack[0], 'talk_glide_down');
  add(TL.s4.m2, 'udu_low');
  add(TL.s4.typeA, 'typing', { dur: TL.s4.typeB - TL.s4.typeA });
  add(TL.s4.dots, 'dots');
  add(TL.s4.backA, 'backspace', { dur: TL.s4.backB - TL.s4.backA });
  TL.s5.pings.forEach((t, i) => add(t, 'ping_off', { i }));
  add(TL.s5.disc, 'drop');
  add(TL.s5.words[1][0], 'motif_amaka');
  add(TL.s5.shrink[0], 'swish_soft');
  TL.s6.msgs.forEach(m => {
    if (m.k === 'typ') return;
    add(m.t, m.who === 'a' ? 'udu_high' : 'udu_low');
  });
  TL.s6.labels.forEach(l => add(l.t0, 'chip'));
  add(TL.s7.whip[0], 'talk_glide_up');
  add(TL.s7.alert, 'alert');
  add(TL.s8.morph[0], 'swish_soft');
  TL.s9.stops.forEach((t, i) => add(t, 'stop', { i }));
  add(TL.s9.collapse[0], 'gather');
  add(TL.s10.logo, 'motif_selmo');
  add(TL.s10.move[0], 'swish_soft');
  add(TL.s10.cta, 'tap');
  TL.sfx = S.sort((a, b2) => a.t - b2.t);

  if (typeof module !== 'undefined' && module.exports) module.exports = TL; else root.TL = TL;
})(typeof self !== 'undefined' ? self : this);
