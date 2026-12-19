# Selmo · Advert 02: "Why are you still running your business without a website?"

## Deliverables

| What | Where | Spec |
|---|---|---|
| Master film | `selmo-ad/renders/selmo-advert02-9x16.mp4` | 1080×1920 (9:16), 30 fps, H.264 High, AAC 320 kb/s stereo 48 kHz, 92.24 s, −14 LUFS integrated, true peak ≤ −1 dBTP |
| Narration | `advert02/vo/narration_final.flac` (with `vo/words.json`, every word timed) | 48 kHz mono, 92.24 s, voice "Amy" (V2eZElP7Lz5raPWtjrET), eleven_v4 |
| Stems | `advert02/audio/stems/vo.flac`, `sfx.flac`, `mix_master.flac` | 48 kHz stereo; vo + sfx = mix before mastering |
| Project files | `advert02/film/` (picture), `advert02/audio/build.py` (sound), `advert02/vo/` (narration assembly) | see "Rebuild" below |

There is no music. You asked to leave it for now. The mix leaves room for a licensed track: add it to `audio/build.py` as a third bus that ducks under the voice, the way the first ad did.

## Rebuild

```bash
cd selmo-ad/advert02/film
python3 tools/prep_assets.py          # stills, clip frames, screen corners from assets/gen
node tools/export_timeline.js         # timeline.js -> audio/timeline.json
python3 ../audio/build.py             # sound design + mix -> audio/out/
node tools/render.js --audio ../audio/out/mix.wav   # -> selmo-ad/renders/selmo-advert02-9x16.mp4
```

All timings come from the narration's word times (`vo/vo.js`), through `film/timeline.js`. The picture (`film/src/film.js`) and the sound (`audio/build.py`) both read that one timeline, so they stay in sync. `film/index.html?t=30` previews any frame in a browser. Serve the `selmo-ad` folder (`node film/tools/server.js ../..`).

## What is real and what is generated

**Real, used unchanged**
- The Selmo logo (`ui/selmo-logo-tile.png`, the same file as the first ad).
- The GIG Logistics logo, as shown on useselmo.com (`film/assets/partners/gig.png`). It keeps its proportions, sits on a plain white tile, and is captioned "Example delivery partner".

**Rebuilt from the real product**
- **Selmo dashboard.** Rebuilt from your screenshot of the real dashboard, with the same layout, sidebar, cards and chart. Your name, store name and merchant ID are replaced: the film shows "NKEM STUDIO" and a made-up merchant ID. The figures are demo figures, and a "Demo figures · illustration" label shows while the numbers are on screen.
- **Storefront.** Rebuilt from a screen recording of a live store on Selmo's storefront template (`ui/store.html`). The store is "Nkem Studio" with generated products. The film stops at "Add to cart" and shows no checkout or payment.

**Generated with ElevenLabs** (flow BEsC18nXcrX4PPNDEv25)

