"""Narration for the v3 film. Writes vo/script.json: one entry per phrase with a planned start and
length (a guide read at ~2.8 words/s plus the pauses marked here). After recording, vo/align.py
replaces the planned times with the measured ones and timeline.js follows them."""
import json, re
RATE = 2.8   # words per second for a calm, confident read (~168 wpm)
# (scene, phrase, pause after in s, emphasis word or '')
P = [
 ('S1', "A customer finds exactly what they want on your online store.", .3, 'exactly'),
 ('S1', "They're interested,", .15, ''),
 ('S1', "they have a question,", .15, 'question'),
 ('S1', "so they message you.", .5, ''),
 ('S2', "But you're busy.", .2, 'busy'),
 ('S2', "Packing orders, delivering, restocking.", .35, ''),
 ('S2', "Meanwhile, your customer is waiting.", .35, 'waiting'),
 ('S2', "And every unanswered message is a sale slipping away.", .85, 'slipping away'),
 ('S3', "Now imagine someone who never misses a customer.", .75, 'never misses'),
 ('S3', "Meet Amaka,", .2, 'Amaka'),
 ('S3', "your AI sales agent.", .7, 'AI sales agent'),
 ('S4', "She answers questions instantly,", .55, 'answers'),
 ('S4', "checks what's in stock,", .55, 'stock'),
 ('S4', "quotes the delivery fee,", .55, 'delivery'),
 ('S4', "negotiates within your limits,", .6, 'your limits'),
 ('S4', "and sends a payment link to complete the order.", .75, 'payment link'),
 ('S5', "And Amaka is just one part of the system.", .3, 'one part'),
 ('S5', "Selmo brings your online store, inventory, orders, payments and delivery together,", .05, 'together'),
 ('S5', "in one place.", .75, 'one place'),
 ('S6', "Spend less time chasing sales,", .2, ''),
 ('S6', "and more time growing your business.", .55, 'growing'),
 ('S6', "Selmo.", .3, 'Selmo'),
 ('S6', "Sell better.", .2, ''),
 ('S6', "Full business automation.", 0, ''),
]
t, out = 0.45, []   # the picture hooks for 0.45 s before the first word
for sc, s, pause, em in P:
    n = len(re.findall(r"[A-Za-z']+", s)); d = n / RATE + .12 * s.count(',') + .18 * max(0, s.count('.') - 1)
    out.append(dict(scene=sc, text=s, start=round(t, 2), dur=round(d, 2), emphasis=em)); t += d + pause
tail = 1.6   # logo and address hold after the last word
doc = dict(rate_wps=RATE, words=sum(len(re.findall(r"[A-Za-z']+", p[1])) for p in P), vo_end=round(t, 2), film_end=round(t + tail, 2),
           pronounce={'Amaka': 'ah-MAH-kah (three even syllables, stress on the middle)', 'Selmo': 'SEL-moh'}, phrases=out)
json.dump(doc, open('vo/script.json', 'w'), indent=1, ensure_ascii=False)
sc = {}
for p in out: sc.setdefault(p['scene'], [p['start'], 0]); sc[p['scene']][1] = p['start'] + p['dur']
print(doc['words'], 'words; VO ends', doc['vo_end'], 's; film', doc['film_end'], 's')
for k, (a, b) in sc.items(): print(k, a, round(b, 2))
for p in out: print(f"{p['start']:6.2f} {p['dur']:5.2f}  {p['text']}")
