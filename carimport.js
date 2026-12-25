/* =====================================================================
   carimport.js — IMPORTA I TUOI MODELLI 3D (.glb .gltf .fbx .obj) NELLA GIOSTRA DELLA HOME. Nessuna conversione: il file resta com'è, con le sue texture.
   Cartella: assets/models/<nome>.<estensione>. Il nome è la key della scuderia (ember.glb) oppure la sua sigla o il suo nome (mercedes.glb): vedi assets/models/README.md.
   All'avvio il gioco guarda la cartella; per ogni file trovato lo carica con i loader di three.js (libs/, caricati solo se serve), lo gira (muso in avanti, tetto in alto),
   lo porta alla stessa lunghezza delle altre auto, lo appoggia a terra e lo centra. Home3D lo usa al posto dell'auto a cubetti di quella scuderia.
   Accanto al modello si può mettere <nome>.cfg (JSON) per correggere l'orientamento: { "nose": "+z", "up": "+y", "scale": 1 }.
   Non legge .blend o .max: da Blender/Max esporta in glb, fbx o obj.
   Per chi ospita il gioco online (es. artifact) c'è assets/models/models.json: { "mercedes.glb": "percorso" }; un percorso che finisce in .gz.b64.txt è un glb compresso (gzip) e scritto in base64.
   ===================================================================== */
(function () {
'use strict';
const DIR = 'assets/models/', EXTS = ['glb', 'gltf', 'fbx', 'obj'];
const LIBS = { glb: ['libs/GLTFLoader.js'], gltf: ['libs/GLTFLoader.js'], fbx: ['libs/fflate.min.js', 'libs/FBXLoader.js'], obj: ['libs/MTLLoader.js', 'libs/OBJLoader.js'] };
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^f1voxel/, '');   // 'f1_voxel_mercedes' = 'mercedes'
// nomi di scuderia reali accettati oltre alla key (ember = Mercedes…); la sigla e il nome completo di teams.js valgono sempre
const ALIAS = { ember: 'mercedes', falcon: 'redbull', solaris: 'williams', aurora: 'aston', titan: 'alpine', obsidian: 'haas', zephyr: 'racingbulls', vortex: 'audi', orion: 'cadillac', cobalt: 'mclaren', mistral: 'ferrari' };
const MODELS = {};                                                           // key → { root (già orientato e in scala), mats }
const CI = window.CarImport = { info: {}, busy: false, done: [], has: key => !!MODELS[key] };
// attesa: Home3D, prima di costruire l'auto di una scuderia, aspetta qui; così non si vede mai un attimo l'auto a cubetti del gioco prima del tuo modello
const PEND = {}, WAITED = {}; let discovered; const discP = new Promise(r => { discovered = r; });
CI.wait = key => {
  if (!CI.begun) return Promise.resolve();                                   // importatore non avviato: nessuna attesa
  WAITED[key] = true;
  return Promise.race([discP.then(() => PEND[key]), new Promise(r => setTimeout(() => { WAITED[key] = false; r(); }, 30000))]);   // al massimo 30 s: poi l'auto di serie
};
const log = (...a) => { try { console.info('[CarImport]', ...a); } catch (e) { /* console assente */ } };
const isHtml = r => /text\/html/i.test(r.headers.get('content-type') || '');

/* ------------------------------ ricerca dei file ------------------------------ */
async function listDir() {                                                  // elenco della cartella, se il server lo mostra (python -m http.server, Live Server…)
  try {
    const r = await fetch(DIR, { cache: 'no-store' }); if (!r.ok || !isHtml(r)) return null;
    const t = await r.text(); if (!/Index of|Directory listing|<ul>|<pre>/i.test(t)) return null;
    const out = [], re = /<a\s[^>]*href="([^"?#]+)"/gi; let m; while ((m = re.exec(t))) { const n = decodeURIComponent(m[1]).split('/').pop(); if (n) out.push(n); }
    return out;
  } catch (e) { return null; }
}
async function exists(url) { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.ok && !isHtml(r); } catch (e) { return false; } }
async function manifest() {                                                 // facoltativo: models.json = { "mercedes.glb": "indirizzo del file" } per chi ospita i modelli altrove (es. l'artifact)
  try { const r = await fetch(DIR + 'models.json', { cache: 'no-store' }); if (!r.ok || isHtml(r)) return null; const j = await r.json(); return j && typeof j === 'object' ? j : null; } catch (e) { return null; }
}
async function findFiles(teams) {                                           // → [{ team, file, url, ext, base, cfg }]
  let names = await listDir(), man = null;
  if (!names || names.includes('models.json')) { man = await manifest(); if (man) names = Object.keys(man); }
  const found = [], at = n => man && man[n] ? man[n] : DIR + n;
  if (!names && !(await exists(DIR + 'README.md'))) return found;           // niente elenco e niente cartella (es. il gioco online senza modelli): non c'è nulla da cercare
  for (const t of teams) {
    const cands = [t.key, ALIAS[t.key]].concat(names ? [norm(t.short), norm(t.name)] : []).filter((v, i, a) => v && a.indexOf(v) === i);     // key, nome reale (mercedes), e con l'elenco anche sigla e nome intero
    let hit = null;
    for (const ext of EXTS) {
      if (names) { const f = names.find(n => { const k = n.lastIndexOf('.'); return k > 0 && n.slice(k + 1).toLowerCase() === ext && cands.includes(norm(n.slice(0, k))); }); if (f) { hit = { file: f, ext }; break; } }
      else { for (const c of cands) if (await exists(DIR + c + '.' + ext)) { hit = { file: c + '.' + ext, ext }; break; } if (hit) break; }
    }
    if (hit) { const base = hit.file.replace(/\.[^.]+$/, ''), cn = names ? names.find(n => n.toLowerCase() === base.toLowerCase() + '.cfg') : null; found.push({ team: t, file: hit.file, url: at(hit.file), remote: !!man, ext: hit.ext, base, cfg: names ? !!cn : null, cfgUrl: cn ? at(cn) : DIR + base + '.cfg' }); }
  }
  return found;
}

