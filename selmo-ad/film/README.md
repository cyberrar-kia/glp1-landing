# Selmo · "Meet Amaka" (9:16 film)

The film is code. Every frame is drawn by `FILM.draw(ctx, t)` as a pure function of time `t`, so any frame can be rendered exactly and any timing can be changed in one place.

- **Master (v4, narrated):** `../renders/selmo-amaka-v4-9x16.mp4`, 1080×1920, 30 fps, 86.6 s, H.264 High, bt709, AAC 48 kHz stereo, −14 LUFS integrated, true peak below −1 dBTP. Earlier cuts: `../renders/selmo-amaka-v3-9x16.mp4` (v3, 53 s) and `../renders/selmo-amaka-9x16.mp4` (v2, unnarrated). The v3 code is kept in `src/_v3/`, `audio/_v3/` and `vo/_superseded/v3/`.
- **Narration:** ElevenLabs voice `V2eZElP7Lz5raPWtjrET` ("Amy"), eleven_v4. `vo/build_final.py` builds `vo/narration_v4_final.flac` from three takes, all in that voice: v4 take A (`vo/narration_elevenlabs_v4_takeA.mp3`), whose whispered opening is replaced by the same two sentences said full-voiced (`vo/hook_v4_take1.mp3`), plus "Or comment AMAKA to get started." (`vo/cta_comment_v4_take1.mp3`), added after "Tap the sign-up button below." in two inserted bars so the ending keeps its place in the bar. Every take was transcribed independently with ElevenLabs Scribe (`vo/words_parts.json`); the combined word timings (`vo/words.json`) drive the whole timeline.
- **Real 3D** (three.js, WebGL): the shopper's phone, the city the message crosses, the three channel phones, and the Selmo platform tour and carousel (`src/three4.js`). The bedroom is a layered 2D illustration with depth of field (`src/night.js`). A primitive 3D sleeper read as a toy, so it was replaced.
- **Product screens** are redrawn from Selmo's own interface and site (`src/ui4.js`); `../docs/v4/accuracy.md` records what each one is based on.
- **Sound:** twelve real-world sounds from ElevenLabs Sound Effects (`audio/foley/`, with `sources.json` listing each prompt and generation). The score and the interface and brand sounds are synthesized in `audio/`. Amaka is the official image, rigged without redrawing her. Plus Jakarta Sans is under the OFL.

## Layout

| Path | What it is |
|---|---|
| `vo/` | The approved script (`script.txt`), the narration, its word timings, and `align.py`, which checks the timings against the script word by word and writes `vo.js`. |
| `timeline.js` | Every time used by the picture and the sound, placed on the spoken words: scenes, subtitles, chat messages, cues. The music grid is 119.13 BPM, with the drop on "Meet Amaka" at 20.58 s. |
| `src/film.js` | The fourteen scenes: actors, camera moves, transitions and word-synced subtitles. |
| `src/three4.js` | The WebGL sets: shopper phone, city, channel phones, floating product panels. |
| `src/night.js` | The bedroom at midnight and at 7 AM: three parallax layers with their own blur. |
| `src/ui4.js` | Selmo's screens and panels (store, domain, inventory, inbox, invoice, checkout, alert, wallet, sales, order, partners, route), each drawn from a state object. |
| `src/lib.js` | Brand tokens, easing, text and caption helpers. |
| `src/amaka.js` | The Amaka WebGL rig: head tilt, presenting arm, braid sway, breathing, circular clip, bottom fade. |
| `index.html` | Preview: the Play button and scrubber, `?t=12.5` to start at a given time, and `?render=1` to hide the UI. |
| `audio/` | `dsp.py` (instruments) and `build.py` (score, foley placement, synthesized sounds, narration, ducking, mix and loudness). They read `audio/timeline.json` and `audio/foley/`. `audio/stems/` keeps the delivered stems as FLAC: `vo`, `music` (ducked), `sfx` and `mix_master`. |
| `assets/` | The rigged Amaka, the prop renders and metadata, the logo tile, the five courier logos from useselmo.com (`partners/`) and the fonts. |
| `tools/` | Render, stills, timeline export, prop render and Amaka rig scripts. |

## Run it

These need Node 18+, ffmpeg, Python 3 with numpy, scipy and Pillow, and Playwright Chromium.

```bash
npm install
```

Preview at `http://localhost:8080/index.html`:

```bash
node -e "require('./tools/server').start('.', 8080).then(s => console.log(s.url))"
```

If the narration changes, re-align it first. This fails loudly if any spoken word differs from `vo/script.txt`:

```bash
python3 vo/align.py
```

After any change to `timeline.js`, rebuild the sound. This writes `audio/out/{vo,music,sfx,mix}.wav` and is deterministic (seeded):

```bash
node tools/export_timeline.js && python3 audio/build.py
```

Render the master. It takes about 15 minutes on 4 cores; `--samples` is the motion-blur sub-frame count for the camera whips and pushes:

```bash
node tools/render.js --out ../renders/selmo-amaka-v4-9x16.mp4 --samples 32 --workers 4 --audio audio/out/mix.wav
```

Render single frames for review:

```bash
node tools/stills.js /tmp/stills 13.9 17.4 51.9
```

Rebuild the assets, only if the sources change:

```bash
python3 tools/amaka_rig.py ../research/amaka/amaka-cutout-1024.png assets/amaka
```

```bash
node tools/render_props.js
```

## Editing notes

- **Subtitles** are built in `timeline.js` (`CARDS`) from the narration's own words; a card whose words do not match the narration in order stops the build. `*word*` marks the lime highlight.
- **Chat lines and their timing** are in `timeline.js` (`s6.msgs`). Prices: ₦35,000 list, a ₦31,500 floor (10% limit), the ₦30,000 ask refused, ₦32,000 agreed, ₦2,500 delivery, ₦34,500 total. Re-run the audio build after changing times, because typing, message and stop sounds follow the picture.
- **Mix:** the music ducks 12 dB in the speech band and 7 dB below 260 Hz while the narrator speaks; effects duck 7 dB and 3 dB. The voice sits about 10 dB over music and effects while she speaks. Foley takes are levelled first (ambiences to a −20 dBFS median, one-shots to a −1 dBFS peak), then set per cue in `build_sfx()`.
- **Platform scenes:** panel positions and the camera path are `PNL` and `CAMS` in `film.js`. The carousel (`carousel()`) is used twice: for the reveal, and to name the five parts in S10.
- **Safe zones:** critical content sits within x 72–1008 and y 270–1248. Subtitles sit at baseline y 360–372, and the stage is y 520–1250.
- **For a 16:9 version,** keep `timeline.js` and the audio, then re-lay out the actors in `film.js` for 1920×1080.
