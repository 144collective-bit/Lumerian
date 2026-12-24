// Bakes the door pictures. Start Vite first (npx vite --port 5199), then, with Playwright to hand:
//   node scripts/door-art/bake.cjs OUT major,wands,cups,swords,pentacles 720 22
// A name may be followed by one layer, as in cups:drop. Leave the app's files alone meanwhile: a save reloads the page.
//   python3 scripts/door-art/encode.py OUT
// The width must divide by three (the pictures are 3 by 4); the last number is how many exposures are added up.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , out, names, W, N] = process.argv; if (+W % 3) throw new Error('the width must divide by three');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync(out, { recursive: true });
  await Promise.all(names.split(',').map(async (name) => {
    const [n, only] = name.split(':');
    const p = await b.newPage(); p.setDefaultTimeout(0); p.on('pageerror', (e) => console.log('ERR', n, e.message));
    await p.goto('http://localhost:5199/scripts/door-art/index.html'); await p.waitForFunction('window.ready', null, { timeout: 20000 });
    for (const l of (await p.evaluate('layers'))[n].filter((l) => !only || l === only)) { const d = await p.evaluate(([n, l, W, N]) => window.bake(n, l, W, (W * 4) / 3, N), [n, l, +W, +N]); fs.writeFileSync(`${out}/${n}-${l}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(n, l); }
  })); await b.close();
})();
