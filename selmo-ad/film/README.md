# Selmo · "Meet Amaka" (9:16 film)

The film is code. Every frame is drawn by `FILM.draw(ctx, t)` as a pure function of time `t`, so any frame can be rendered exactly and any timing can be changed in one place.

- **Master (v3, narrated):** `../renders/selmo-amaka-v3-9x16.mp4`, 1080×1920, 30 fps, 53.0 s, H.264 High, bt709, AAC 48 kHz stereo, −14 LUFS integrated, true peak below −1 dBTP. The earlier unnarrated cut is `../renders/selmo-amaka-9x16.mp4` (v2).
- **Narration:** ElevenLabs voice `V2eZElP7Lz5raPWtjrET` ("Amy"), take A, in `vo/narration_elevenlabs_takeA.mp3`. It is imported unchanged. Its word timings (`vo/words.json`, from ElevenLabs Scribe) drive the whole timeline.
- **Everything else here is original.** The score and sound effects are synthesized in `audio/`. The 3D props are rendered from `tools/props.html`. Amaka is the official image, rigged without redrawing her. Plus Jakarta Sans is under the OFL.

## Layout

| Path | What it is |
|---|---|
| `vo/` | The approved script (`script.txt`), the narration, its word timings, and `align.py`, which checks the timings against the script word by word and writes `vo.js`. |
| `timeline.js` | Every time used by the picture and the sound, placed on the spoken words: scenes, subtitles, chat messages, cues. The music grid is 112 BPM, with the drop on "Meet Amaka" at 21.43 s. |
| `src/film.js` | The eleven scenes: actors, camera moves, transitions and word-synced subtitles. |
| `src/lib.js` | Brand tokens, easing, text and caption helpers. |
| `src/amaka.js` | The Amaka WebGL rig: head tilt, presenting arm, braid sway, breathing, circular clip, bottom fade. |
| `index.html` | Preview: the Play button and scrubber, `?t=12.5` to start at a given time, and `?render=1` to hide the UI. |
| `audio/` | `dsp.py` (instruments) and `build.py` (score, SFX, narration, ducking, mix and loudness). They read `audio/timeline.json`. `audio/stems/` keeps the delivered stems as FLAC: `vo`, `music` (ducked), `sfx` and `mix_master`. |
| `assets/` | The rigged Amaka, the prop renders and metadata, the logo tile and the fonts. |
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

Render the master. It takes about 8 to 10 minutes on 4 cores; `--samples` is the motion-blur sub-frame count for the camera whips and pushes:

```bash
node tools/render.js --out ../renders/selmo-amaka-v3-9x16.mp4 --samples 32 --workers 4 --audio audio/out/mix.wav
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
- **Mix:** the music ducks 12 dB in the speech band and 7 dB below 260 Hz while the narrator speaks. The voice sits about 12 LU over the bed (K-weighted median).
- **Safe zones:** critical content sits within x 72–1008 and y 270–1248. Subtitles sit at baseline y 360–372, and the stage is y 500–1240.
- **For a 16:9 version,** keep `timeline.js` and the audio, then re-lay out the actors in `film.js` for 1920×1080.
