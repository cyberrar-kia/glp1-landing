"""Builds docs/v3/index.html (the v3 creative direction) from the narration in film/vo/script.json
and the storyboard below. Run: python3 selmo-ad/docs/v3/build.py"""
import json, html, os
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, '../../film/vo/script.json')))
e = html.escape

def ts(t): return f"{int(t // 60)}:{t % 60:04.1f}"

# ---------------------------------------------------------------- storyboard
B = [
 ('b01', 0.0, 'Hook', '(no voice for the first half-second)',
  "Inside Nkem Studio's online store, the catalogue races upward under real motion blur.",
  "The scroll slows on a damped spring and stops dead on the Èkó Tote as the first word lands.",
  "A soft scroll texture rising, cut by one tactile tick on the stop. One muted keys chord."),
 ('b02', 2.4, 'S1', 'A customer finds exactly what they want on your online store.',
  "The tile opens into the product page. The camera pulls back to show it's on a customer's phone, tilted in 3D.",
  "Shared-element open (tile becomes hero image). Phone turns from 18° to −4° and keeps drifting. The black swatch is tapped.",
  "Tile open (paper-soft, low-passed), swatch tap."),
 ('b03', 6.6, 'S1', "They're interested. They have a question. So they message you.",
  "The product image folds into a link card inside a chat. The customer types “Hi! Will this fit a 15-inch laptop?” and sends it.",
  "Product image morphs into the link-card thumbnail. Typing at human speed under “a question”; send lands on “message you”.",
  "Sparse key taps, a bright send pop."),
 ('b04', 9.1, 'S2', "But you're busy.",
  "The sent message streaks across frame and lands as a notification on the shop owner's phone, on a bench where a box is being taped.",
  "Whip pan (0.35 s, motion-blurred) following the message. Two Selmo order alerts are already stacked under it.",
  "Phone buzz on a wooden bench, a short tape pull."),
 ('b05', 10.4, 'S2', 'Packing orders. Delivering. Restocking.',
  "The camera dollies along the bench: the box is taped and labelled LEKKI, the totes are restocked (Black 6 · Tan 3). At the edge of frame the unread badge climbs 7 → 9.",
  "One action per word. Lateral dolly, three depth planes moving at different speeds.",
  "Tape, label slap, two soft bag thumps. Notifications as muted buzzes under the voice."),
 ('b06', 15.8, 'S2', 'Meanwhile, your customer is waiting. And every unanswered message is a sale slipping away.',
  "Whip back to the customer: “Hello??” at 2:20, then a draft: “Ok never mind, I'll check another st…”. On “slipping away” the link card slides out of the chat and greys as the ground goes midnight.",
  "The metaphor is literal: the product (the sale) leaves the conversation. Ground fades stone → midnight.",
  "Music filters down to one held low note; the v2 clock ticks; a soft descending slide for the card. No whoosh."),
 ('b07', 19.6, 'S3', 'Now imagine someone who never misses a customer.',
  "Tape-stop. Everything freezes, then runs backwards: the draft deletes, “Hello??” un-sends, the clock rolls 2:20 → 2:14, the card slides back. On “never misses”, typing dots appear on the shop's side, in lime.",
  "Reverse playback of the scene we just watched, eased in and out. Half a beat of stillness before the dots.",
  "A real tape-stop on the music, a reverse swell under the rewind, then silence and the dots ticking."),
 ('b08', 22.4, 'S3', 'Meet Amaka,',
  "The lime dots merge into one disc and Amaka rises into it: the v2 reveal, kept as it was (official image, same rig, light and shadow).",
  "Slow 4% push-in during the rise; her gesture lands on her name.",
  "The drop: kick and bass enter on her name with the Amaka motif. Energy peak one."),
 ('b09', 23.3, 'S3', 'your AI sales agent.',
  "The highlight wipes across “AI sales agent”. Then an iris closes the frame into her avatar, which docks above the same chat.",
  "Iris eased over the whole move (the v2 fix), avatar travels to the label row.",
  "Music opens up fully; a soft swish on the iris."),
 ('b10', 27.4, 'S4', "She answers questions instantly. Checks what's in stock.",
  "Back at 2:14, she replies within a beat: “Hi Tobi! Yes, it fits a 15-inch laptop 👌🏾”. Tobi asks for brown. The Selmo panel under the chat shows Inventory (Black 6, Tan 3, Brown sold out) and a lime pulse runs up into her answer.",
  "The label beside her avatar rolls to each new verb. The panel flips (rotateX) to the data source she is using. Bubbles spring in with under 4% overshoot.",
  "Two receive pops (lower for Tobi, brighter for Amaka), three stock-scan ticks across the chips."),
 ('b11', 29.4, 'S4', 'Quotes the delivery fee.',
  "“Black then. Delivery to Lekki?” The panel flips to Delivery fee: a route from your store to Lekki, Lagos, and ₦2,500 rolls in. She replies “Delivery within Lagos is ₦2,500 🚚”.",
  "Route draws on, the figure rolls digit by digit.",
  "Map pin tock, number-roll clicks."),
 ('b12', 31.4, 'S4', 'Negotiates within your limits.',
  "“Do 30k for me abeg 🙏🏾”. The panel flips to Your limit: the ceiling you set (up to 10% off) drawn as a lime zone from ₦31,500 to ₦35,000. ₦30,000 lands outside it; the counter slides to ₦32,000 inside. Reply: “I can do ₦32,000. That's my best price 🤝🏾”.",
  "The offer marker bounces off the zone edge; the counter glides in on a spring.",
  "Slider glide, a soft refusal thud at 30,000, a small positive chime at 32,000."),
 ('b13', 34.0, 'S4', 'And sends a payment link to complete the order.',
  "“Deal! 🙌🏾”. She sends a payment link for this exact order: Èkó Tote · Black ₦32,000 + Delivery · Lagos ₦2,500 = ₦34,500, card, transfer or USSD. A thumb taps Pay. Cut to the shop owner's phone: “New order 🎉 ₦34,500 · Èkó Tote · Tobi A.”",
  "Pay button presses (scale 0.96). The alert drops in on the shop owner's phone; the customer side shows no made-up “payment confirmed” message.",
  "Pay tap, then the Selmo order chime (the v2 motif)."),
 ('b14', 37.6, 'S5', 'And Amaka is just one part of the system.',
  "The chat card shrinks into a module labelled Amaka, and the camera pulls back to reveal five more modules around the Selmo tile, still unlit.",
  "Dolly-out with parallax: the zoom-out is the point (she is one part of something bigger).",
  "Music drops to bass and pad for a breath; a low room swell."),
 ('b15', 44.9, 'S5', 'Selmo brings your online store, inventory, orders, payments and delivery together, in one place.',
  "Each module lights the moment it is named and its line connects to the hub, and the same order runs through them: the store's Èkó Tote, stock 6 → 5, order #2048, ₦34,500 paid by card into the Selmo Wallet, Send out for partner pickup.",
  "Five connects, one per word. On “together” every line pulses once; on “one place” the camera settles.",
  "One instrument joins per module named, building to the second energy peak; each connect is a pitched click rising up the scale."),
 ('b16', 48.9, 'S6', 'Spend less time chasing sales. More time growing your business.',
  "The modules fold into the Selmo tile (the v2 gulp) and the frame clears for type: “Less time chasing sales.” set small and struck through as it is said; “More time growing your business.” lands large.",
  "Kinetic type, one line at a time, keyed to the words. The strike draws left to right.",
  "Music resolves; a soft pen stroke on the strike."),
 ('b17', 53.0, 'S6', 'Selmo. Sell better. Full business automation.',
  "The tile becomes the official Selmo lockup and the tagline types in. Amaka returns presenting “Start free at useselmo.com” (v2 end card).",
  "Lockup move and Amaka entrance from v2. Holds 1.6 s after the last word.",
  "Sonic logo on “Selmo”; the final chord rings under the tagline."),
]

