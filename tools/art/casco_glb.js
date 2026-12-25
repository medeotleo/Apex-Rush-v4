// il casco di CUSTOM (dal GLB del casco) fotografato con il sole basso a sinistra, in varie livree -> tools/art/caschi/*.png
// uso: server su 8165, node casco_glb.js lista.json ; lista: [{n, tpl, cols:[3], visor:{type,tint,refl}, yaw, pitch}]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs'), path = require('path'); const L = JSON.parse(fs.readFileSync(process.argv[2]));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  await p.route(/\/custom\.js/, async r => { let t = fs.readFileSync(path.join(__dirname, '../../custom.js'), 'utf8'); t = t.replace('function mkHelmet(look, ps, env) {', 'window.__mk = (l, e) => mkHelmet({ helmet: Object.assign(defHelmet(), l) }, { helmet: null }, e);\nfunction mkHelmet(look, ps, env) {').replace(/soft: 0\.42, edges: 0\.34, envK: 0\.4/, 'soft: 0.85, edges: 0, envK: 0.25'); r.fulfill({ body: t, contentType: 'text/javascript' }); });
  await p.goto('http://localhost:8165/index.html', { waitUntil: 'load' }); await p.waitForFunction(() => window.__mk && window.HELMD, null, { timeout: 60000 });
  for (const o of L) {
    const d = await p.evaluate(o => {
      const V = Vox, CG = CharGen, cv = document.createElement('canvas'), vw = new V.Viewer(cv, {}), S = 900; const h = window.__mk({ tpl: o.tpl, cols: o.cols, finish: 'gloss', visor: o.visor || { type: 'smoke', tint: '#2a2342', refl: 1 } }, vw.env);
      vw.auto = false; vw.floor.visible = false; vw.content.add(h.mesh.group); vw.renderer.setPixelRatio(1); vw.renderer.setSize(S, S, false); vw.camera.aspect = 1; vw.camera.updateProjectionMatrix();
      const yaw = o.yaw, pi = o.pitch == null ? 0.10 : o.pitch, D = vw.fitDist(23.5 * CG.HK), c = Math.cos(pi); vw.camera.position.set(D * Math.sin(yaw) * c, D * Math.sin(pi), D * Math.cos(yaw) * c); vw.camera.lookAt(0, 0, 0);
      const s = yaw - 0.95; vw.lights[1].position.set(Math.sin(s) * 200, 190, Math.cos(s) * 200); vw.lights[1].color.setHex(0xffe6bc); vw.lights[0].color.setHex(0xfff0e0); vw.lights[0].groundColor.setHex(0x6a5a86); vw.setLight(0.62, 0.95, 0.0, 0xffffff);
      vw.renderer.render(vw.scene, vw.camera); const u = cv.toDataURL('image/png'); h.mesh.dispose(); vw.dispose(); try { vw.renderer.forceContextLoss(); } catch (e) {} return u;
    }, o); fs.mkdirSync(path.join(__dirname, 'caschi'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'caschi', o.n + '.png'), Buffer.from(d.split(',')[1], 'base64')); console.log(o.n);
  } await b.close();
})();
