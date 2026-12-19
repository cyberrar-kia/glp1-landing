// node tools/stills.js <outdir> [--blur] t1 t2 ...   -> <outdir>/f_<t>.png (full 1080x1920 frames)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const { start } = require('./server');
(async () => {
  const args = process.argv.slice(2); const out = path.resolve(args.shift()); const blur = args[0] === '--blur' ? (args.shift(), 12) : 1;
  fs.mkdirSync(out, { recursive: true });
  const { srv, url } = await start(path.resolve(__dirname, '../../..'));      // server root: selmo-ad (shared fonts, logos)
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '/advert02/film/index.html?render=1');
  await p.evaluate(() => window.film.ready);
  for (const a of args) {
    const t = +a; const t0 = Date.now();
    try {
      const data = await p.evaluate(async ([t, s]) => { await window.film.frame(t, s); return window.film.canvas.toDataURL('image/png'); }, [t, blur]);
      fs.writeFileSync(path.join(out, `f_${t.toFixed(2)}.png`), Buffer.from(data.split(',')[1], 'base64'));
      console.log(t.toFixed(2), (Date.now() - t0) + 'ms');
    } catch (e) { console.log(t.toFixed(2), 'ERROR', e.message.split('\n')[0]); }
  }
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  await b.close(); srv.close();
})();
