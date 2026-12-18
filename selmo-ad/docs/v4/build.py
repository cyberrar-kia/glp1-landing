"""Builds docs/v4/index.html, the v4 proposal (midnight story + the whole Selmo platform).
Run: python3 selmo-ad/docs/v4/build.py
Timings are estimates from the v3 take (2.74 words a second while speaking, 0.45 s between lines, about 0.85 s at a turn) until the new read exists."""
import html, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
e = html.escape
WPS = 2.74

# ---------------------------------------------------------------- narration
# (act, status, line, words to highlight in the subtitle)
N = [
 ('Midnight', 'edited', 'It’s midnight. Your next customer could be one message away from buying.', ''),
 ('Midnight', 'edited', 'But what happens when that message comes in… and you’re asleep?', 'you’re asleep'),
 ('Busy', 'new', 'Or you’re attending to another customer. Packing orders. Arranging deliveries.', ''),
 ('Lost', 'kept', 'And somewhere in all that, a potential sale gets lost.', ''),
 ('Turn', 'kept', 'What if your business could respond, even when you can’t?', ''),
 ('Amaka', 'kept', 'Meet Amaka. Your AI sales agent.', 'AI sales agent'),
 ('Amaka', 'new', 'She lives right inside your WhatsApp, your Instagram and your online store.', 'WhatsApp, your Instagram and your online store'),
 ('Amaka', 'kept', 'She answers customer questions, checks product availability, calculates delivery fees, handles negotiations within your limits, and helps customers complete their orders.', ''),
 ('Amaka', 'new', 'So you wake up to new orders, not missed messages.', 'new orders'),
 ('Platform', 'new', 'But Selmo doesn’t just give you a sales agent.', ''),
 ('Platform', 'new', 'With Selmo, you can build your own online store in minutes.', 'online store in minutes'),
 ('Platform', 'new', 'Manage your products and inventory from one place.', 'inventory'),
 ('Platform', 'new', 'Generate invoices for your customers with ease.', 'invoices'),
 ('Platform', 'new', 'Receive payments, and keep track of your sales.', 'payments'),
 ('Platform', 'new', 'And send out your customers’ orders through your favourite logistics partners, locally and internationally.', 'logistics partners'),
 ('Platform', 'edited', 'All of it, working together in one system.', 'one system'),
 ('Benefit', 'kept', 'So you can spend less time managing the busywork, and more time growing your business.', ''),
 ('CTA', 'new', 'Ready to run your business smarter? Get started with Selmo today. Tap the sign-up button below.', 'Get started with Selmo today'),
 ('Close', 'kept', 'Selmo. Sell better. Full business automation.', 'Full business automation.'),
]
GAP = {'Busy': .45, 'Lost': .5, 'Turn': .84, 'Amaka': .88, 'Platform': .75, 'Benefit': .6, 'CTA': .75, 'Close': .7}
t, prev, T = .3, None, []
for act, st, line, hl in N:
    if prev and act != prev: t += GAP.get(act, .45)
    elif prev: t += .42
    w = len(re.findall(r"[\w’']+", line))
    T.append((t, t + w / WPS, w)); t += w / WPS; prev = act
END = t + 2.4
WORDS = sum(x[2] for x in T)

