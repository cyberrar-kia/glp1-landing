/* Frame-accurate render of Advert 02: N browser workers draw frames with film.frame(t) and stream raw RGBA
   into per-chunk ffmpeg encodes; the chunks are then joined and finished in one pass (with the mix if given).
   node tools/render.js --out ../../renders/selmo-advert02-9x16.mp4 [--from 0] [--to 92.24] [--workers 4]
                        [--samples 12] [--audio ../audio/out/mix.wav] [--scale 1] [--crf 17] */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const { start } = require('./server');
const TL = require('../timeline');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', path.join(__dirname, '../../../renders/selmo-advert02-9x16.mp4')));
const FROM = +arg('from', 0), TO = +arg('to', TL.duration), WORKERS = +arg('workers', 4), SAMPLES = +arg('samples', 12);
const AUDIO = arg('audio', null), SCALE = +arg('scale', 1), CRF = arg('crf', '17');
const FPS = TL.fps, W = 1080, H = 1920;
const run = (cmd, args) => new Promise((res, rej) => { const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = ''; p.stderr.on('data', d => err += d); p.on('close', c => c ? rej(new Error(cmd + ' ' + c + '\n' + err.slice(-2000))) : res()); });

async function worker(id, frames, url, tmp) {
  const file = path.join(tmp, `chunk_${String(id).padStart(2, '0')}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', `scale=${Math.round(W * SCALE / 2) * 2}:${Math.round(H * SCALE / 2) * 2}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '10', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', file], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c ? rej(new Error('ffmpeg chunk ' + c)) : res()));
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '/advert02/film/index.html?render=1'); await p.evaluate(() => window.film.ready);
  let n = 0; const t0 = Date.now();
  for (const f of frames) {
    const b64 = await p.evaluate(async ([t, s]) => {
      await window.film.frame(t, s);
      const d = window.film.ctx.getImageData(0, 0, 1080, 1920).data;
      return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.slice(fr.result.indexOf(',') + 1)); fr.readAsDataURL(new Blob([d])); });
    }, [f / FPS, SAMPLES]);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++n % 60 === 0) console.log(`w${id} ${n}/${frames.length} ${((Date.now() - t0) / n).toFixed(0)}ms/f`);
  }
  ff.stdin.end(); await done; await b.close();
  if (errs.length) console.log(`w${id} page errors:`, errs.slice(0, 5));
  return file;
}
(async () => {
  const tmp = path.resolve(__dirname, '../out/tmp'); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(path.dirname(OUT), { recursive: true });
  for (const f of fs.readdirSync(tmp)) fs.unlinkSync(path.join(tmp, f));
  const { srv, url } = await start(path.resolve(__dirname, '../../..'));      // server root: selmo-ad (shared fonts, logos)
  const f0 = Math.round(FROM * FPS), f1 = Math.round(TO * FPS), all = [];
  for (let f = f0; f < f1; f++) all.push(f);
  const per = Math.ceil(all.length / WORKERS), t0 = Date.now();
  const files = await Promise.all(Array.from({ length: WORKERS }, (_, i) => all.slice(i * per, (i + 1) * per)).filter(c => c.length)
    .map((c, i) => worker(i, c, url, tmp)));
  srv.close();
  const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, files.map(f => `file '${f}'`).join('\n'));
  const args = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list];
  if (AUDIO) args.push('-ss', String(FROM), '-t', String(TO - FROM), '-i', path.resolve(AUDIO));
  args.push('-map', '0:v'); if (AUDIO) args.push('-map', '1:a');
  args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-tune', 'animation', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS), '-g', String(FPS * 2), '-movflags', '+faststart');
  if (AUDIO) args.push('-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-shortest');
  args.push(OUT);
  await run('ffmpeg', args);
  console.log(`done ${OUT} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch(e => { console.error(e); process.exit(1); });