/* ------------------------------ caricamento (three.js r128) ------------------------------ */
const SCR = {};
const loadScript = src => SCR[src] || (SCR[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('script ' + src)); document.head.appendChild(s); }));
async function fetchBuffer(f) {                                              // il file così com'è; se è .gz.b64.txt lo si decomprime qui
  const r = await fetch(f.url, { cache: f.remote ? 'default' : 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!/\.gz\.b64\.txt$/.test(f.url)) return r.arrayBuffer();
  const bin = atob((await r.text()).replace(/\s+/g, '')), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  await loadScript('libs/fflate.min.js'); const out = fflate.gunzipSync(u8);
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
}
async function loadModel(f) {
  for (const s of LIBS[f.ext]) await loadScript(s);
  const url = f.url;
  if (f.ext === 'glb') {
    const buf = await fetchBuffer(f);
    if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'glTF') throw new Error('non è un file GLB valido');
    return new Promise((ok, no) => new THREE.GLTFLoader().parse(buf, '', g => ok({ root: g.scene, kind: 'gltf' }), e => no(new Error('glTF: ' + (e && e.message || e)))));
  }
  if (f.ext === 'gltf') return new Promise((ok, no) => new THREE.GLTFLoader().load(url, g => ok({ root: g.scene, kind: 'gltf' }), undefined, e => no(new Error('glTF: ' + (e && e.message || e)))));
  if (f.ext === 'fbx') return new Promise((ok, no) => new THREE.FBXLoader().load(url, o => ok({ root: o, kind: 'fbx' }), undefined, e => no(new Error('FBX: ' + (e && e.message || e)))));
  const txt = await (await fetch(url, { cache: 'no-store' })).text(), mt = /^\s*mtllib\s+(.+?)\s*$/m.exec(txt), L = new THREE.OBJLoader();
  if (mt) {                                                                 // materiali (.mtl) e texture accanto all'obj
    const mats = await new Promise(res => new THREE.MTLLoader().setPath(DIR).load(mt[1].trim(), m => { try { m.preload(); } catch (e) { /* senza texture */ } res(m); }, undefined, () => res(null)));
    if (mats) L.setMaterials(mats);
  }
  return { root: L.parse(txt), kind: 'obj' };
}

