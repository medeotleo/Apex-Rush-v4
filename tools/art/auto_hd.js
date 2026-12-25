// fotografa le auto ad alta definizione (assets/models) su fondo trasparente per le caselle delle squadre
// uso: server su 8165, node tools/art/auto_hd.js <cartella> <chiavi|all> [yaw] [pitch] [fov] [dist]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
const [,, out, keys, yaw = '-38', pitch = '13', fov = '26', dist = '330', tag = ''] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  await p.route(/game\.js/, r => r.fulfill({ body: '', contentType: 'text/javascript' }));
  await p.goto('http://localhost:8165/index.html');
  await p.evaluate(() => { CarImport.start(APEX_TEAMS, { toast() {}, first: () => 0 }); });
  const all = await p.evaluate(() => APEX_TEAMS.map(t => t.key)), L = keys === 'all' ? all : keys.split(',');
  for (const k of L) {
    await p.evaluate(k => CarImport.wait(k), k);
    const d = await p.evaluate(({ k, yaw, pitch, fov, dist }) => {
      const T = THREE, W = 1152, H = 864, r = window.__r || (window.__r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); r.setSize(W, H, false); r.setClearColor(0, 0);
      const s = new T.Scene(), m = CarImport.instance(k, 200); m.traverse(o => { if (o.material) [].concat(o.material).forEach(q => { q.transparent = false; q.opacity = 1; q.depthWrite = true; }); }); m.visible = true; s.add(m);
      s.add(new T.HemisphereLight(0xfff0dc, 0x8a78a0, 1.15)); const l = new T.DirectionalLight(0xffe2ac, 2.1); l.position.set(-150, 170, 120); s.add(l);
      const c = new T.PerspectiveCamera(+fov, W / H, 1, 3000), a = yaw * Math.PI / 180, e = pitch * Math.PI / 180; c.position.set(Math.cos(a) * Math.cos(e) * dist, 20 + Math.sin(e) * dist, -Math.sin(a) * Math.cos(e) * dist); c.lookAt(0, 20, 0); r.render(s, c); return r.domElement.toDataURL('image/png');
    }, { k, yaw, pitch, fov, dist });
    fs.writeFileSync(`${out}/${k}${tag}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(k);
  }
  await b.close();
})();
