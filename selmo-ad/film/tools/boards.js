// node tools/boards.js <outdir> [ids...]  -> <outdir>/<id>.png  (v3 storyboard design frames, src/boards.js)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const { start } = require('./server');
(async () => {
  const args = process.argv.slice(2), out = args.shift(); fs.mkdirSync(out, { recursive: true });
  const { srv, url } = await start(path.resolve(__dirname, '..'));
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '/tools/boards.html');
  const ids = await p.evaluate(() => window.ready);
  for (const id of (args.length ? args : ids)) {
    const data = await p.evaluate(id => window.board(id), id);
    fs.writeFileSync(path.join(out, id + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    console.log(id);
  }
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  await b.close(); srv.close();
})();