# ---------------------------------------------------------------- scenes
# (act, first narration line index, title, picture, motion, sound)
S = [
 ('Midnight', 0, 'Cold open: a phone in the dark',
  'Black. A phone screen wakes and is the only light in a bedroom: Tobi, in bed at 11:47 PM, thumbing through Nkem Studio’s online store. The scroll stops on the Èkó Tote, the tile opens into the product page (the v3 move, relit for night).',
  'A real 3D phone with the store drawn live on its screen. The camera starts on the screen glow and pulls back as the phone tilts, so the light spills onto the sheets.',
  'Night room tone (crickets, distant traffic, a ceiling fan), soft glass taps, one scroll flick. Two quiet keys chords.'),
 ('Midnight', 1, 'The message leaves',
  'Tobi shares the bag into the shop’s WhatsApp and types “Hi, is this still available? I need it for Saturday 🙏🏾”. On send the message leaves the screen as a lime streak; the camera follows it out of the window, over night rooftops and in through another window.',
  'One unbroken camera move through three depth layers: Tobi’s room, the rooftops, Nkem’s room.',
  'Thumb typing, a soft send, the air of the camera move. No big whoosh.'),
 ('Midnight', 1, 'Nkem is asleep',
  'Nkem’s phone, face up on the bedside table, lights up and buzzes: “Tobi: Hi, is this still available?”. She is a dark shape under the wrapper, satin bonnet on the pillow, packed orders stacked by the door. She doesn’t stir.',
  'Slow push to the phone; its light flickers on the ceiling. We never show her face, only the shape and the light.',
  'A phone vibrating on wood, twice. The music thins to one held note.'),
 ('Busy', 2, 'Not just at night',
  'The phone’s light flares into daylight: the same phone on a busy shop counter, unread chats climbing +2, +4, +7. One action per phrase: a bag handed across the counter to a walk-in customer; tape across a box and totes dropping in; a label slapped on while a dispatch rider waits at the door.',
  'Whip pans on the beat between three stations (the v3 busy day, rebuilt in 3D with depth and motion blur).',
  'The groove kicks in. Paper bag rustle, tape-gun rip, cardboard thuds, label slap, a motorbike idling outside.'),
 ('Lost', 3, 'The sale slips',
  'Back to midnight on Tobi’s phone: “Hello??” at 11:52 PM. Tobi starts typing “Ok never mind, I’ll just check another st…”. The product card slides down the chat and greys out.',
  'Slow push into the composer; the whole frame cools and darkens to midnight blue.',
  'The music drops out. A wall clock ticks over the room tone.'),
 ('Turn', 4, 'Someone answers',
  'Typing dots appear on the shop’s side. Tobi deletes the draft. The three dots turn lime and float up out of the phone into the night sky through the window.',
  'Push through the dots and out of the screen; the window behind becomes the sky.',
  'Three slightly out-of-tune pings, a rising swell, then a breath of silence.'),
 ('Amaka', 5, 'Meet Amaka, over the moon',
  'The middle dot becomes the moon above the rooftops, and Amaka rises in front of it: the official image on the v3 rig, not redrawn. The subtitle highlights “AI sales agent.”',
  'Low camera, a slight upward tilt, rooftops sliding past in parallax as she rises; her gesture lands on her name.',
  'The drop on “Meet”: log drum and kick arrive. Her three-note motif answers her name in the pause after it.'),
 ('Amaka', 6, 'Where she lives',
  'She becomes a small lime light and travels through three phones in depth, landing in each as it is named: a WhatsApp chat (“Yes, it’s still available 👌🏾”), an Instagram post where “How much is this one? 😍” gets a reply, and the online store’s chat window. Each channel is named once on screen.',
  'Lateral camera move across three phones at different depths; the light lands with a small ripple in each.',
  'Three different soft message tones, one per channel. All original, none of them the apps’ real sounds.'),
 ('Amaka', 7, 'The midnight sale',
  'Back in Tobi’s WhatsApp chat, 11:53 PM: the v3 conversation, word for word. As each skill is spoken its source appears beside the phone: a stock chip (Black · 6 in stock) slides out of the inventory; a route to Lekki draws and ₦2,500 rolls in; a lime band marks your limit (₦31,500 to ₦35,000), the ₦30,000 ask bounces off it and ₦32,000 settles inside. She sends the payment link; Tobi taps Pay and chooses card, transfer or USSD.',
  'The camera rides down the conversation. Data comes out from behind the phone (real depth), then tucks back. The chat shows the shop’s name and photo, because Amaka replies as the business; her face stays beside the phone, not inside it.',
  'Different pops for Tobi and for her, stock ticks, a route draw, a soft thud for the refused price, a warm two-note on the deal, the Pay tap.'),
 ('Amaka', 8, 'Wake up to an order',
  'Nkem’s phone lights once more: “New order 🎉 ₦34,500 · Èkó Tote · Tobi A.” She sleeps on. Time-lapse: moonlight slides off the wall, dawn sweeps across the room, the clock reads 7:00 AM. Her hand lifts the phone: the order alert on top, nothing waiting unanswered.',
  'Locked-off camera while the light moves (the only time-lapse in the film), then a push into the phone as it is lifted.',
  'One buzz in the dark. Crickets give way to morning birds, a soft alarm, a sheet rustle.'),
 ('Platform', 9, 'More than a sales agent',
  'We push through the order alert into Nkem’s Selmo dashboard. Amaka is one of six parts; the other five light up as the camera pulls back: store, inventory, invoices, payments, delivery.',
  'The alert opens into the dashboard (push-through), then a pull-back that reveals the whole.',
  'The music lifts into its second peak; one bright transition hit.'),
 ('Platform', 10, 'A: an online store in minutes',
  'Speeded-up store build: “Nkem Studio” typed; nkemstudio.com.ng checked and registered; a colour picked and the storefront re-skins live beside the editor; product photos drop into the grid; the store goes live.',
  'The camera orbits the phone 30°; each element snaps in on the beat; a small clock in the corner races forward.',
  'Keystrokes, a domain “found” tick, a brush-swipe for the theme, bags landing with soft thuds.'),
 ('Platform', 11, 'B: products and inventory',
  'The product list: Black 6, Tan 3, Brown 0 (sold out). Nkem restocks brown and +8 rolls in; she adds a new bag from a photo and it joins the list.',
  'The list pulls out into 3D shelves, one product per shelf; counts roll like a mechanical counter.',
  'Counter flicks, a light shelf clack.'),
 ('Platform', 12, 'C: invoices',
  'An Instagram DM: “Can I get 2 tan totes delivered to Abuja?” Nkem taps the invoice icon, searches her catalogue, adds 2 × Èkó Tote · Tan and delivery; Selmo works out the total. The lines assemble into a clean invoice, which folds into one payment link and lands in the same chat.',
  'Items fly from the catalogue into the invoice; the invoice folds like paper into a link card.',
  'Paper slide, a soft stamp, the link landing.'),
 ('Platform', 13, 'D: payments and sales',
  'The Abuja customer pays by card. Nkem’s phone shows Selmo’s WhatsApp order alert; “Sales today” rolls up and the week’s bars grow. The money travels into the Selmo Wallet.',
  'The paid amount travels as a lime token into the wallet; the bars grow on the beat.',
  'A warm success chime built on the Selmo two-note sign-off; soft counter rolls.'),
 ('Platform', 14, 'E: delivery partners',
  'Order #2048 (Tobi’s) → Send out → the partner strip: GIG Logistics, Fez Delivery, AAJ Logistics, Terminal Africa, UPS → pickup booked. A rider arrives and the taped, labelled box (v3 prop) is handed over. The camera rises over a map: a route across Lagos to Lekki, then a second order arcs out of Nigeria to London.',
  'Crane up from the doorstep to the map; route lines draw; one long arc over the curve of the globe.',
  'Button press, a motorbike starting and pulling away, a wide air swell under the international arc.'),
 ('Platform', 15, 'All in one system',
  'Pull back: Amaka, store, inventory, invoices, payments and delivery are six faces of one object, joined by the lime line Tobi’s order travelled along. They fold together into the Selmo logo tile. All six names stay on screen as labels.',
  'Camera pull-back, then a fold; the logo travels whole and is never stretched (the v3 rule).',
  'A gathering swell into one low hit.'),
 ('Benefit', 16, 'Time back',
  'The v3 “Today” card, kept: the busywork blocks fold away and “New collection” grows. Behind it, Nkem is shooting her new bags.',
  'Kept, with a slow push and a second depth layer behind the card.',
  'A warm breakdown in the music; soft folds; a bloom as the collection grows.'),
 ('CTA', 17, 'The call to action',
  'Full navy. Large type, one line at a time: “Ready to run your business smarter?” then “Get started with Selmo today.” A lime “Sign up” pill with an arrow pulsing down towards the ad’s own sign-up button under the video. Nothing else on screen.',
  'Type pushes in word by word; the arrow nudges down on the beat. All inside the Reels safe zone, clear of the caption and button area.',
  'The music at full energy; one hit on “today”; a tap sound on “button”.'),
 ('Close', 18, 'Brand close',
  'A clean light screen, deliberately different from the navy CTA: the logo tile lands, the selmo wordmark, “Sell Better. Full Business Automation.” with the lime highlight on “Automation.”, useselmo.com. Two seconds of breathing room.',
  'The v3 lockup, kept.',
  'The Selmo sign-off motif resolves and rings out.'),
]