| Asset | Model / note | Generation ID |
|---|---|---|
| Narration, opening line ("Why are you still… five minutes?") | eleven_v4, Amy, hook test take A (used) | DKyqySWYBXRDN5fO90JQ |
| Narration, rest of script | eleven_v4, Amy, full take B (used) | fnuvtsoqfB0l8gVCp8Ar |
| Narration, alternates | hook test B / full take A (not used) | thrjqPfW91mW8ZOw6BkY / M6HymgwkYnc13to59sGw |
| Cartoon character sheet (Nkem) | image | bqCGW4qFGQUlpi6nVc20 |
| Cartoon: boutique hook shot | image | C1er0s3FbOw1ibIj5jlj |
| Cartoon: hopeful face | image | 86qOWkXVb8cnpnYwgEfu |
| Cartoon: disappointed face | image edit of the hopeful face | AQEjgciL7zizTVjZ3VUw |
| Cartoon: smiling, showing her phone | image | 2Pq5dpl5YTW0TpL9YdxM |
| Cartoon: thinking | image | GPdnvA72ocuVVjquIZlX |
| Cartoon: headache | image | 3GZKNgrNMj7pnlmlv66w |
| Cartoon: at her laptop | image | PDUy3RGPFagLnLnodnM9 |
| Cartoon: packing an order | image | QPc6mBq1Bn4OrEqy4bJw |
| Motion: face falls as the customer leaves | Kling 2.5 Turbo, from the hopeful face | EZlE3kbdlvYOcpfvwhBo |
| Motion: packing the order | Kling 2.5 Turbo, from the packing shot | tOMlJpH0s6SWNFTe1jxi |
| Products: three totes | image (cut into single product photos) | M8PKKcmGIcVFAInvpEJC |
| Products: scarves | image | 750Y1FpNYpnv4LVrJ8l3 |
| Products: store hero | image | CfRvsDEfRrCOnEY0s6E1 |
| Pose-guide stills (realistic; references only, not in the film) | image | rQJ8zhx5kC2wZb3L2r3b, 5otY85wVaXSayK8dGnmn, H2YJfOcRMGLxN1cFuorz, AxDEui91jlhDfCI8pv0Q, MLsydEn02mU6eNfi3OWc, U9KdkHdI34WlQ1R6jlda, 3hwJLpFwvOseoAq8r5wz, yfbkU8PNSfciVgqsAScb, rZHOaUTrpKk20JXppAlQ |

**Sound**
- **Real-world sounds:** the licensed ElevenLabs Sound Effects takes made for the first Selmo ad, reused (`film/audio/foley/sources.json` has the prompts):
  - boutique bed: rPOAQU8P3EM8Nwk6GECV
  - phone buzz: THel5jvzVC9kfSPsUC7W
  - thumb typing: a8iFHZ9vbjw8hvBU933N
  - screen tap: 1z9sMipja8pSFps655TU
  - laptop keys: NcJCBZEYs4vRoyuTAMd3
  - tote set down: 3RdXkoHr5BjbEIgdhcgJ
- **Everything else is original**, synthesized in `audio/build.py` from oscillators and noise with no samples. That covers the interface ticks, pops, swells, paper, ringback, notification pile-up, the Selmo chime and the sign-off. The Selmo chime and the "Sel-mo" sign-off are the same notes as in the first ad, so the two ads share a sonic logo.
- **Mix:** the effects duck under every phrase. While the narration is speaking, the voice sits about 17 dB above the effects.

**Type and icons:** Plus Jakarta Sans, Playfair Display and Noto Color Emoji (all SIL Open Font License); Lucide icons (ISC).

## Production notes and limitations

1. **Music is on hold.** The film has narration and sound effects only.
2. **"Comment WEBSITE"** works only if someone on your team answers those comments quickly. The film shows a reply from Selmo as an example.
3. **"Click the sign-up button below this video"** assumes a paid ad with a Sign Up button. For an organic post, add a link in the caption or bio.
4. **"FREE"** always appears with "Get 2 days of free access when you sign up.", both at the hook and at the call to action.
5. **"Five minutes"** is shown against store creation only, with the timer on the store being built.
6. **Illustrative data:** the order notification ("New order 🎉 ₦35,000 · Èkó Tote · Adaeze O.") and the dashboard figures are made up. The dashboard carries the demo label. No account details, bank details or payment confirmations are shown.
7. **The phone pop-up:** the face-fall motion clip invented a pop-up on her phone screen. The film covers it with a "New message" bubble and shows a readable notification at the top of the frame.
8. **Footwear:** the cartoon character sheet shows Nkem in flats rather than the earlier stills' sneakers. Her feet are barely on screen.
9. **ElevenLabs credits:** about 11,820 of the approved 16,042 were used for Advert 02. The sound stage used no new credits: every effect is reused or synthesized.
   - Scribe transcription was billed about 947 credits against a 26-credit estimate, so it was not used again.
   - Image and video estimates came in at about twice the actual charge.
10. **Safe area:** every super, subtitle, label and the logo lock-up sits inside the Instagram safe area (x 72–1008, y 270–1248). Only the background picture runs outside it. The master also plays as-is on X, which accepts 9:16 video.