TR = [
 ('Hook → scene 1', 'The scroll stops on one product and the tile opens into its page; the camera pulls back to the phone. No cut.'),
 ('Scene 1 → 2', 'A match cut carried by one object: the sent message leaves the customer’s phone as a streak, a whip pan follows it, and it lands as a notification on the shop owner’s phone.'),
 ('Inside scene 2', 'One lateral dolly along the bench, one action per word, then a whip back to the customer.'),
 ('Scene 2 → 3', 'No cut. The world goes midnight as the sale slips away, then a tape-stop rewinds the same scene to 2:14. The typing dots on the shop’s side become the lime disc Amaka rises into.'),
 ('Scene 3 → 4', 'An iris closes into Amaka’s avatar, which docks above the same chat. It is 2:14 again, and this time she answers.'),
 ('Inside scene 4', 'The chat never moves. The label beside her rolls to the next verb and the Selmo panel under the chat flips to the data she is using.'),
 ('Scene 4 → 5', 'The chat card shrinks into a module and the camera pulls back to reveal the system around it.'),
 ('Scene 5 → 6', 'The modules fold into the Selmo tile, the frame clears for type, and the tile becomes the logo.'),
]

ARC = [('Hook + S1', 30, 'keys and shaker, light'), ('S2', 45, 'kick and log drum, busy'), ('Slipping away', 15, 'filtered to one low note'),
       ('S3 reveal', 85, 'tape-stop, then the drop'), ('S4 demo', 55, 'steady groove under the voice'), ('S5 system', 95, 'one layer per module, peak'),
       ('S6 end', 60, 'resolves to A♭, sonic logo')]