/* ------------------------------ orientamento: muso, tetto, larghezza ------------------------------ */
function gather(root) {                                                      // triangoli in coordinate mondo (solo posizioni)
  root.updateMatrixWorld(true); const meshes = [];
  root.traverse(o => {
    if (!(o.isMesh || o.isSkinnedMesh) || !o.geometry || !o.geometry.attributes.position) return;
    const pa = o.geometry.attributes.position, n = pa.count, P = new Float32Array(n * 3), e = o.matrixWorld.elements, ix = o.geometry.index;
    for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); P[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    meshes.push({ P, idx: ix ? ix.array : null, nt: ix ? Math.floor(ix.count / 3) : Math.floor(n / 3) });
  });
  return meshes;
}
const AX = { x: 0, y: 1, z: 2 };
function pickAxes(meshes, cfg) {
  const mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30];
  for (const m of meshes) for (let i = 0; i < m.P.length; i += 3) for (let k = 0; k < 3; k++) { const v = m.P[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
  const ext = mx.map((v, k) => v - mn[k]); if (!(ext[0] > 0 && ext[1] > 0 && ext[2] > 0)) throw new Error('modello vuoto o piatto');
  let Ls = ext.indexOf(Math.max.apply(null, ext)), Hs = ext.indexOf(Math.min.apply(null, ext)), ns = 0, us = 0;     // lunghezza = asse più lungo, altezza = più corto
  const pn = cfg.nose && /^[+-][xyz]$/.test(cfg.nose) ? cfg.nose : null, pu = cfg.up && /^[+-][xyz]$/.test(cfg.up) ? cfg.up : null;
  if (pn) { Ls = AX[pn[1]]; ns = pn[0] === '+' ? 1 : -1; } if (pu) { Hs = AX[pu[1]]; us = pu[0] === '+' ? 1 : -1; }
  if (Hs === Ls) Hs = [0, 1, 2].find(k => k !== Ls);
  const Ws = 3 - Ls - Hs, tri = (m, t) => { const a = (m.idx ? m.idx[t * 3] : t * 3) * 3, b = (m.idx ? m.idx[t * 3 + 1] : t * 3 + 1) * 3, c = (m.idx ? m.idx[t * 3 + 2] : t * 3 + 2) * 3, P = m.P; return [P, a, b, c]; };
  if (!us) {                                                                  // tetto = il lato da cui l'area (pesata) sta sotto la metà: il fondo, le gomme e i pance pesano più del tetto
    let sa = 0, sh = 0;
    for (const m of meshes) for (let t = 0; t < m.nt; t += 2) {
      const [P, a, b, c] = tri(m, t), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); sa += ar; sh += ar * ((P[a + Hs] + P[b + Hs] + P[c + Hs]) / 3 - mn[Hs]) / ext[Hs];
    }
    us = sa > 0 && sh / sa > 0.5 ? -1 : 1;
  }
  const hOf = v => us > 0 ? v[Hs] - mn[Hs] : mx[Hs] - v[Hs];
  if (!ns) {                                                                  // muso = l'estremo più basso (l'ala posteriore e il rollbar sono più alti) e, a parità, il più largo
    const e = [[], []], wd = [[-1e30, 1e30], [-1e30, 1e30]], zl = ext[Ls] * 0.1, v = [0, 0, 0], step = Math.max(1, Math.floor(meshes.reduce((s, m) => s + m.P.length / 3, 0) / 300000));
    for (const m of meshes) for (let i = 0; i < m.P.length; i += 3 * step) {
      v[0] = m.P[i]; v[1] = m.P[i + 1]; v[2] = m.P[i + 2]; const l = v[Ls] - mn[Ls], k = l < zl ? 0 : l > ext[Ls] - zl ? 1 : -1; if (k < 0) continue;
      e[k].push(hOf(v)); wd[k][0] = Math.max(wd[k][0], v[Ws]); wd[k][1] = Math.min(wd[k][1], v[Ws]);
    }
    const p90 = a => { a.sort((x, y) => x - y); return a.length ? a[Math.floor(a.length * 0.9)] : 0; }, h0 = p90(e[0]), h1 = p90(e[1]);
    if (Math.abs(h0 - h1) > 0.08 * ext[Hs]) ns = h0 < h1 ? -1 : 1; else ns = (wd[0][0] - wd[0][1]) > (wd[1][0] - wd[1][1]) ? -1 : 1;
  }
  return { Ls, Hs, ns, us };
}

