/* Foto di gara vere, una per circuito: il motore del gioco in posa, inquadratura vicina, senza comandi a schermo. 432x324, le auto nel terzo alto (sotto ci sono testo e fascia).
   uso: server su 8165, node tools/art/gare.js cartella [id,id] ; poi monta.py le salva in assets/tiles/gp_<id>.webp */
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const [,, OUT, ONLY] = process.argv, W = 432, H = 324;
// circuito: [metro dal via, metri a destra della mezzeria per il centro dell'inquadratura, formazione]
const V = { 1: [2150, 7, 0], 2: [20, 9, 1], 3: [5230, 5, 2], 4: [30, -4, 1], 5: [1240, 3, 0], 6: [271, 5, 2], 7: [2230, 0, 0], 8: [2491, -7, 1], 9: [700, -5, 2], 10: [2960, 7, 0], 11: [240, -7, 1], 12: [930, -2, 2], 13: [360, -5, 0], 14: [3060, 7, 1], 15: [60, -4, 2], 16: [3180, 8, 0], 17: [2480, -5, 1], 18: [2967, 5, 2], 19: [360, 8, 0], 20: [3700, 5, 1], 21: [431, 2, 2], 22: [3112, 0, 0], 23: [20, -8, 1], 24: [1323, 2, 2] };
const FORM = [[[5, -.55], [4, .5], [-7, 0], [-14, -.6], [-20, .55], [17, .1], [-31, 0], [28, -.3]], [[8, .1], [-1, -.6], [-2, .5], [-12, .1], [-22, -.5], [-24, .5], [20, -.4], [31, .2]], [[10, .5], [3, -.5], [-6, .55], [-9, -.45], [-19, .2], [-30, -.4], [22, 0], [-38, .3]]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 300)));
  await p.addInitScript(() => { window.__apexNoTitle = true; }); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await p.goto('http://localhost:8165/index.html'); await p.waitForFunction(() => window.__apex && __apex.start); await p.waitForTimeout(1500);
  for (const id of Object.keys(V).map(Number).filter(i => !ONLY || ONLY.split(',').includes(String(i)))) {
    await p.evaluate(id => { const A = __apex; A.DBG.hold = true; A.start(3, true, id, 0, true, false, 'race'); }, id); await p.waitForFunction(id => Env.active() && Env.cur.id === id, id, { timeout: 90000 });
    await p.evaluate(([[m, l, , dy = .15], F, id]) => {
      const A = __apex, T = A.TR, G = A.G, cs = G.cars, U = 6.207, at = s => ((Math.round(s * U / T.ds) % T.N) + T.N) % T.N, pt = (s, d) => { const i = at(s); return { i, x: T.C[i].x - Math.sin(T.ANG[i]) * d * U, y: T.C[i].y + Math.cos(T.ANG[i]) * d * U, a: T.ANG[i], hw: T.hw[i] / U }; };
      A.sim(5); G.freezeCam = true; const h = pt(m, 0).hw * .62, sh = cs.slice().sort((a, b) => ((a.idx * 0 + cs.indexOf(a) * 7 + id * 5) % 22) - ((cs.indexOf(b) * 7 + id * 5) % 22));
      const put = (c, s, d, da) => { const q = pt(s, d); c.idx = q.i; c.x = q.x; c.y = q.y; c.a = q.a + (da || 0); c.vx = Math.cos(c.a) * 260; c.vy = Math.sin(c.a) * 260; };
      sh.forEach((c, k) => k < F.length ? put(c, m + F[k][0], F[k][1] * h, (k % 3 - 1) * .035) : put(c, m + 900 + k * 15, 0));
      G.state = 'racing'; const q = v => Math.round(v * 1.5) / 1.5;
      const f = pt(m, l); A.cam.x = q(f.x); A.cam.y = q(f.y + 324 / 1.5 * dy); A.cam.zoom = 1.5; A.cam.rot = 0; G.shake = 0; G.rumble = 0;
      document.getElementById('game').style.opacity = 0; [...document.body.children].forEach(e => { if (e.id !== 'envCv' && /DIV|SECTION|BUTTON/.test(e.tagName)) e.style.visibility = 'hidden'; });
    }, [V[id], FORM[V[id][2]], id]);
    await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/gara_${id}.png` }); console.log(id);
  } await b.close();
})();