FACTS = [
 ('Answers product, pricing and delivery questions instantly, at any hour', 'Blog: “Everything Amaka does” (21 Nov 2026)'),
 ('Checks stock; says when something is sold out', 'Blog: “Sell on WhatsApp” (“quoting prices, checking stock”)'),
 ('Quotes a real delivery fee for the customer’s state, not a guess', 'Blog: “Everything Amaka does”. We show a Lagos fee for a Lekki address.'),
 ('Negotiates within a discount ceiling you set, never past it', 'Blog: “Everything Amaka does”, “Amaka AI sales assistant”'),
 ('Sends a real, trackable payment link for that exact order', 'Blog: “Everything Amaka does”, “Amaka AI sales assistant”'),
 ('Card, transfer and USSD; works with Paystack', 'useselmo.com homepage'),
 ('You are alerted the moment it is paid: customer, product, amount', 'Homepage alert mock-up “New order 🎉 ₦18,500 · Ankara set · Chidinma O.”'),
 ('One stock list for online and in-person sales', 'Blog: “Sell in person”'),
 ('Every sale lands in the Selmo Wallet', 'Blog: “Get paid fast”'),
 ('Tap Send out; a delivery partner picks up from you', 'useselmo.com homepage'),
 ('Your own store address (free .com.ng domain)', 'useselmo.com homepage'),
]
MATH = [('List price', '₦35,000', ''), ('Your limit: up to 10% off', '₦31,500', 'lowest price Amaka may accept'),
        ('Tobi offers ₦30,000', '14.3% off', 'outside the limit, refused'), ('Amaka counters ₦32,000', '8.6% off', 'inside the limit'),
        ('Delivery within Lagos', '₦2,500', ''), ('Total on the payment link', '₦34,500', '₦32,000 + ₦2,500')]