/* ------------------------------ materiali: stessa resa (e stessa luce) dell'auto a cubetti ------------------------------ */
// La giostra non usa la correzione sRGB: ombreggia direttamente i colori "da schermo". Quindi le texture si leggono senza conversione
// e i fattori di colore di glTF (lineari) si portano in sRGB; per FBX e OBJ i colori sono già "da schermo".
function fixMaterials(root, kind, mats) {
  const seen = new Set();
  root.traverse(o => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || seen.has(m)) return; seen.add(m);
      ['map', 'emissiveMap'].forEach(k => { if (m[k]) m[k].encoding = THREE.LinearEncoding; });
      if (kind === 'gltf') { if (m.color && m.color.convertLinearToSRGB) m.color.convertLinearToSRGB(); if (m.emissive && m.emissive.convertLinearToSRGB) m.emissive.convertLinearToSRGB(); }
      if (m.isMeshStandardMaterial) m.envMapIntensity = 0.75;
      if (m.map) m.map.anisotropy = 8;
      mats.push(m);
    });
  });
}

/* ------------------------------ un file → un'auto pronta per la giostra ------------------------------ */
function prepare(root, kind, cfg) {
  const meshes = gather(root); if (!meshes.length) throw new Error('nessuna mesh nel file');
  const ax = pickAxes(meshes, cfg), V3 = THREE.Vector3, e = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];
  const nv = e[ax.Ls].clone().multiplyScalar(ax.ns), uv = e[ax.Hs].clone().multiplyScalar(ax.us), wv = new V3().crossVectors(nv, uv);   // x = muso, y = tetto, z = nv × uv: rotazione vera, mai a specchio
  const R = new THREE.Matrix4().set(nv.x, nv.y, nv.z, 0, uv.x, uv.y, uv.z, 0, wv.x, wv.y, wv.z, 0, 0, 0, 0, 1);
  const mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30], p = new V3(); let tris = 0;
  for (const m of meshes) { tris += m.nt; for (let i = 0; i < m.P.length; i += 3) { p.set(m.P[i], m.P[i + 1], m.P[i + 2]).applyMatrix4(R); for (let k = 0; k < 3; k++) { const v = k === 0 ? p.x : k === 1 ? p.y : p.z; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; } } }
  const s = (cfg.scale > 0 ? cfg.scale : 1) / (mx[0] - mn[0]);              // lunghezza 1: Home3D la porta alla lunghezza delle altre auto
  const T = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2)).multiply(R);
  const inner = new THREE.Group(); inner.matrixAutoUpdate = false; inner.matrix.copy(T); inner.matrixWorldNeedsUpdate = true; inner.add(root);
  const mats = []; fixMaterials(root, kind, mats);
  return { inner, mats, info: { tris, nose: (ax.ns > 0 ? '+' : '-') + 'xyz'[ax.Ls], up: (ax.us > 0 ? '+' : '-') + 'xyz'[ax.Hs], size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]].map(v => +v.toFixed(3)) } };
}

// una copia per ogni posto della giostra: geometrie e texture si condividono, i materiali si copiano (la dissolvenza cambia l'opacità di ognuno)
CI.instance = function (key, length) {
  const M = MODELS[key]; if (!M) return null;
  const g = new THREE.Group(), c = M.inner.clone(true); c.matrixAutoUpdate = false; c.matrix.copy(M.inner.matrix);
  const q = new THREE.Group(); q.scale.setScalar(length); q.add(c); g.add(q);
  const list = [], map = new Map();
  c.traverse(o => {
    o.frustumCulled = false;
    if (!o.isMesh && !o.isSkinnedMesh) return;
    const cl = m => { if (!map.has(m)) { const k = m.clone(); k.transparent = true; if (m.name === 'voxel_paint' && window.Vox && Vox.cubeEdges) Vox.cubeEdges(k, 0.5, [0.5, 0, 0], 0.3); map.set(m, k); list.push({ m: k, o: m.transparent ? m.opacity : 1, dw: !m.transparent && m.depthWrite !== false }); } return map.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(cl) : cl(o.material);
  });
  g.userData.mats = list;
  // Mentre l'auto sfuma (entra o esce dalla giostra) i materiali sono semitrasparenti e senza scrittura di profondità: i cubetti dietro si vedrebbero
  // attraverso quelli davanti, in disordine. Per questo ogni mesh opaca ha una copia che scrive solo la profondità (niente colore) e che compare solo
  // durante la dissolvenza (home3d.js: setFade): così si vede solo la superficie più vicina, sfumata, e l'auto resta intera.
  const pre = [], dms = {}, add = [];
  c.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) add.push(o); });
  add.forEach(o => {
    const orig = list.find(e => e.m === o.material); if (!orig || orig.o < 1 || !orig.dw) return;                      // vetri e parti già trasparenti: no
    const side = o.material.side, dm = dms[side] || (dms[side] = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const d = new THREE.Mesh(o.geometry, dm); d.position.copy(o.position); d.quaternion.copy(o.quaternion); d.scale.copy(o.scale);
    d.frustumCulled = false; d.visible = false; d.renderOrder = -1; o.parent.add(d); pre.push(d);
  });
  g.userData.pre = pre; g.userData.preMats = Object.keys(dms).map(k => dms[k]);
  return g;
};