ACTCOL = {'Midnight': '#16225A', 'Busy': '#4D5670', 'Lost': '#25262E', 'Turn': '#16225A', 'Amaka': '#C6F24E', 'Platform': '#DDF58F',
          'Benefit': '#AEB6D0', 'CTA': '#0B1437', 'Close': '#FFFFFF'}
ACTNAME = {'Midnight': 'Midnight', 'Busy': 'Busy day', 'Lost': 'Lost', 'Turn': 'What if', 'Amaka': 'Amaka', 'Platform': 'The whole platform',
           'Benefit': 'Time', 'CTA': 'Sign up', 'Close': 'Selmo'}


def acts():
    out, cur = [], None
    for (act, *_), (a, b, _) in zip(N, T):
        if act != cur: out.append([act, a, b]); cur = act
        else: out[-1][2] = b
    out[-1][2] = END
    for i in range(len(out) - 1): out[i][2] = out[i + 1][1]
    return out


def ts(x): return f"{int(x // 60)}:{int(x % 60):02d}"


def beatmap():
    rows = []
    for act, a, b in acts():
        dark = act in ('Midnight', 'Busy', 'Lost', 'Turn', 'CTA')
        rows.append(f'<div class=seg style="flex:{b - a:.2f};background:{ACTCOL[act]};color:{"#F1F3FA" if dark else "#0B1437"}"><b>{e(ACTNAME[act])}</b><span>{ts(a)}</span></div>')
    marks = [(T[0][0], '11:47 PM: Tobi finds the bag, Nkem is asleep'), (T[5][0], 'Amaka rises over the moon'),
             (T[8][0], 'Nkem wakes up to the order'), (T[17][0], 'Sign up, then the brand close')]
    pins = ''.join(f'<li style="left:{100 * x / END:.1f}%"><i></i><span>{e(s)}</span></li>' for x, s in marks)
    return f'<div class=map><div class=bar>{"".join(rows)}</div><ol class=pins>{pins}</ol></div>'


def script_rows():
    out = []
    for (act, st, line, hl), (a, b, w) in zip(N, T):
        x = e(line)
        if hl: x = x.replace(e(hl), f'<b>{e(hl)}</b>', 1)
        out.append(f'<tr><td class=n>{ts(a)}</td><td>{x}</td><td><span class="st {st}">{st}</span></td></tr>')
    return '\n'.join(out)


def scenes():
    out = []
    for act, li, title, pic, mot, snd in S:
        vo = N[li][2]
        out.append(f'''<article class=sc><div class=k><span style="background:{ACTCOL[act]};color:{"#F1F3FA" if act in ("Midnight","Busy","Lost","Turn","CTA") else "#0B1437"}">{e(ACTNAME[act])}</span>{ts(T[li][0])}</div>
<div><h3>{e(title)}</h3><p class=vo>“{e(vo)}”</p><dl><dt>Picture</dt><dd>{e(pic)}</dd><dt>Motion</dt><dd>{e(mot)}</dd><dt>Sound</dt><dd>{e(snd)}</dd></dl></div></article>''')
    return '\n'.join(out)