VOICE = [
 ('A', 'AI voice, generated here', 'Ready today',
  ['ElevenLabs v4 voices through the Higgsfield account connected to this session.',
   'Quoted at 3.91 credits per full read. Three voice auditions on the first two lines, three full takes and pickups come to about 20 credits.',
   'The account has 0.5 credits (free plan), so it needs a top-up first. Check that your plan covers commercial use.',
   'Voice presets aren’t labelled by accent, so I shortlist by ear and send you three to choose from.']),
 ('B', 'Professional voice actor', 'Most human',
  ['A Nigerian English voice actor you book (any casting site).',
   'I send the script, timings, pronunciation and direction. They return a dry 48 kHz / 24-bit WAV, three takes, with a commercial buyout.',
   'Usually 1–3 days; the fee is set by the talent.']),
 ('C', 'A voice you already have', 'Most personal',
  ['Someone at Selmo records it: a phone in a quiet, soft-furnished room is enough, and I clean it up.',
   'Or a voice clone, made only from a person who has given consent.']),
]
PIPE = [
 ('Clean', 'High-pass, de-ess, gentle compression, noise reduction only if needed.'),
 ('Align', 'Split the read at its pauses, match each piece to one of the 24 script lines, and store the real start and end times in vo/script.json.'),
 ('Time the picture', 'timeline.js keys every action to those times: her name, each capability, each module. The picture fits the read, not the reverse.'),
 ('Mix', 'Voice + score (ducked from the voice) + sound effects → one master at −14 LUFS.'),
 ('Prove it’s in the file', 'Decode the finished MP4’s audio and cross-correlate it against the voice track (must line up at 0 ms), check that all 24 line windows contain speech, and listen through on headphones and a phone speaker. If any check fails, the film doesn’t ship.'),
]

def rows_script():
    out, last = [], None
    for p in S['phrases']:
        t = e(p['text'])
        if p['emphasis']: t = t.replace(e(p['emphasis']), f"<b>{e(p['emphasis'])}</b>", 1)
        sc = '' if p['scene'] == last else p['scene']; last = p['scene']
        out.append(f"<tr><td class=n>{sc}</td><td class=n>{ts(p['start'])}</td><td>{t}</td></tr>")
    return '\n'.join(out)

def cards():
    return '\n'.join(f"""<article class=sb><img src="frames/{i}.webp" alt="Frame at {ts(t)}: {e(pic[:80])}" loading=lazy width=540 height=960>
<div><p class=k><span>{sc}</span> {ts(t)}</p><p class=vo>{e(vo) if vo.startswith('(') else '“' + e(vo) + '”'}</p><dl><dt>Picture</dt><dd>{e(pic)}</dd><dt>Motion</dt><dd>{e(mot)}</dd><dt>Sound</dt><dd>{e(snd)}</dd></dl></div></article>"""
        for i, t, sc, vo, pic, mot, snd in B)