/* ------------------------------ avvio ------------------------------ */
async function importOne(f, opts) {
  let cfg = {};
  if (f.cfg !== false) { try { const r = await fetch(f.cfgUrl, { cache: 'no-store' }); if (r.ok && !isHtml(r)) cfg = JSON.parse(await r.text()); } catch (e) { cfg = {}; } }    // .cfg facoltativo
  const t0 = performance.now(), { root, kind } = await loadModel(f), res = prepare(root, kind, cfg);
  MODELS[f.team.key] = { inner: res.inner, mats: res.mats };
  return Object.assign({ file: f.file, ms: Math.round(performance.now() - t0) }, res.info);
}
// piccolo indicatore in basso a sinistra: avanzamento dell'import, o il motivo se un file non va (resta qualche secondo)
function badge(text, ms) {
  let b = document.getElementById('carimport-badge');
  if (!b) { b = document.createElement('div'); b.id = 'carimport-badge'; b.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99999;font:11px/1.35 monospace;color:#fff;background:rgba(0,0,0,.6);padding:3px 8px;border-radius:6px;pointer-events:none;max-width:92vw'; document.body.appendChild(b); }
  b.textContent = text; clearTimeout(b._t); if (ms) b._t = setTimeout(() => b.remove(), ms);
}
CI.start = async function (teams, opts) {
  opts = opts || {}; if (CI.busy || !window.THREE) return; CI.busy = true; CI.begun = true;
  const files = [];
  try {
    files.push(...await findFiles(teams)); const n = teams.length, i0 = opts.first ? opts.first() : 0, bad = [];
    CI.total = files.length; CI.count = 0;                                    // per la schermata di caricamento (boot.js)
    files.forEach(f => { PEND[f.team.key] = new Promise(r => { f.done = r; }); }); discovered();
    const rank = f => { const d = (teams.indexOf(f.team) - i0 + n) % n; return d <= n / 2 ? 2 * d - 1 : 2 * (n - d); };
    files.sort((a, b) => rank(a) - rank(b));                                 // nell'ordine in cui la giostra li costruisce: selezionata, +1, -1, +2, -2…
    for (const f of files) {
      try {
        const info = await importOne(f, opts); CI.info[f.team.key] = info; CI.done.push(f.team.key); log(f.team.key, JSON.stringify(info));
        CI.count++; f.done();                                                // chi aspettava (Home3D) costruisce subito il tuo modello
        if (!WAITED[f.team.key] && window.Home3D && Home3D.refresh) Home3D.refresh(f.team);     // già costruita senza attendere: si rifà
        if (bad.length) badge('3D cars ' + CI.done.length + '/' + files.length + ' · ' + bad[0]);        // i progressi li mostra la schermata di caricamento (boot.js): qui solo gli errori
      } catch (e) {
        const msg = String(e && e.message || e); CI.info[f.team.key] = { file: f.file, error: msg }; bad.push(f.file + ': ' + msg); CI.count++;
        try { console.warn('[CarImport] ' + f.file + ': ' + msg); } catch (e2) { /* console assente */ }
      }
      f.done();
      await new Promise(r => setTimeout(r, 120));                            // respiro fra un modello e l'altro: il menu resta fluido
    }
    if (bad.length) badge('3D cars ' + CI.done.length + '/' + files.length + ' · ' + bad.join(' · '), 30000);
    if (opts.toast && bad.length) opts.toast('Could not import ' + bad[0]);
  } finally { discovered(); files.forEach(f => f.done && f.done()); CI.busy = false; CI.ready = true; }
};
})();