# ---------------------------------------------------------------- platform: shown vs source
F = [
 ('Amaka in WhatsApp, Instagram and the store',
  'Answers in the store chat, Instagram DMs and comments, and the connected WhatsApp number.',
  '“Amaka answers customers on your storefront chat, your Instagram DMs, your Instagram comments, and your connected WhatsApp number.” (blog: everything Amaka can do)'),
 ('Amaka steps in when you’ve gone quiet',
  'Nkem sleeps through the first message; Amaka answers after a short wait.',
  '“She waits for you to reply first when it makes sense, and only steps in herself if you’ve gone quiet for a while.” (blog: sell on WhatsApp)'),
 ('Negotiates within your limit, quotes delivery, sends the payment link',
  'The ₦31,500 to ₦35,000 band, ₦2,500 to Lekki, the payment link.',
  '“Negotiates within a discount ceiling you set”, “Quotes a live, real delivery fee for the customer’s state”, “sends a real, trackable payment link”. (blog)'),
 ('A: online store in minutes',
  'Name, free .com.ng domain, live design editor, products, store live.',
  '“Your own online store in minutes.” Free .com.ng domain “registered & connected”. Design editor: “your real storefront updating live as you edit it.” (homepage, blog)'),
 ('B: products and inventory',
  'Product list with stock counts; restock; add a product.',
  '“Photos, names, prices, and stock counts for each product.” “A store builder gets you products, stock, checkout, and payment collection already working together.” (blog: create your own online store)'),
 ('C: invoices',
  'Invoice from the Instagram DM: search catalogue, add items and delivery, Selmo totals it, one link into the chat.',
  '“Type / or just tap the invoice icon, search your catalog, add what they’re buying, and tack on delivery… Selmo works out the total… and sends one real link back into that same chat.” (homepage)'),
 ('D: payments and sales tracking',
  'Card, transfer, USSD; WhatsApp order alert; sales today; Selmo Wallet.',
  '“Take card, transfer and USSD payments, and get a WhatsApp alert the moment someone buys.” “Every sale lands in your Selmo Wallet.” Sales dashboard listed in the plan. (homepage)'),
 ('E: delivery partners, local and international',
  'Send out, partner names, pickup at the door, Lagos route, international arc.',
  '“We’re integrated with your favourite logistics partners. Local and international…” “Tap Send out on your dashboard. One of our delivery partners comes straight to your store or your house.” Partners shown: GIG Logistics, Fez Delivery, AAJ Logistics, Terminal Africa, UPS. (homepage)'),
]

ASK = [
 ('Stock after a sale', 'Does a product’s stock count drop automatically when an order is paid? If yes, the inventory scene also shows Black 6 → 5 after Tobi’s order. If not or unsure, it only shows Nkem restocking.'),
 ('Invoice total', 'The site says Selmo works out the total “your fees included”. Does the customer see a separate fee line on the invoice? Until you say, the invoice shows items, delivery and a total, with no fee line.'),
 ('Customer’s payment confirmation', 'Can you send a screenshot of what the customer sees after paying? Without it, the confirmation stays on the merchant’s side (Selmo’s WhatsApp order alert), which is verified.'),
 ('Delivery partner choice and logos', 'Does the merchant pick the partner, or does Selmo assign one? And may the ad show partner logos, or names only? Until you say: names only, and “pickup booked” without naming who chose.'),
 ('WhatsApp and Instagram', 'Names on screen are fine either way. Do you want their logos too (Meta’s brand rules apply)? Until you say: names only, and the chat screens are drawn in Selmo’s style, not copies of the apps.'),
 ('Music licence', 'I couldn’t open ElevenLabs’ music terms from here. ElevenLabs says paid plans include a commercial licence, but music rights depend on the plan. Are you happy to use ElevenLabs Music on your Starter plan for a paid ad? If not, I rebuild my original score, which needs no licence.'),
 ('Comment CTA', 'Add “Or comment AMAKA, and she’ll reply” only if Selmo’s own Instagram has Amaka answering comments on this ad. Until you say: the sign-up CTA alone.'),
]

SFX = [
 ('Night', 'Bedroom room tone with crickets and distant Lagos traffic; ceiling fan; phone vibrating on a wooden bedside table'),
 ('Phones', 'Soft glass taps, a scroll flick, thumb typing, a gentle send; three different message tones for WhatsApp, Instagram and the store chat (original, not the apps’ sounds)'),
 ('Busy day', 'Paper bag rustle, tape-gun rip, cardboard thuds, label slap, a motorbike idling'),
 ('Waiting', 'A wall clock ticking; the room thinning out'),
 ('Amaka', 'Her three-note motif in the music, a low warm swell under the rise; no sci-fi shimmer'),
 ('Chat and data', 'Pitched pops for each side of the chat, stock-count ticks, a route drawing, a soft refusal thud, a warm deal chime'),
 ('Morning', 'Morning birds, a soft alarm, sheets, the phone lifted off wood'),
 ('Platform', 'Keystrokes and a “found” tick for the domain, mechanical counter flicks for stock, paper slide and stamp for the invoice, a success chime for payment, a motorbike pulling away for dispatch'),
 ('Brand', 'The logo landing as one soft, low hit and the Selmo two-note sign-off'),
]

MUSIC = [('Midnight', 22, 'two keys chords, room tone'), ('Busy day', 55, 'the groove enters'), ('Lost', 12, 'drops to a clock and one note'),
         ('What if', 35, 'a rising swell'), ('Meet Amaka', 92, 'the drop: log drum, her motif'), ('The sale', 60, 'lighter groove under the chat'),
         ('Morning', 40, 'warm, open'), ('Platform', 88, 'second peak, a hit on each feature'), ('Time', 45, 'breakdown'),
         ('Sign up', 95, 'full energy'), ('Selmo', 50, 'resolves and rings out')]

BUDGET = [('New narration, two takes', '≈2,600'), ('Transcription check', '≈600'), ('Sound effects, about 40 with alternates', '≈1,000'),
          ('Music, up to 3 versions', '≈2,250'), ('Total', '≈6,500 of 37,577 left')]

KEPT = [('k1', 'Busy-day stations and props'), ('k2', 'Amaka reveal and rig'), ('k3', 'The negotiated chat and its prices'),
        ('k4', 'The “Today” card that frees time'), ('k5', 'Logo lockup and tagline')]

DARK = ('Midnight', 'Busy', 'Lost', 'Turn', 'CTA')