PAGE = f"""<!DOCTYPE html>
<html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Selmo ad v3 creative direction</title>
<meta name="claude:search" content="Creative direction for a narrated 55-second vertical video ad for Selmo, with its AI sales agent Amaka. Includes the full voiceover script with timings, a 17-frame storyboard with picture, motion and sound notes, scene transitions, the audio and voice plan, and fact checks. Looks like an agency treatment or animatic board in navy, lime and white.">
<link rel=preconnect href="https://fonts.googleapis.com"><link rel=preconnect href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel=stylesheet>
<style>
:root{{color-scheme:light dark;--bg:light-dark(#F6F7FB,#070d26);--ink:light-dark(#0B1437,#F1F3FA);--card:light-dark(#fff,#111a44);--mut:light-dark(#4D5670,#AEB6D0);--line:light-dark(#E1E5EF,#253064);--m:#0B1437;--l:#C6F24E;--ls:light-dark(#F1FCCF,#26331a)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Plus Jakarta Sans",system-ui,sans-serif;overflow-x:clip}}
html{{scroll-padding-top:72px}}
.w{{max-width:1240px;margin:0 auto;padding:0 20px}}
h1,h2,h3{{line-height:1.08;margin:0;letter-spacing:-.02em}}
h1{{font-size:clamp(34px,5vw,52px);font-weight:800}}
h2{{font-size:clamp(28px,3.4vw,40px);font-weight:800;margin-bottom:10px}}
h3{{font-size:19px;font-weight:800}}
p{{margin:0 0 12px;max-width:70ch}}
.top{{background:var(--m);color:#F1F3FA;padding:44px 0 0}}
.top .lede{{font-size:19px;color:#D6DBEA;max-width:62ch;margin-top:14px}}
.top b{{color:var(--l)}}
.strip{{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin-top:30px;padding-bottom:0}}
.strip img{{width:100%;height:auto;border-radius:16px 16px 0 0;display:block}}
.strip figure{{margin:0}}.strip figcaption{{font-size:13px;color:#AEB6D0;padding:8px 2px 14px}}
.dec{{background:var(--l);color:var(--m)}}
.dec .w{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:24px;padding:26px 20px}}
.dec ol{{margin:0;padding-left:22px;display:grid;gap:6px}}.dec h2{{font-size:26px}}
nav{{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line)}}
nav .w{{display:flex;gap:6px;overflow-x:auto;padding:10px 20px}}
nav a{{flex:none;color:var(--ink);text-decoration:none;font-weight:700;font-size:14px;padding:8px 12px;border-radius:99px}}
nav a:hover,nav a:focus-visible{{background:var(--ls)}}
@media(max-width:900px){{nav{{position:static}}.strip{{grid-template-columns:repeat(3,minmax(0,1fr))}}.dec .w{{grid-template-columns:1fr}}}}
section{{padding:52px 0;border-bottom:1px solid var(--line)}}
.two{{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:32px;align-items:start}}
@media(max-width:860px){{.two{{grid-template-columns:1fr}}}}
table{{width:100%;border-collapse:collapse;font-size:15px}}
td,th{{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{font-size:13px;color:var(--mut);font-weight:700}}
td.n{{white-space:nowrap;color:var(--mut);font-weight:700;font-variant-numeric:tabular-nums;width:1%}}
td b{{background:var(--ls);border-radius:3px;padding:0 1px}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px}}
.card+.card{{margin-top:14px}}
ul.t{{margin:0;padding-left:20px}}ul.t li{{margin:4px 0}}
.sb{{display:grid;grid-template-columns:200px minmax(0,1fr);gap:22px;padding:22px 0;border-bottom:1px solid var(--line)}}
.sb img{{width:200px;height:auto;border-radius:18px;box-shadow:0 10px 30px rgba(11,20,55,.14);display:block}}
.sb .k{{font-weight:800;color:var(--mut);font-variant-numeric:tabular-nums;margin-bottom:6px}}
.sb .k span{{background:var(--m);color:var(--l);border-radius:99px;padding:2px 10px;margin-right:6px;font-size:13px}}
.sb .vo{{font-size:22px;font-weight:800;line-height:1.25;letter-spacing:-.01em;max-width:40ch}}
dl{{display:grid;grid-template-columns:84px minmax(0,1fr);gap:6px 14px;margin:0;max-width:78ch}}
dt{{font-weight:800;font-size:14px;color:var(--mut);padding-top:1px}}dd{{margin:0}}
@media(max-width:600px){{.sb{{grid-template-columns:110px minmax(0,1fr);gap:14px}}.sb img{{width:110px;border-radius:12px}}.sb .vo{{font-size:18px}}dl{{grid-template-columns:1fr;gap:2px}}dd{{margin-bottom:8px}}}}
.steps{{list-style:none;margin:0;padding:0;display:grid;gap:10px}}
.steps li{{display:grid;grid-template-columns:170px minmax(0,1fr);gap:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 18px}}
.steps b{{font-weight:800}}
@media(max-width:600px){{.steps li{{grid-template-columns:1fr;gap:4px}}}}
.arc{{display:grid;gap:8px}}
.arc div{{display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;align-items:center;font-size:14px}}
.arc .b{{display:flex;align-items:center;gap:10px}}.arc i{{flex:none;height:26px;border-radius:8px;background:var(--m)}}.arc em{{font-style:normal;font-size:13px;color:var(--mut)}}
:root[data-theme=dark] .arc i{{background:#2a3672}}@media(prefers-color-scheme:dark){{:root:not([data-theme=light]) .arc i{{background:#2a3672}}}}
.arc i.pk{{background:var(--l);color:var(--m)}}
.opts{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}}
@media(max-width:860px){{.opts{{grid-template-columns:1fr}}}}
.opts .card{{margin:0}}.opts h3{{margin:6px 0 10px}}
.tag{{display:inline-block;font-size:13px;font-weight:800;background:var(--ls);border-radius:99px;padding:2px 10px}}
.big{{font-size:44px;font-weight:800;letter-spacing:-.02em;line-height:1}}
.note{{font-size:14px;color:var(--mut)}}
footer{{padding:30px 0 60px;color:var(--mut);font-size:14px}}
</style></head><body>

<header class=top><div class=w>
<h1>Selmo ad v3: told by a narrator, built around every line</h1>
<p class=lede>A <b>55-second</b> vertical film in which a warm, confident narrator tells one story: a customer finds a bag on a Selmo store, the shop owner is too busy to answer, the sale slips away, and then we rewind and <b>Amaka</b> handles it, from the first question to the payment link. Every sentence is shown on screen as it is spoken. The Amaka reveal, the logo and the brand system carry over from v2.</p>
<div class=strip>
<figure><img src="frames/b02.webp" alt="Product page on a customer's phone" width=540 height=960><figcaption>0:02 The store</figcaption></figure>
<figure><img src="frames/b06.webp" alt="The sale slipping out of an unanswered chat" width=540 height=960><figcaption>0:16 The sale slips away</figcaption></figure>
<figure><img src="frames/b09.webp" alt="Amaka revealed as your AI sales agent" width=540 height=960><figcaption>0:23 Meet Amaka</figcaption></figure>
<figure><img src="frames/b12.webp" alt="Amaka negotiating inside your discount limit" width=540 height=960><figcaption>0:31 Within your limits</figcaption></figure>
<figure><img src="frames/b15.webp" alt="Six Selmo modules connected around the logo" width=540 height=960><figcaption>0:45 One place</figcaption></figure>
<figure><img src="frames/b17.webp" alt="Selmo logo lockup with Amaka and useselmo.com" width=540 height=960><figcaption>0:53 Sell better</figcaption></figure>
</div></div></header>

<div class=dec><div class=w><h2>What I need from you</h2><ol>
<li><b>Approve the narration</b> below, or mark the lines you want changed.</li>
<li><b>Choose the voice:</b> A (top up about 20 Higgsfield credits and I send three voice auditions first), B (book a voice actor and I send the casting brief), or C (a voice you have).</li>
<li><b>Confirm two details:</b> can the chat be named as WhatsApp (I keep it unbranded until you say so), and is this a paid ad or an organic post (that sets the end card wording)?</li>
</ol></div></div>

<nav><div class=w><a href="#script">Script</a><a href="#board">Storyboard</a><a href="#transitions">Transitions</a><a href="#motion">Motion</a><a href="#audio">Audio</a><a href="#voice">Voiceover</a><a href="#accuracy">Accuracy</a></div></nav>

<section id=script><div class="w two">
<div><h2>The narration: 120 words, about 54 seconds of voice</h2>
<p>Written first; the picture is timed to it. Planned at a calm 2.8 words per second with real pauses, plus a 1.6-second logo hold. If the recorded read runs long I trim pauses, not words. Bold marks the word each line leans on.</p>
<table><thead><tr><th>Scene</th><th>Starts</th><th>Line</th></tr></thead><tbody>
{rows_script()}
</tbody></table></div>
<div><div class=card><h3>Direction for the voice</h3><ul class=t>
<li>Warm, confident, unhurried: someone explaining a useful tool to a friend who runs a shop.</li>
<li>Natural Nigerian English or neutral international. No radio-presenter lift, no trailer gravity, no upspeak.</li>
<li>Scene 2 gets a touch quieter and more concerned; “Now imagine” lifts; “Meet Amaka” smiles.</li>
<li>Scene 4 is crisp and even, each capability its own small sentence with a beat after it.</li>
<li>“Selmo. Sell better. Full business automation.” is spoken plainly, not sung or shouted.</li>
<li><b>Amaka</b>: ah-MAH-kah, three even syllables. <b>Selmo</b>: SEL-moh.</li></ul></div>
<div class=card><h3>What I changed from your draft, and why</h3><ul class=t>
<li>“looking for” → “want”, and “send you a message” → “message you”: shorter, and they land on the product.</li>
<li>“They have questions” → “a question”: we show one real question.</li>
<li>“handling deliveries, managing stock, and trying to run your business” → “Packing orders. Delivering. Restocking.”: three verbs, each with its own picture, and 2 seconds saved.</li>
<li>Scene 4 split into five short sentences so each capability has its own beat and picture. “Helps customers complete their orders” → “sends a payment link to complete the order”: it says how, and that is the verified way.</li>
<li>“helping you manage your business from one place” → “together, in one place”: 1.5 seconds saved, and “one place” is the picture’s pay-off.</li>
<li>Scene 6 is word for word as you wrote it.</li></ul></div></div>
</div></section>

<section id=board><div class=w>
<h2>Storyboard: 17 frames, one continuous story</h2>
<p>Frames 1–7 and 10–16 are new design frames drawn with the film’s own engine and 3D props; frames 8, 9 and 17 are stills from the v2 master, kept. Times follow the planned read and shift to the recorded one. Nkem Studio, Tobi and the bags are fictional examples.</p>
{cards()}
</div></section>

<section id=transitions><div class=w>
<h2>Transitions: every cut is carried by an object</h2>
<p>No slide changes and no stock wipes. Each scene hands over through a thing the viewer is already watching.</p>
<ol class=steps>{''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in TR)}</ol>
</div></section>

<section id=motion><div class="w two">
<div><h2>Motion: more depth, same discipline</h2>
<ul class=t>
<li><b>One camera.</b> A virtual 2.5D camera over three depth planes (ground, interface, objects) that moves at different speeds, so parallax is real. It dollies, pushes, pulls back and whips; it never spins.</li>
<li><b>Objects become the next thing.</b> Tile → product page, product → link card, message → notification, typing dots → Amaka’s disc, chat → module, modules → logo.</li>
<li><b>Interfaces behave like interfaces.</b> Buttons press, people type, numbers roll, bubbles spring with under 4% overshoot, panels flip to show where an answer came from.</li>
<li><b>Light and depth, not effects.</b> One light from the top left, soft contact shadows, a slight focus fall-off on the far plane during camera moves only. No glow, particles, floating icons or gradients.</li>
<li><b>Two type systems.</b> The fixed caption slot from v2 (two lines, one highlight), which becomes Amaka’s label row in scene 4, and large kinetic type only for the closing line.</li>
<li><b>Keyed to the words.</b> Every key action starts on the measured time of its word. Arrivals ease out exponentially, camera moves ease in and out, everything has 180° motion blur.</li>
</ul></div>
<div class=card><h3>Kept from v2</h3><ul class=t><li>Amaka from the official image, on the same rig (not redrawn)</li><li>The lime-disc reveal, iris and end card</li><li>The official Selmo logo, never redrawn</li><li>Midnight #0B1437, lime #C6F24E, stone; Plus Jakarta Sans</li><li>The 3D bag and box renders</li><li>The frame-accurate renderer and safe zones for Reels</li></ul>
<h3 style="margin-top:16px">New in v3</h3><ul class=t><li>A narrator carries the story</li><li>Opening in a real store, not a chat</li><li>The busy shop owner and the lost sale</li><li>The rewind into Amaka</li><li>A Selmo panel showing each capability’s data</li><li>The connected system and the kinetic close</li></ul></div>
</div></section>

<section id=audio><div class="w two">
<div><h2>Audio: the voice leads, the music supports</h2>
<ol class=steps style="margin-bottom:18px">
<li><b>1 Voiceover</b><span>Primary and always clear: high-pass at 80 Hz, de-essed, 3:1 compression, a light presence lift, sitting 8–10 dB above the music while it speaks.</span></li>
<li><b>2 Music</b><span>An original in-house score (no licence needed), rewritten as a bed: 112 BPM Afro-house in A♭. It ducks automatically from the voice (−9 dB, 60 ms attack, 350 ms release) with a 3 dB dip at 1–4 kHz so words cut through on phone speakers, and swells back in the gaps.</span></li>
<li><b>3 Sound effects</b><span>Designed in-house, one distinct sound per action: send and receive pops, buzz, tape, label, stock ticks, map pin, slider, pay tap, order chime, module connects, sonic logo. No repeated whooshes.</span></li>
<li><b>Master</b><span>−14 LUFS integrated, true peak at or below −1 dBTP, checked on headphones and a phone-speaker simulation.</span></li>
</ol></div>
<div><h3 style="margin-bottom:12px">Music energy by scene</h3>
<div class=arc>{''.join(f'<div><span>{e(n)}</span><span class=b><i class="{"pk" if v >= 85 else ""}" style="width:{v * .55:.0f}%"></i><em>{e(d)}</em></span></div>' for n, v, d in ARC)}</div>
<p class=note style="margin-top:12px">Two peaks, as you asked: Amaka’s reveal and the system. The music then resolves under the closing line.</p></div>
</div></section>

<section id=voice><div class=w>
<h2>Voiceover: three ways to get it, one way to make sure it ships</h2>
<p>There is no usable text-to-speech in this workspace on its own, so the voice has to come from one of these. I recommend <b>B</b> if the budget allows, since you asked for a real narrator; <b>A</b> if you want it today. The film is timed to whichever read we get.</p>
<div class=opts>{''.join(f'<div class=card><span class=tag>{k} · {e(tag)}</span><h3>{e(t)}</h3><ul class=t>{"".join(f"<li>{e(x)}</li>" for x in L)}</ul></div>' for k, t, tag, L in VOICE)}</div>
<h3 style="margin:28px 0 12px">From recording to final export</h3>
<ol class=steps>{''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in PIPE)}</ol>
</div></section>

<section id=accuracy><div class="w two">
<div><h2>Accuracy: everything shown is on useselmo.com</h2>
<p>Checked against the site and blog on 17 December 2026.</p>
<table><thead><tr><th>Shown in the film</th><th>Source</th></tr></thead><tbody>
{''.join(f'<tr><td>{e(a)}</td><td>{e(b)}</td></tr>' for a, b in FACTS)}
</tbody></table></div>
<div><div class=card><h3>The numbers add up</h3>
<table><tbody>{''.join(f'<tr><td>{e(a)}<br><span class=note>{e(c)}</span></td><td class=n style="font-size:18px;color:inherit">{e(b)}</td></tr>' for a, b, c in MATH)}</tbody></table></div>
<div class=card><h3>What the film deliberately doesn’t show</h3><ul class=t>
<li>No account numbers or bank details: Amaka uses the payment-link path, which is verified.</li>
<li>No “payment confirmed” message on the customer’s side. The only confirmation is Selmo’s real order alert to the shop owner.</li>
<li>No wallet balance claim: the payments module shows what the customer paid, not what lands after fees.</li>
<li>No WhatsApp name or logo until you confirm it.</li>
<li>No user numbers or stats (the homepage counter still shows a placeholder).</li></ul></div></div>
</div></section>

<footer><div class=w>Selmo · first brand film, v3 creative direction · prepared 17 December 2026. Production starts when the script and the voice route are approved: voice, alignment, new scenes, score and effects, render, then the checks above.</div></footer>
</body></html>
"""
open(os.path.join(HERE, 'index.html'), 'w').write(PAGE)
print(len(PAGE), 'bytes')
