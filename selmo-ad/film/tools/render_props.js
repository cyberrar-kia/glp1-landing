// Renders the 3D props (tools/props.html) to assets/props/*.png and assets/props/meta.json
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const { start } = require('./server');
(async () => {
  const root = path.resolve(__dirname, '..');
  const { srv, url } = await start(root);
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 800 } });
  p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto(url + '/tools/props.html');
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const out = await p.evaluate(() => window.renderAll());
  const dir = path.join(root, 'assets/props'); fs.mkdirSync(dir, { recursive: true });
  for (const [k, v] of Object.entries(out)) {
    if (k === 'meta') continue;
    fs.writeFileSync(path.join(dir, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  }
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(out.meta, null, 1));
  console.log(Object.keys(out).join(' '));
  await b.close(); srv.close();
})();