PAGE = f"""<!DOCTYPE html>
<html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Selmo ad v4 proposal</title>
<meta name="claude:search" content="Proposal for the next version of a narrated vertical video ad for Selmo and its AI sales agent Amaka. Shows a timeline of the story, the extended voiceover script marked kept, edited or new, scene-by-scene picture, motion and sound notes, the platform feature demos with their sources, sound design and call to action. Looks like an agency treatment in navy, lime and white.">
<link rel=preconnect href="https://fonts.googleapis.com"><link rel=preconnect href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel=stylesheet>
<style>
:root{{color-scheme:light dark;--bg:light-dark(#F6F7FB,#070d26);--ink:light-dark(#0B1437,#F1F3FA);--card:light-dark(#fff,#111a44);--mut:light-dark(#4D5670,#AEB6D0);--line:light-dark(#E1E5EF,#253064);--m:#0B1437;--l:#C6F24E;--ls:light-dark(#F1FCCF,#2b3a12)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Plus Jakarta Sans",system-ui,sans-serif;overflow-x:clip}}
html{{scroll-padding-top:72px}}
.w{{max-width:1240px;margin:0 auto;padding:0 20px}}
h1,h2,h3{{line-height:1.08;margin:0;letter-spacing:-.02em}}
h1{{font-size:clamp(34px,5vw,52px);font-weight:800;max-width:20ch}}
h2{{font-size:clamp(28px,3.4vw,40px);font-weight:800;margin-bottom:12px}}
h3{{font-size:19px;font-weight:800}}
p{{margin:0 0 12px;max-width:70ch}}
.top{{background:var(--m);color:#F1F3FA;padding:44px 0 40px}}
.top .lede{{font-size:19px;color:#D6DBEA;max-width:66ch;margin-top:14px}}
.top .lede b{{color:var(--l)}}
.map{{margin-top:34px}}
.bar{{display:flex;height:120px;border-radius:18px;overflow:hidden;box-shadow:0 0 0 1px #253064}}
.seg{{display:flex;flex-direction:column;justify-content:space-between;padding:10px 8px;font-size:13px;overflow:hidden;border-right:1px solid rgba(11,20,55,.25)}}
.seg b{{font-size:14px;line-height:1.15}}.seg span{{opacity:.75;font-variant-numeric:tabular-nums}}
.pins{{list-style:none;margin:0 0 18px;padding:0;position:relative;height:84px}}
.pins li{{position:absolute;top:0;width:130px;transform:translateX(-6px);font-size:13px;color:#D6DBEA;line-height:1.3}}
.pins li:last-child{{transform:translateX(-80px)}}.pins li:last-child i{{margin-left:79px}}
.pins li i{{display:block;width:2px;height:22px;background:var(--l);margin:0 0 6px 5px}}
.figs{{display:flex;flex-wrap:wrap;gap:28px;margin-top:6px}}
.figs div{{font-size:14px;color:#AEB6D0}}.figs b{{display:block;font-size:34px;color:#fff;font-weight:800;letter-spacing:-.02em;line-height:1.1}}
.maplist{{display:none;margin:14px 0 22px;color:#D6DBEA;font-size:14px}}
@media(max-width:760px){{.bar{{height:96px}}.seg{{font-size:0}}.seg b{{font-size:0}}.pins{{display:none}}.maplist{{display:block}}}}
.dec{{background:var(--l);color:var(--m)}}
.dec .w{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:24px;padding:28px 20px}}
.dec ol{{margin:0;padding-left:22px;display:grid;gap:8px}}.dec h2{{font-size:26px}}
nav{{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line)}}
nav .w{{display:flex;gap:6px;overflow-x:auto;padding:10px 20px}}
nav a{{flex:none;color:var(--ink);text-decoration:none;font-weight:700;font-size:14px;padding:8px 12px;border-radius:99px}}
nav a:hover,nav a:focus-visible{{background:var(--ls)}}
@media(max-width:900px){{nav{{position:static}}.dec .w{{grid-template-columns:1fr}}}}
section{{padding:52px 0;border-bottom:1px solid var(--line)}}
.two{{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:32px;align-items:start}}
@media(max-width:860px){{.two{{grid-template-columns:1fr}}}}
table{{width:100%;border-collapse:collapse;font-size:15px}}
td,th{{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{font-size:13px;color:var(--mut);font-weight:700}}
td.n{{white-space:nowrap;color:var(--mut);font-weight:700;font-variant-numeric:tabular-nums;width:1%}}
td b{{background:var(--ls);border-radius:3px;padding:0 2px}}
.st{{font-size:13px;font-weight:800;border-radius:99px;padding:2px 9px;white-space:nowrap}}
.st.kept{{background:var(--line);color:var(--ink)}}.st.edited{{background:#FFE9B8;color:#5a3d00}}.st.new{{background:var(--l);color:var(--m)}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px}}
.card+.card{{margin-top:14px}}
ul.t{{margin:0;padding-left:20px}}ul.t li{{margin:5px 0}}
.sc{{display:grid;grid-template-columns:150px minmax(0,1fr);gap:22px;padding:22px 0;border-bottom:1px solid var(--line)}}
.sc .k{{font-weight:800;color:var(--mut);font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:8px;align-items:flex-start}}
.sc .k span{{border-radius:99px;padding:3px 11px;font-size:13px;box-shadow:0 0 0 1px var(--line)}}
.sc .vo{{font-size:21px;font-weight:800;line-height:1.28;letter-spacing:-.01em;max-width:46ch;margin:6px 0 12px}}
dl{{display:grid;grid-template-columns:76px minmax(0,1fr);gap:6px 14px;margin:0;max-width:80ch}}
dt{{font-weight:800;font-size:14px;color:var(--mut);padding-top:1px}}dd{{margin:0}}
@media(max-width:600px){{.sc{{grid-template-columns:1fr;gap:6px}}.sc .k{{flex-direction:row;align-items:center}}.sc .vo{{font-size:18px}}dl{{grid-template-columns:1fr;gap:2px}}dd{{margin-bottom:8px}}}}
.steps{{list-style:none;margin:0;padding:0;display:grid;gap:10px}}
.steps li{{display:grid;grid-template-columns:190px minmax(0,1fr);gap:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 18px}}
.steps b{{font-weight:800}}
@media(max-width:600px){{.steps li{{grid-template-columns:1fr;gap:4px}}}}
.arc{{display:grid;gap:8px}}
.arc div{{display:grid;grid-template-columns:110px minmax(0,1fr);gap:12px;align-items:center;font-size:14px}}
.arc .b{{display:flex;align-items:center;gap:10px}}.arc i{{flex:none;height:24px;border-radius:7px;background:var(--m)}}.arc em{{font-style:normal;font-size:13px;color:var(--mut)}}
:root[data-theme=dark] .arc i{{background:#2a3672}}@media(prefers-color-scheme:dark){{:root:not([data-theme=light]) .arc i{{background:#2a3672}}}}
.arc i.pk{{background:var(--l)}}
.kept{{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}}
.kept figure{{margin:0}}.kept img{{width:100%;height:auto;border-radius:14px;display:block;box-shadow:0 8px 24px rgba(11,20,55,.14)}}
.kept figcaption{{font-size:13px;color:var(--mut);padding-top:6px}}
@media(max-width:700px){{.kept{{grid-template-columns:repeat(3,minmax(0,1fr))}}}}
.cta{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}}
.cta .card{{margin:0}}.cta .dark{{background:var(--m);color:#F1F3FA;border-color:var(--m)}}
.cta .big{{font-size:26px;font-weight:800;line-height:1.15;letter-spacing:-.02em;margin:10px 0}}
.pill{{display:inline-block;background:var(--l);color:var(--m);font-weight:800;border-radius:99px;padding:8px 18px}}
@media(max-width:700px){{.cta{{grid-template-columns:1fr}}}}
.note{{font-size:14px;color:var(--mut)}}
footer{{padding:30px 0 60px;color:var(--mut);font-size:14px}}
</style></head><body>

<header class=top><div class=w>
<h1>Selmo ad v4: the midnight sale, then the whole platform</h1>
<p class=lede>V3’s story, told harder. It opens at <b>midnight</b>: a customer ready to buy, the owner asleep. Amaka rises over the moon, closes the sale in the shop’s WhatsApp, and the owner <b>wakes up to the order</b>. Then the film turns to everything else Selmo does, each feature shown happening: <b>store, inventory, invoices, payments and delivery</b>, all in one system. It ends on a clear sign-up call and the brand close.</p>
{beatmap()}
<p class=maplist>0:00 midnight · 0:{int(T[2][0]):02d} busy day · 0:{int(T[5][0]):02d} Amaka · 0:{int(T[8][0]):02d} wakes to an order · 0:{int(T[9][0]):02d} the platform · {ts(T[17][0])} sign up · {ts(T[18][0])} Selmo</p>
<div class=figs><div><b>≈{END:.0f} s</b>estimated length</div><div><b>{WORDS}</b>words of narration</div><div><b>{sum(1 for x in N if x[1] == "kept")} / {sum(1 for x in N if x[1] == "edited")} / {sum(1 for x in N if x[1] == "new")}</b>lines kept / edited / new</div><div><b>Amy</b>same ElevenLabs voice</div></div>
</div></header>

<div class=dec><div class=w><h2>What I need from you</h2><ol>
<li><b>Approve the narration</b> below, or mark the lines to change. I don’t generate the new voiceover until you do.</li>
<li><b>Answer the product questions</b> in <a href="#accuracy" style="color:inherit">Accuracy</a> (stock after a sale, the invoice fee line, the customer’s payment screen, delivery partner choice and logos). Each has a safe default if you’d rather not.</li>
<li><b>Say yes or no to ElevenLabs Music</b> for a paid ad on your plan, and whether to add a comment call to action.</li>
</ol></div></div>

<nav><div class=w><a href="#script">Narration</a><a href="#scenes">Scenes</a><a href="#midnight">Midnight</a><a href="#platform">Platform</a><a href="#sound">Sound</a><a href="#cta">Call to action</a><a href="#accuracy">Accuracy</a><a href="#kept">Kept from v3</a></div></nav>

<section id=script><div class="w two">
<div><h2>The extended narration</h2>
<p>Built on your approved script: {sum(1 for x in N if x[1] == "kept")} lines stay word for word, {sum(1 for x in N if x[1] == "edited")} are edited and {sum(1 for x in N if x[1] == "new")} are new. Times are estimates at the v3 take’s pace and will follow the real read. Bold marks the subtitle highlight.</p>
<table><thead><tr><th>Starts</th><th>Line</th><th>Status</th></tr></thead><tbody>
{script_rows()}
</tbody></table></div>
<div><div class=card><h3>What changed, and why</h3><ul class=t>
<li><b>“It’s midnight.”</b> opens the film: three words that set the scene before the approved hook line, which stays as it was.</li>
<li><b>“too busy to reply” → “asleep”</b>, then the busy situations follow as a new line built from your v3 words (“attending to another customer” is new). The midnight sale stays the spine; the day is a cutaway.</li>
<li><b>“She lives right inside your WhatsApp, your Instagram and your online store.”</b> is the line you asked for, placed straight after her introduction.</li>
<li><b>“So you wake up to new orders, not missed messages.”</b> pays off the midnight story before the turn to the platform.</li>
<li>The five feature lines are your wording, lightly tightened (“Receive payments, and keep track of your sales.”).</li>
<li><b>“Your online store, inventory, orders, payments and delivery, all working together in one system.” → “All of it, working together in one system.”</b> The features have just been named and shown one by one, so the list would repeat; all six names stay on screen instead. Say if you prefer the full list back (+4 s).</li>
<li><b>CTA:</b> your example, with “Tap” in place of “Click”, since most people see this on a phone.</li></ul></div>
<div class=card><h3>The read</h3><ul class=t>
<li>Same ElevenLabs voice (V2eZElP7Lz5raPWtjrET, “Amy”) and model as v3, two takes, the livelier one chosen.</li>
<li>Checked as before: an independent transcription must match every word of the approved script, and “Amaka”, “Selmo”, “Fez” and “GIG” are listened for specifically.</li>
<li>Length: about {END:.0f} seconds. That is long for a scroll-stopping ad; the hook lands in the first three seconds, and if you want a 60-second cut later, the busy-day line and the benefit line are the first to go.</li></ul></div></div>
</div></section>

<section id=scenes><div class=w>
<h2>The revised scene sequence</h2>
<p>Twenty scenes, one continuous story, carried by one camera: every transition happens through something already on screen (a screen’s light, a message, a dot, an alert). The film’s engine stays; what’s new is real 3D. Phones, the bedroom, the counter, packages and the map are three.js scenes, lit from one direction, with the app screens drawn live onto the phones.</p>
{scenes()}
</div></section>

<section id=midnight><div class="w two">
<div><h2>Where the midnight story appears</h2>
<p>It isn’t only an opening. It frames the first half, and the rest of the problem plays inside it.</p>
<ol class=steps>
<li><b>{ts(T[0][0])} Opening</b><span>Tobi in bed at 11:47 PM, browsing Nkem Studio’s store, messages the shop on WhatsApp.</span></li>
<li><b>{ts(T[1][0])} Asleep</b><span>Nkem’s phone lights up on the bedside table; she sleeps on.</span></li>
<li><b>{ts(T[2][0])} The day, as a cutaway</b><span>The same phone at the shop counter: serving a walk-in customer, packing, arranging delivery. Different times, same problem.</span></li>
<li><b>{ts(T[3][0])} Back to midnight</b><span>“Hello??” at 11:52 PM; Tobi starts to give up.</span></li>
<li><b>{ts(T[5][0])} The reveal</b><span>The lime dot becomes the moon; Amaka rises in front of it.</span></li>
<li><b>{ts(T[7][0])} The sale</b><span>Amaka closes it in the WhatsApp chat at 11:53 PM; Tobi pays.</span></li>
<li><b>{ts(T[8][0])} The pay-off</b><span>The order alert lights Nkem’s phone in the dark; dawn; she wakes to it at 7:00 AM.</span></li>
</ol></div>
<div class=card><h3>The same customer, start to finish</h3><p>Tobi becomes impatient and starts typing “never mind”, but never leaves: Amaka’s dots appear and the draft is deleted. The purchase Amaka completes is the one Tobi started, as your brief asks. In the platform half, Tobi’s order is the one that gets sent out, so one order runs through the whole film.</p>
<h3 style="margin-top:16px">Relatable, not staged</h3><ul class=t><li>A WhatsApp message to a business at midnight</li><li>“abeg”, ₦ prices, Lekki and Abuja</li><li>Satin bonnet, wrapper, packed orders by the door</li><li>A dispatch rider on a motorbike</li></ul></div>
</div></section>

<section id=platform><div class="w two">
<div><h2>How the wider platform is shown</h2>
<p>After “But Selmo doesn’t just give you a sales agent.” each feature gets about four seconds and one complete action, with no feature-name cards. The voice names it; the picture shows it happening.</p>
<ol class=steps>
<li><b>Store in minutes</b><span>A speeded-up build: name, free .com.ng domain registered, colour changed with the store updating live, products dropped in, store live.</span></li>
<li><b>Inventory</b><span>Stock counts on shelves; brown restocked (+8 rolls in); a new product added from a photo.</span></li>
<li><b>Invoices</b><span>An Instagram DM order turned into an invoice from the catalogue, folded into one payment link, sent into the same chat.</span></li>
<li><b>Payments</b><span>The customer pays by card; Selmo’s WhatsApp order alert; sales today rolls up; the money goes to the Selmo Wallet.</span></li>
<li><b>Delivery</b><span>Send out; the partner strip (GIG Logistics, Fez Delivery, AAJ Logistics, Terminal Africa, UPS); a rider collects at the door; a route across Lagos and an arc abroad.</span></li>
<li><b>One system</b><span>All six, Amaka included, fold into the Selmo logo, joined by the path Tobi’s order took.</span></li>
</ol></div>
<div class=card><h3>Why this order</h3><p>It follows a business’s life: you open a store, stock it, sell (Amaka, invoices), get paid, ship. Amaka’s scene is the emotional peak; the platform is the second energy peak in the music, so the film doesn’t sag after her.</p>
<h3 style="margin-top:16px">Money on screen adds up</h3><ul class=t><li>Tobi: ₦35,000 list, 10% limit = ₦31,500 floor; ₦30,000 refused; ₦32,000 agreed + ₦2,500 delivery = ₦34,500</li><li>Invoice: 2 × ₦35,000 + delivery to Abuja (sample fee shown once fees are confirmed)</li><li>No wallet balances after fees, no account numbers</li></ul></div>
</div></section>

<section id=sound><div class="w two">
<div><h2>Sound: real foley from ElevenLabs, a score with a personality</h2>
<p>ElevenLabs sound effects work from here (about 25 credits a sound). Every effect is tied to one action on screen, in the same cue list that times the picture, so if the picture moves the sound moves with it. No repeated notification sound, no beeps for their own sake, no stock whooshes.</p>
<ol class=steps>{''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in SFX)}</ol>
<p class=note style="margin-top:14px">Mix rules carry over from v3: the voice sits about 12 LU above everything else, the music ducks 12 dB in the speech band under every phrase, and the master is −14 LUFS with peaks below −1 dBTP.</p></div>
<div><h3 style="margin-bottom:12px">Music energy through the film</h3>
<div class=arc>{''.join(f'<div><span>{e(n)}</span><span class=b><i class="{"pk" if v >= 85 else ""}" style="width:{v * .5:.0f}%"></i><em>{e(d)}</em></span></div>' for n, v, d in MUSIC)}</div>
<div class=card style="margin-top:18px"><h3>The music</h3><ul class=t>
<li><b>Preferred:</b> a produced Afro-house track with amapiano log drums from ElevenLabs Music, generated after the voice is recorded and cut to it: sparse night keys, a groove for the busy day, silence for the lost sale, the drop on “Meet Amaka” with a hook that gives her personality, a second lift for the platform, and a resolve on the logo.</li>
<li><b>If you’d rather not use it:</b> I rebuild my original score with a stronger arrangement, which needs no licence.</li></ul></div>
<div class=card><h3>ElevenLabs credits</h3><table><tbody>{''.join(f'<tr><td>{e(a)}</td><td class=n style="color:inherit">{e(b)}</td></tr>' for a, b in BUDGET)}</tbody></table></div></div>
</div></section>

<section id=cta><div class=w>
<h2>The call to action and the close are two different screens</h2>
<div class=cta>
<div class="card dark"><span class=note style="color:#AEB6D0">{ts(T[17][0])} · navy, full bleed</span><p class=big>Ready to run your business smarter?<br>Get started with Selmo today.</p><span class=pill>Sign up ↓</span><p class=note style="color:#AEB6D0;margin-top:14px">The arrow points at the ad’s own sign-up button under the video. Large type, one line at a time, nothing else on screen, inside the Reels safe zone.</p></div>
<div class=card><span class=note>{ts(T[18][0])} · light, calm</span><p class=big>selmo<br>Sell Better. Full Business <span style="background:var(--l);color:var(--m);padding:0 4px;border-radius:4px">Automation.</span></p><p class=note>useselmo.com. The official logo tile, the v3 lockup, two seconds of breathing room and the music’s final chord. No button, no arrow, no other text.</p></div>
</div>
<p class=note style="margin-top:14px">Optional, only if you confirm it: a second line under the CTA, “Or comment AMAKA, and she’ll reply.” It’s a strong hook, but only if Amaka really answers comments on Selmo’s own Instagram.</p>
</div></section>

<section id=accuracy><div class="w two">
<div><h2>Accuracy: every feature checked on useselmo.com</h2>
<p>Read on 18 December 2026 (homepage and blog).</p>
<table><thead><tr><th>Shown</th><th>Source</th></tr></thead><tbody>
{''.join(f'<tr><td><b style="background:none;padding:0">{e(a)}</b><br><span class=note>{e(b)}</span></td><td>{e(c)}</td></tr>' for a, b, c in F)}
</tbody></table></div>
<div><div class=card><h3>Questions, each with a safe default</h3><ul class=t>{''.join(f'<li><b>{e(a)}.</b> {e(b)}</li>' for a, b in ASK)}</ul></div>
<div class=card><h3>A correction from v3</h3><p>The homepage says Amaka chats “as you, using your name and your photo”. So in v4 the customer’s chat shows the shop’s name and photo, and Amaka’s face sits beside the phone rather than next to her messages.</p></div></div>
</div></section>

<section id=kept><div class=w>
<h2>Kept from v3</h2>
<p>Not starting over: these carry into v4, rebuilt where needed for the new camera and lighting.</p>
<div class=kept>{''.join(f'<figure><img src="frames/{i}.webp" alt="{e(c)}" width=360 height=640 loading=lazy><figcaption>{e(c)}</figcaption></figure>' for i, c in KEPT)}</div>
<ul class=t style="margin-top:18px"><li>The official Amaka image on the same rig; the official logo, never redrawn</li><li>Navy #0B1437, lime #C6F24E and Plus Jakarta Sans; no new colours or fonts</li><li>Word-synced subtitles that match the narration exactly, at most two short lines</li><li>The negotiated chat, its prices and the payment link</li><li>The frame-accurate renderer, motion blur, the Reels safe zone and the −14 LUFS mix</li></ul>
</div></section>

<footer><div class=w>Selmo · first brand film · v4 proposal, 18 December 2026. Nkem Studio, Tobi and the Abuja customer are fictional examples. After approval: new narration, alignment, the new 3D scenes, ElevenLabs sound and music, render, then the same checks as v3.</div></footer>
</body></html>
"""
open(os.path.join(HERE, 'index.html'), 'w').write(PAGE)
print(len(PAGE), 'bytes', f'{END:.1f} s', WORDS, 'words')
