/* =====================================================================
   custom.js — scheda CUSTOM del menu: personalizza PILOTA, TUTA, CASCO e AUTO (tutto a cubetti, vedi vox.js / chargen.js / cargen.js).

   Dati: ST = look attivo (salvato nella carriera e in localStorage 'apex.cu.cur'), D = bozza su cui si lavora (Salva → ST = D, Annulla → D = ST).
     look = { v, on, pilot{gender,skin,skinAdj,head,face{w,h},eye,hair{style,color},beard{style,color}},
              suit{tpl,cols[4],zc{part:hex},finish,paint{m,f}}, helmet{tpl,cols[3],zc,finish,visor{type,tint,refl},paint},
              car{ teamKey: {tpl,tc[3],tscope,segs{segId:{c,f}},paint,out{vox,n,spr}} } }
   'paint' = PNG dell'atlante (pittura a mano, alfa 0 = non dipinto). 'out' = dati pronti per giostra e gara: vox = PNG con un pixel RGBA per cubetto di superficie (ordine di CarGen.build()), n = numero cubetti, spr = sprite 221x84 della gara. Look v:2 (migrate() scarta i design v:1).
   Libreria di slot: localStorage 'apex.cu.lib' = { pilot:[], suit:[], helmet:[], car:[], full:[] }  (ognuno {id,name,t,data}).
   Il pilota si vede solo nella Home (con il casco ai piedi); l'auto personalizzata va in giostra e in gara (sprite della scuderia, entrambe le monoposto).
   ===================================================================== */
(function () {
'use strict';
const V = window.Vox, CG = window.CharGen, CA = window.CarGen, $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, clone = o => JSON.parse(JSON.stringify(o));
const KEY = 'apex.cu.cur', LIBK = 'apex.cu.lib';
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
let O = { teams: [], teamIdx: () => 0, toast: () => {}, confirm: null, reload: () => {} };

/* ------------------------------ dati ------------------------------ */
const defSuit = () => ({ tpl: 'classic', cols: ['#d6241f', '#ffffff', '#1b1d22', '#2b2f36'], zc: {}, finish: 'satin', paint: { m: '', f: '' } });
const defHelmet = () => ({ tpl: 'center', cols: ['#d6241f', '#ffffff', '#1b1d22'], zc: {}, finish: 'gloss', visor: { type: 'smoke', tint: '#1c232b', refl: 1 }, paint: '' });
const defLook = () => ({ v: 7, on: false, pilot: CG.defPilot(), suit: defSuit(), helmet: defHelmet(), car: {} });
function norm(d) {
  const b = defLook(); if (!d || typeof d !== 'object') return b;
  const m = (a, c) => { for (const k in c) { if (c[k] && typeof c[k] === 'object' && !Array.isArray(c[k])) a[k] = m(a[k] && typeof a[k] === 'object' ? a[k] : {}, c[k]); else if (a[k] === undefined) a[k] = c[k]; } return a; };
  m(d, b); const p = d.pilot, hs = CG.HAIR_STYLES.find(x => x.id === p.hair.style);                           // teste e capelli ammessi (un salvataggio vecchio o strano torna al default)
  if (!CG.HEADS.some(x => x.id === p.head)) p.head = CG.defHead(p.gender); if (!hs || hs.only !== p.gender) p.hair.style = CG.defHair(p.gender);
  return d;
}
// v1 → v2: l'auto e il casco sono stati rifatti (nuovo modello): le vecchie livree dell'auto e la pittura del casco non combaciano più e vengono scartate
// v4 → v5: il pilota ha un corpo nuovo (figure 3D, cubetti da 0,8 cm; dalla v6 da 0,4 cm), la testa viene dal pacco teste e i capelli sono i modelli 3D: la pittura a mano della tuta si scarta, testa e capelli ripartono dal default del genere. v2 → v3: l'auto di CUSTOM ora usa i cubetti da 1,5 cm del modello 3D (assets/carhi): le livree dell'auto di prima (pittura, immagini) non combaciano più e vengono scartate
const migrate = d => { if (d && typeof d === 'object' && d.v === 1) { d.car = {}; if (d.helmet) { d.helmet.paint = ''; d.helmet.zc = {}; } d.v = 2; } if (d && typeof d === 'object' && d.v === 2) { d.car = {}; d.v = 3; }
  if (d && typeof d === 'object' && d.v === 3) d.v = 4;
  if (d && typeof d === 'object' && d.v === 4) { if (d.suit) d.suit.paint = { m: '', f: '' }; if (d.pilot) { const f = d.pilot.face || {}; d.pilot.face = { w: +f.w || 0, h: +f.h || 0 }; delete d.pilot.head; if (d.pilot.hair) { delete d.pilot.hair.tex; d.pilot.hair.style = ''; } } d.v = 5; }
  if (d && typeof d === 'object' && d.v === 5) { if (d.suit) d.suit.paint = { m: '', f: '' }; d.v = 6; }           // v5 → v6: il pilota passa a cubetti da 0,4 cm: la pittura a mano della tuta non combacia più (testa, capelli e colori restano)
  if (d && typeof d === 'object' && d.v === 6) { if (d.helmet) d.helmet.paint = ''; d.v = 7; }                     // v6 → v7: il casco è quello di Antonelli, a cubetti fitti: la pittura a mano del casco vecchio non combacia più (colori, zone, finitura e visiera restano)
  return d; };
const loadLook = () => { try { return norm(migrate(JSON.parse(ls.get(KEY)))); } catch (e) { return defLook(); } };
let ST = loadLook(), D = clone(ST), changed = false;
const libLoad = () => { try { const l = JSON.parse(ls.get(LIBK)) || {}; ['pilot', 'suit', 'helmet', 'car', 'full'].forEach(k => { if (!Array.isArray(l[k])) l[k] = []; }); return l; } catch (e) { return { pilot: [], suit: [], helmet: [], car: [], full: [] }; } };
const libSave = l => ls.set(LIBK, JSON.stringify(l));
const getP = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const setP = (o, p, v) => { const a = p.split('.'); let c = o; for (let i = 0; i < a.length - 1; i++) { if (c[a[i]] == null) c[a[i]] = {}; c = c[a[i]]; } c[a[a.length - 1]] = v; };

/* ------------------------------ pittura: array ⇄ PNG ------------------------------ */
function arrToURL(arr, W, H) {
  if (!arr) return ''; let any = false; for (let i = 3; i < arr.length; i += 4) if (arr[i]) { any = true; break; } if (!any) return '';
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); im.data.set(arr); g.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
function urlToArr(url) {
  return new Promise(res => {
    if (!url) { res(null); return; }
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); res({ a: new Uint8ClampedArray(g.getImageData(0, 0, c.width, c.height).data), W: c.width, H: c.height }); }; im.onerror = () => res(null); im.src = url;
  });
}
async function loadPaints(look) {
  const ps = { suit: { m: null, f: null }, helmet: null, car: {} };
  ps.suit.m = await urlToArr(look.suit.paint.m); ps.suit.f = await urlToArr(look.suit.paint.f); ps.helmet = await urlToArr(look.helmet.paint);
  for (const k in look.car) ps.car[k] = await urlToArr(look.car[k].paint);
  return ps;
}
// il casco ha cambiato finezza dei cubetti (v014, v015, v016): stessa rete, misure diverse. La pittura salvata si ricampiona faccia per faccia, così i disegni restano
function growHelmPaint(st, at) {
  const G = st && { '734x592': [215, 152, 162], '912x738': [268, 188, 202] }[st.W + 'x' + st.H]; if (!G || (st.W === at.W && st.H === at.H)) return st;
  const [D, W, H] = G, R = { 0: [0, D, D, H], 2: [D, D, W, H], 1: [D + W, D, D, H], 3: [D + W + D, D, W, H], 4: [D, 0, W, D], 5: [D, D + H, W, D] }, out = new Uint8ClampedArray(at.W * at.H * 4);
  for (const f in R) { const [ox, oy, ow, oh] = R[f], q = at.faceRect[f]; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const a = ((oy + Math.floor((y + 0.5) * oh / q.h)) * st.W + ox + Math.floor((x + 0.5) * ow / q.w)) * 4, b = ((q.y + y) * at.W + q.x + x) * 4; out[b] = st.a[a]; out[b + 1] = st.a[a + 1]; out[b + 2] = st.a[a + 2]; out[b + 3] = st.a[a + 3]; } }
  return { a: out, W: at.W, H: at.H };
}
const takePaint = (st, at) => (st && st.W === at.W && st.H === at.H) ? st.a : at.paint;     // pittura salvata, se le misure coincidono con l'atlante

/* ------------------------------ modelli ------------------------------ */
const TMP = [0, 0, 0];
function suitAtlas(s) { const cfg = CG.suitAtlasCfg(s); cfg.axis = { 2: 'u', 3: 'u', 4: 'u', 5: 'u' }; return new V.Atlas(s, cfg); }
function suitBase(at, s, suit) {
  for (let i = 0; i < s.n; i++) {
    const p = s.P[i]; if (!CG.isSuit(p)) continue;
    CG.suitBase(suit.tpl, suit.cols, p, s.X[i], s.Y[i], s.Z[i], TMP); if (suit.zc && suit.zc[p]) { const c = V.hex2rgb(suit.zc[p]); TMP[0] = c[0]; TMP[1] = c[1]; TMP[2] = c[2]; }
    at.setBaseVox(i, TMP[0], TMP[1], TMP[2]);
  }
}
function mkPilot(look, ps, env) {
  const r = CG.buildPilot(look.pilot), s = r.s, at = suitAtlas(s), gk = look.pilot.gender === 'f' ? 'f' : 'm';
  at.paint = takePaint(ps.suit[gk], at); ps.suit[gk] = { a: at.paint, W: at.W, H: at.H };
  suitBase(at, s, look.suit);
  const mesh = new V.Mesh(s, { size: 1, env, ao: 1.5, colorFn: (i, o) => { const p = s.P[i]; if (CG.isSuit(p)) at.rgb(i, o); else CG.partRGB(p, look.pilot, o, s.X[i], s.Y[i], s.Z[i], r.info); }, finishFn: i => CG.isSuit(s.P[i]) ? look.suit.finish : 'skin' });
  return { r, s, at, mesh, look };
}
let HM = null;
function helmAtlas(s) { const cfg = CG.helmetAtlasCfg(s); cfg.axis = { 2: 'u', 3: 'u', 4: 'u', 5: 'u' }; return new V.Atlas(s, cfg); }
function helmBase(at, s, h) {
  for (let i = 0; i < s.n; i++) {
    const p = s.P[i]; if (at.pix[i] < 0) continue;
    CG.helmetBase(h.tpl, h.cols, p, s.X[i], s.Y[i], s.Z[i], TMP); if (h.zc && h.zc[p]) { const c = V.hex2rgb(h.zc[p]); TMP[0] = c[0]; TMP[1] = c[1]; TMP[2] = c[2]; }
    at.setBaseVox(i, TMP[0], TMP[1], TMP[2]);
  }
}
function mkVisor(mesh, vz, env) {
  // la visiera è la superficie liscia della visiera vera del casco (griglia di punti angolo × altezza salvata in helmetdata.js), appena fuori dai cubetti: non è fatta di cubetti
  const vg = CG.visorGrid(), NA = vg.na, NR = vg.nr, pos = [], uvs = [], cols = [], idx = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const k = (i * (NR + 1) + j) * 3, u = i / NA * 2 - 1, w = mesh.toWorld(vg.p[k] / 10, vg.p[k + 1] / 10, vg.p[k + 2] / 10); pos.push(w.x, w.y, w.z); uvs.push((u + 1) / 2, j / NR);
    const hh = (((u * 150 + (1 - 2 * j / NR) * 110 + 210) % 360) + 360) % 360, c = V.hsv2rgb(hh, 0.45, 0.95); cols.push(c[0] / 255, c[1] / 255, c[2] / 255);
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const T = vz.type, tint = new THREE.Color(vz.tint || '#1c232b'), refl = clamp(vz.refl == null ? 1 : vz.refl, 0, 2.5);
  const o = { side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 0.06, metalness: 0, envMap: env || null, envMapIntensity: refl, clearcoat: 1, clearcoatRoughness: 0.05, color: 0xffffff, opacity: 0.8 };
  const M = { silver: ['#d3d7dd', 1, 0.97], gold: ['#d9b24c', 1, 0.97], blue: ['#4375e4', 1, 0.96], red: ['#dc3a42', 1, 0.96] };
  if (T === 'clear') { o.color = tint.clone().lerp(new THREE.Color(0xffffff), 0.8).getHex(); o.opacity = 0.2; }
  else if (T === 'smoke') { o.color = tint.getHex(); o.opacity = 0.84; }
  else if (M[T]) { o.color = new THREE.Color(M[T][0]).getHex(); o.metalness = 1; o.roughness = 0.04; o.opacity = M[T][2]; }
  else if (T === 'iri') { o.vertexColors = true; o.metalness = 1; o.roughness = 0.05; o.opacity = 0.95; }
  else if (T === 'grad') { o.color = tint.getHex(); o.opacity = 0.9; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#bbb'); gr.addColorStop(1, '#222'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); const tx = new THREE.CanvasTexture(c); o.alphaMap = tx; }
  const mat = new THREE.MeshPhysicalMaterial(o), m = new THREE.Mesh(geo, mat); m.renderOrder = 5; m.frustumCulled = false; return m;
}
function mkHelmet(look, ps, env) {
  HM = HM || CG.buildHelmet(); const s = HM.s, at = helmAtlas(s);
  at.paint = takePaint(growHelmPaint(ps.helmet, at), at); ps.helmet = { a: at.paint, W: at.W, H: at.H };
  helmBase(at, s, look.helmet);
  const mesh = new V.Mesh(s, { size: 1, env, soft: 0.42, edges: 0.34, envK: 0.4, colorFn: (i, o) => { if (at.pix[i] < 0) { o[0] = 16; o[1] = 16; o[2] = 20; } else at.rgb(i, o); }, finishFn: i => at.pix[i] < 0 ? 'matte' : look.helmet.finish });
  const visor = mkVisor(mesh, look.helmet.visor, env); mesh.group.add(visor); mesh.visor = visor;
  return { s, at, mesh, look };
}

/* ------------------------------ auto ------------------------------ */
const CARM = {};                                                      // modelli + indice cubetti per pannello, uno per scuderia (cubetti del suo GLB); per le scuderie senza GLB: la forma di serie
// L'auto di CUSTOM è fatta con gli stessi cubetti (1,5 cm) dei modelli 3D della giostra: i dati stanno in assets/carhi/<scuderia>.js e si caricano solo quando servono.
// HI_VER cambia se quei dati cambiano: le livree salvate con una versione diversa non combaciano più col modello e si scartano.
const HI_VER = 1, HI_KEYS = ['ember', 'falcon', 'solaris', 'aurora', 'titan', 'obsidian', 'zephyr', 'vortex', 'orion', 'cobalt', 'mistral'], HI_LOAD = {}, HI_KEEP = 2;
const hiOf = key => HI_KEYS.includes(key);
function loadHi(key) {
  if (CA.hiReady(key)) return Promise.resolve(true);
  return HI_LOAD[key] || (HI_LOAD[key] = new Promise(res => {
    const sc = document.createElement('script'); sc.src = 'assets/carhi/' + key + '.js'; sc.onload = () => res(CA.hiReady(key)); sc.onerror = () => { delete HI_LOAD[key]; res(false); }; document.head.appendChild(sc);
  }));
}
let BLANK = null;
const blank = () => BLANK || (BLANK = CA.blankDesign());                // livrea grigia di partenza, solo da leggere
const freshDesign = () => Object.assign(CA.blankDesign(), { hv: HI_VER });
const brushK = () => (M.car && M.car.cm.m.hi && SEC === 'car') ? 0.025 / M.car.cm.m.vs : (SEC === 'suit' || SEC === 'pilot') ? CG.PK : SEC === 'helmet' ? CG.HK : 1;      // i cubetti dell'auto sono più piccoli: pennello e adesivi crescono in proporzione
async function carModel(key) {
  const hi = hiOf(key), k = hi ? key : (key && window.CARVAR && window.CARVAR[key] ? key : '');
  if (CARM[k]) return CARM[k];
  let m = null;
  if (hi) {
    if (!CA.hiReady(key)) { O.toast('Loading the car…'); if (!(await loadHi(key))) return null; }
    const old = Object.keys(CARM).filter(x => CARM[x].m.hi); while (old.length >= HI_KEEP) { const x = old.shift(); if (M.car && M.car.key === x) continue; delete CARM[x]; CA.dropHi(x); }   // in memoria al massimo due auto: ognuna pesa decine di MB
    m = CA.buildHi(key);
  } else m = CA.build(k);
  if (!m) return null;
  const s = m.s, segVox = {}; for (let i = 0; i < s.n; i++) (segVox[s.P[i]] = segVox[s.P[i]] || []).push(i);
  return CARM[k] = { m, segVox, hzc: m.hzc };
}
function carAtlas(s) { const cfg = CA.atlasCfg(s); cfg.axis = { 4: 'v', 5: 'v', 2: 'u', 3: 'u' }; return new V.Atlas(s, cfg); }
const helmetRGB = look => V.hex2rgb((look && look.helmet && ((look.helmet.zc && look.helmet.zc[40]) || look.helmet.cols[0])) || '#d6241f');
function carBase(at, cm, d, hc) {
  if (d.liv && LIVM[d.liv] && cm.m.hi) { livBase(at, cm, d, hc, LIVM[d.liv]); return; }
  const col = CA.colors(cm.m, d, hc);
  for (let i = 0; i < cm.m.s.n; i++) at.setBaseVox(i, col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
}
// livree di serie (assets/carhi/<scuderia>_liv.js): tre mappe a risoluzione di cubetto (fianco destro, fianco sinistro, dall'alto) dipinte da tools/livery/. Ogni cubetto legge la mappa verso cui è rivolto
const LIVM = {}, LIV_LOAD = {};
function loadLiv(key) {
  if (LIVM[key]) return Promise.resolve(LIVM[key]);
  return LIV_LOAD[key] || (LIV_LOAD[key] = new Promise(res => {
    const done = () => {
      const L = window.CARLIV && window.CARLIV[key]; if (!L) { delete LIV_LOAD[key]; res(null); return; }
      const b = atob(L.d), m = new Uint8Array(L.W * (2 * L.HS + L.HT)); let p = 0; for (let i = 0; i < b.length; i += 2) { const n = b.charCodeAt(i + 1); m.fill(b.charCodeAt(i), p, p + n); p += n; }
      LIVM[key] = { W: L.W, HS: L.HS, HT: L.HT, pal: L.pal, m }; delete window.CARLIV[key]; res(LIVM[key]);
    };
    const sc = document.createElement('script'); sc.src = 'assets/carhi/' + key + '_liv.js'; sc.onload = done; sc.onerror = done; document.head.appendChild(sc);
  }));
}
function livBase(at, cm, d, hc, L) {
  const s = cm.m.s, N = CG.softNormals(s), own = {}, W = L.W; Object.keys(d.segs || {}).forEach(k => { if (d.segs[k].c) own[k] = V.hex2rgb(d.segs[k].c); });
  for (let i = 0; i < s.n; i++) {
    const g = s.P[i], x = s.X[i], z = clamp(s.Y[i] - 1, 0, W - 1), y = Math.min(s.Z[i], L.HS - 1), nx = N[i * 3], up = N[i * 3 + 2], kd = CA.segKind(g); let c = own[g];
    if (kd === 'helmet') c = hc;
    else if (!c) {
      if (kd === 'tyre') c = [28, 29, 32]; else if (kd === 'rim') c = [58, 61, 68]; else if (up < -0.62) c = [21, 23, 27];
      else {
        const left = Math.abs(nx) > 0.12 ? nx < 0 : x < 66, row = L.HS - 1 - y;
        const p = up > (g === 62 || g === 63 || (g >= 66 && g <= 68) ? 0.82 : 0.5) || ((g === 60 || g === 72) && up > -0.2) ? (2 * L.HS + clamp(L.HT - 134 + x, 0, L.HT - 1)) * W + z : left ? (L.HS + row) * W + W - 1 - z : row * W + z, q = L.m[p] * 3; c = [L.pal[q], L.pal[q + 1], L.pal[q + 2]];
      }
    }
    at.setBaseVox(i, c[0], c[1], c[2]);
  }
}
const carFin = (d, seg) => CA.finOf(d, seg);
function mkCar(cm, key, ps, env) {
  const s = cm.m.s, at = carAtlas(s); at.paint = takePaint(ps, at); const st = { a: at.paint, W: at.W, H: at.H }, gd = () => D.car[key] || blank();
  carBase(at, cm, gd(), helmetRGB(D)); CG.softNormals(s);
  const mesh = new V.Mesh(s, { size: 1, env, soft: 0.42, edges: 0.34, envK: 0.6, colorFn: (i, o) => { at.rgb(i, o); }, finishFn: i => carFin(gd(), s.P[i]) });
  return { cm, s, at, mesh, st, key };
}
// immagini per giostra e gara a partire da base + pittura (+ finitura): colori di ogni cubetto di superficie (la giostra ricostruisce l'auto da qui) e sprite della gara
function carOut(cm, d, ps, look) {
  const s = cm.m.s, at = carAtlas(s); at.paint = takePaint(ps, at); carBase(at, cm, d, helmetRGB(look));
  const colorOf = (i, o) => { at.rgb(i, o); const q = V.finishRGB(carFin(d, s.P[i]), o, s.X[i], s.Y[i], s.Z[i]); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; };
  const spr = CA.renderSprite(cm.m, colorOf);
  if (cm.m.hi) return { n: s.n, hv: HI_VER, spr: spr.toDataURL('image/png') };       // l'auto di CUSTOM ha solo lo sprite della gara (la giostra mostra il GLB)
  const vx = CA.renderVox(cm.m, colorOf);
  const cv = (data, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); im.data.set(data); g.putImageData(im, 0, 0); return c.toDataURL('image/png'); };
  return { vox: cv(vx.data, vx.w, vx.h), n: s.n, spr: spr.toDataURL('image/png') };
}

/* ------------------------------ applicazione nel gioco (giostra + gara) ------------------------------ */
const imgOf = url => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
const dataOf = async (url, w, h) => { const im = await imgOf(url); if (!im) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint8ClampedArray(g.getImageData(0, 0, w, h).data); };
async function applyTeams() {
  for (const t of O.teams) {
    const d = ST.car[t.key];
    if (hiOf(t.key)) {                                                // auto di CUSTOM: la gara usa lo sprite dall'alto; la giostra mostra il modello GLB
      const was = !!t.cImg; t.cVox = null; t.cImg = d && d.out && d.out.hv === HI_VER && d.out.spr ? await imgOf(d.out.spr) : null;
      if (t.cImg || was) O.reload(t); const sig = d ? hashOf(JSON.stringify([d, ST.helmet.cols, ST.helmet.zc])) : ''; if ((t._cSig || '') !== sig) { t._cSig = sig; if (window.Home3D) Home3D.refresh(t); } continue;
    }
    const bm = CA.build(t.key);
    if (d && d.out && d.out.vox && bm && d.out.n === bm.s.n) { const vi = await imgOf(d.out.vox); t.cVox = vi ? { n: d.out.n, data: await dataOf(d.out.vox, vi.width, vi.height) } : null; t.cImg = await imgOf(d.out.spr); if (!t.cVox) t.cImg = null; }
    else { t.cVox = t.cImg = null; }
    if (t.cVox || t._cWas) { t._cWas = !!t.cVox; O.reload(t); if (window.Home3D) Home3D.refresh(t); }
  }
}
// sprite della gara per la scuderia (game.js lo chiama quando carica le immagini dell'auto)
function spriteFor(t) { const d = ST.car[t.key]; return d && d.out && t.cImg && t.cImg.complete && t.cImg.naturalWidth ? t.cImg : null; }

/* ------------------------------ casco e auto personalizzati nella Home ------------------------------ */
// il casco ai piedi del pilota è quello salvato in CUSTOM: un'immagine disegnata una volta col motore a cubetti e tenuta da parte finché il casco non cambia
const HPK = 'apex.cu.hpic', hashOf = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
async function homeHelmet() {
  const el = $('homeHelm'); if (!el || !window.THREE) return; const key = 'h4' + hashOf(JSON.stringify(ST.helmet));
  try { const c = JSON.parse(ls.get(HPK) || 'null'); if (c && c.k === key) { el.src = c.u; el.classList.remove('hidden'); return; } } catch (e) { /* si ridisegna */ }
  const ps = await loadPaints(Object.assign({}, ST, { car: {} })), cv = document.createElement('canvas'), vw = new V.Viewer(cv, {}); if (!vw.ok) return;
  const h = mkHelmet(ST, ps, vw.env), S = 420; vw.auto = false; vw.setLight(0.58, 0.46, 0.36, 0xffffff); vw.floor.visible = false; vw.content.add(h.mesh.group);
  vw.renderer.setPixelRatio(1); vw.renderer.setSize(S, S, false); vw.camera.aspect = 1; vw.camera.updateProjectionMatrix();
  const yaw = 0.62, pitch = 0.12, d = vw.fitDist(23.5 * CG.HK), cp = Math.cos(pitch); vw.camera.position.set(d * Math.sin(yaw) * cp, d * Math.sin(pitch), d * Math.cos(yaw) * cp); vw.camera.lookAt(0, 0, 0);
  vw.renderer.render(vw.scene, vw.camera); const u = cv.toDataURL('image/png'); h.mesh.dispose(); vw.dispose(); try { vw.renderer.forceContextLoss(); } catch (e) { /* ok */ }
  el.src = u; el.classList.remove('hidden'); ls.set(HPK, JSON.stringify({ k: key, u }));
}
// l'auto salvata in CUSTOM per la giostra: stesso gruppo (materiali, copie di profondità) delle auto importate, lunga len, muso verso +x, appoggiata a terra. null = auto di serie
async function carGroup(t, len) {
  const d = ST.car[t.key]; if (!d || !hiOf(t.key)) return null; const cm = await carModel(t.key); if (!cm) return null; if (d.liv) await loadLiv(d.liv);
  const s = cm.m.s, at = carAtlas(s); at.paint = takePaint(await urlToArr(d.paint), at); carBase(at, cm, d, helmetRGB(ST)); CG.softNormals(s);
  const mesh = new V.Mesh(s, { size: 1, env: null, soft: 0.42, edges: 0.34, envK: 0.6, colorFn: (i, o) => { at.rgb(i, o); }, finishFn: i => carFin(d, s.P[i]) }), b = s.box, k = len / (b.y1 - b.y0);
  const g = new THREE.Group(), q = new THREE.Group(); q.scale.setScalar(k); q.rotation.y = Math.PI / 2; q.position.y = (b.z1 - b.z0) / 2 * k; q.add(mesh.group); g.add(q);
  const mats = Object.values(mesh.mats).map(m => { m.transparent = true; return { m, o: 1, dw: true }; }), dm = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), geoms = mesh.meshes.map(m => m.geometry);
  const pre = mesh.meshes.map(m => { const p = new THREE.Mesh(m.geometry, dm); p.frustumCulled = false; p.visible = false; p.renderOrder = -1; mesh.group.add(p); return p; });
  g.userData = { mats, pre, preMats: [dm], geoms, custom: true }; return g;
}
const hasCar = t => !!(ST.car[t.key] && hiOf(t.key));

/* ------------------------------ pilota nella Home ------------------------------ */
const HP = { vw: null, busy: 0, on: false };
const PILOT_UI = false;                                                  // DRIVER e SUIT tolti dalla scheda CUSTOM: il pilota non si mostra più nella Home (per riattivarli: README, «Riattivare DRIVER e SUIT»)
async function homePilot() {
  const cv = $('homePilot'), img = $('driverImg'); if (!cv) return;
  if (!PILOT_UI || !ST.on || !window.THREE) { cv.classList.add('hidden'); if (img) img.style.display = ''; if (HP.vw) HP.vw.stop(); HP.on = false; return; }
  const my = ++HP.busy;
  const ps = await loadPaints(ST); if (my !== HP.busy) return;
  if (!HP.vw) { HP.vw = new V.Viewer(cv, {}); HP.vw.auto = true; HP.vw.autoSpeed = 0.55; }
  const vw = HP.vw; if (!vw.ok) return;
  const pl = mkPilot(ST, ps, vw.env), hl = mkHelmet(ST, ps, vw.env);
  const hs = 0.5 * CG.PK; hl.mesh.group.scale.setScalar(hs); hl.mesh.group.position.set(-17 * CG.PK, -(pl.s.box.z1 - pl.s.box.z0) / 2 + (hl.s.box.z1 - hl.s.box.z0) / 2 * hs + 0.4, 12 * CG.PK); hl.mesh.group.rotation.y = 0.35;
  const grp = new THREE.Group(); grp.add(pl.mesh.group); grp.add(hl.mesh.group);
  const H = pl.s.box.z1 - pl.s.box.z0; vw.set([grp], null); vw.frameTo({ cx: 0, cy: 0, cz: 0, r: H * 0.52, floorY: -H / 2, yaw: 0.4, pitch: 0.08 }, true);
  cv.classList.remove('hidden'); if (img) img.style.display = 'none'; HP.on = true; vw.fit(); vw.start();
}
function homeShow(on) { if (HP.vw) { if (on && HP.on) { HP.vw.fit(); HP.vw.start(); } else HP.vw.stop(); } }

/* ------------------------------ editor: stato ------------------------------ */
let SEC = 'helmet', SUB = { pilot: 'body', suit: 'design', helmet: 'design', car: 'design' }, VW = null, PS = null, M = {}, NETV = false, shown = false, TEAM = null, busyBuild = 0, selSeg = 0, isolate = false, hoverSeg = 0, zoneSel = {};
const TL = { tool: 'orbit', size: 3, hard: 0.75, op: 1, color: '#e8212e', recent: [], sym: true, stamp: 'star', ssz: 12, text: '16', limit: true, tol: 40 };
const HIST = { pilot: { u: [], r: [] }, suit: { u: [], r: [] }, helmet: { u: [], r: [] }, car: { u: [], r: [] } };
const curTeam = () => O.teams[O.teamIdx()] || O.teams[0];
function curModel() { return SEC === 'helmet' ? M.helmet : SEC === 'car' ? M.car : M.pilot; }
const curAtlas = () => { const m = curModel(); return m ? m.at : null; };
const painting = () => SEC !== 'pilot' && TL.tool !== 'orbit';

function pushH(sec) {
  sec = sec || SEC; const h = HIST[sec], m = sec === 'helmet' ? M.helmet : sec === 'car' ? M.car : sec === 'suit' ? M.pilot : null;
  h.u.push({ j: JSON.stringify(sec === 'pilot' ? D.pilot : sec === 'car' ? D.car[TEAM.key] || null : D[sec]), p: m && m.at ? m.at.paint.slice() : null, g: D.pilot.gender }); if (h.u.length > (sec === 'car' || sec === 'helmet' ? 30 : 60)) h.u.shift(); h.r = []; syncUndo();
}
function applyH(sec, e) {
  const v = JSON.parse(e.j); if (sec === 'pilot') D.pilot = v; else if (sec === 'car') { if (v) D.car[TEAM.key] = v; else delete D.car[TEAM.key]; } else D[sec] = v;
}
function stepH(dir) {
  const sec = SEC, h = HIST[sec], from = dir < 0 ? h.u : h.r, to = dir < 0 ? h.r : h.u; if (!from.length) return;
  const m = sec === 'helmet' ? M.helmet : sec === 'car' ? M.car : sec === 'suit' ? M.pilot : null;
  to.push({ j: JSON.stringify(sec === 'pilot' ? D.pilot : sec === 'car' ? D.car[TEAM.key] || null : D[sec]), p: m && m.at ? m.at.paint.slice() : null, g: D.pilot.gender });
  const e = from.pop(); applyH(sec, e); changed = true;
  rebuild(sec === 'suit' || sec === 'pilot' ? 'pilot' : sec, () => { const mm = sec === 'helmet' ? M.helmet : sec === 'car' ? M.car : sec === 'suit' ? M.pilot : null; if (mm && mm.at && e.p && e.p.length === mm.at.paint.length && (sec !== 'suit' || e.g === D.pilot.gender)) { mm.at.paint.set(e.p); mm.mesh.recolor(); } refreshAll(); });
  syncUndo(); renderPanel();
}
function syncUndo() { const h = HIST[SEC], u = $('cuUndo'), r = $('cuRedo'); if (u) u.disabled = !h.u.length; if (r) r.disabled = !h.r.length; }

/* ------------------------------ viewer e scena ------------------------------ */
function ensureViewer() {
  if (VW) return VW; const cv = $('cuCanvas');
  VW = new V.Viewer(cv, { onTool: onTool, onTap: onTap, onHover: onHover, always: false }); VW.auto = false;        // il modello sta fermo: gira solo quando lo giri tu
  if (!VW.ok) { $('cuNoGL').classList.remove('hidden'); }
  return VW;
}
let symPlane = null;
function frameFor() {
  const m = curModel(); if (!m) return null;
  if (SEC === 'helmet') return { cx: 0, cy: 0, cz: 0, r: Math.round(27 * CG.HK), floorY: -(m.s.box.z1 - m.s.box.z0) / 2 - 0.5, yaw: 0.45, pitch: 0.12 };
  if (SEC === 'car') return { cx: 0, cy: 0, cz: 0, r: Math.round((m.cm.m.hi ? 64 : 58) * m.cm.m.D / 133), floorY: -(m.s.box.z1 - m.s.box.z0) / 2 - 0.5, yaw: 0.9, pitch: 0.32 };
  const H = m.s.box.z1 - m.s.box.z0, headFocus = SEC === 'pilot' && ['face', 'hair', 'beard', 'eyes'].includes(SUB.pilot);
  if (headFocus) return { cx: 0, cy: m.r.info.cz - (m.s.box.z0 + H / 2) + 1, cz: 0, r: 15.5 * CG.KS * 0.85, floorY: -H / 2, yaw: 0.2, pitch: 0.05 };
  return { cx: 0, cy: 0, cz: 0, r: H * 0.52, floorY: -H / 2, yaw: 0.45, pitch: 0.1 };
}
function showScene(keepCam) {
  const vw = ensureViewer(); if (!vw.ok) return; const m = curModel(); if (!m) return;
  if (SEC === 'helmet') vw.setLight(0.58, 0.46, 0.36, 0xffffff); else vw.setLight(0.7, 0.65, 0.35, 0xffffff);
  const objs = [m.mesh.group];
  if (SEC === 'car' && M.car) { /* il piano di simmetria è nel gruppo */ }
  vw.set(objs, null); updateSymPlane();
  const f = frameFor(); if (f) { if (keepCam && vw.home) vw.home = f; else vw.frameTo(f, false); }
  vw.modePaint = painting() && !NETV; vw.touch();
}
function updateSymPlane() {
  if (!VW || !VW.ok) return;
  if (!symPlane) { symPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x45dcff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })); symPlane.rotation.y = Math.PI / 2; symPlane.renderOrder = 8; }
  const m = curModel(), on = !!(m && painting() && TL.sym && !NETV);
  if (symPlane.parent) symPlane.parent.remove(symPlane);
  if (on) { const b = m.s.box, sc = Math.max(b.z1 - b.z0, b.y1 - b.y0) * 1.05; symPlane.scale.set(sc, sc, 1); symPlane.position.set(0, 0, 0); m.mesh.group.add(symPlane); }
}

let rbTimer = 0;
function rebuild(what, done, frame) {
  const my = ++busyBuild;
  const run = async () => {
    if (!shown) return; const vw = ensureViewer(); if (!vw.ok) return;
    if (what === 'pilot') { const old = M.pilot; M.pilot = mkPilot(D, PS, vw.env); if (old) old.mesh.dispose(); M.pilot.mesh.size = 1; }
    if (what === 'helmet' || what === 'all') { const old = M.helmet; M.helmet = mkHelmet(D, PS, vw.env); if (old) old.mesh.dispose(); }
    if (what === 'car' || what === 'all') {
      const cm = await carModel(TEAM.key), dl = D.car[TEAM.key] && D.car[TEAM.key].liv; if (dl) await loadLiv(dl); if (my !== busyBuild) return;
      if (cm) { const old = M.car; M.car = mkCar(cm, TEAM.key, PS.car[TEAM.key], vw.env); PS.car[TEAM.key] = M.car.st; if (old) old.mesh.dispose(); buildSegPix(); }
    }
    if (my !== busyBuild) return; showScene(!frame && what !== 'all'); if (done) done(); refreshAll(); syncUndo();
  };
  cancelAnimationFrame(rbTimer); rbTimer = requestAnimationFrame(() => { run(); });
}
function refreshAll() { if (NETV) drawNet(); applyIsolation(); if (VW) VW.touch(); }

/* ------------------------------ segmentos de coche: aislar / resaltar ------------------------------ */
let segPix = null;
function buildSegPix() { const m = M.car; if (!m) return; const at = m.at; segPix = new Uint8Array(at.W * at.H); for (let p = 0; p < segPix.length; p++) { const i = at.head[p]; segPix[p] = i >= 0 ? m.s.P[i] : 0; } }
function carDesign() { return D.car[TEAM.key] || null; }
const designSig = d => JSON.stringify(Object.assign({}, d, { paint: '', out: undefined, hv: undefined }));
const sameAsBlank = d => designSig(d) === designSig(blank());
function ensureDesign() { return D.car[TEAM.key] || (D.car[TEAM.key] = freshDesign()); }
function applyIsolation() {
  const m = M.car; if (!m || SEC !== 'car') return;
  m.mesh.opt.colorFn = (i, o) => {
    m.at.rgb(i, o); const sg = m.s.P[i];
    if (isolate && selSeg && sg !== selSeg) { o[0] = o[0] * 0.18 + 38; o[1] = o[1] * 0.18 + 40; o[2] = o[2] * 0.18 + 46; }
    else if (hoverSeg && sg === hoverSeg && sg !== selSeg) { o[0] = Math.min(255, o[0] * 1.25 + 28); o[1] = Math.min(255, o[1] * 1.25 + 28); o[2] = Math.min(255, o[2] * 1.25 + 28); }
    else if (selSeg && sg === selSeg && !isolate) { o[0] = Math.min(255, o[0] * 1.1 + 16); o[1] = Math.min(255, o[1] * 1.1 + 16); o[2] = Math.min(255, o[2] * 1.1 + 16); }
  };
  m.mesh.recolor();
}
function focusSeg(id) {
  const m = M.car; if (!m || !VW) return; const l = m.cm.segVox[id]; if (!l) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const s = m.s;
  for (const i of l) { x0 = Math.min(x0, s.X[i]); x1 = Math.max(x1, s.X[i]); y0 = Math.min(y0, s.Y[i]); y1 = Math.max(y1, s.Y[i]); z0 = Math.min(z0, s.Z[i]); z1 = Math.max(z1, s.Z[i]); }
  const w = m.mesh.toWorld((x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, (z0 + z1 + 1) / 2), r = Math.max(10, Math.hypot(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1) * 0.62);
  VW.minD = Math.min(VW.minD || 99, r * 0.6); VW.goto({ tx: w.x, ty: w.y, tz: w.z, dist: VW.fitDist(r) }, 0.5);
}
function selectSeg(id, zoom) { selSeg = id || 0; if (id && zoom !== false) { isolate = true; focusSeg(id); } if (!id) { isolate = false; VW && VW.reset(); } applyIsolation(); renderPanel(); }

/* ------------------------------ pittura: interazione ------------------------------ */
const rgbOf = () => V.hex2rgb(TL.color);
let stroke = null, shapeStart = null, lastHit = null;
function paintMask() { if (SEC !== 'car' || !TL.limit || !selSeg || !segPix) return null; return p => segPix[p] === selSeg; }
function newStroke() { const at = curAtlas(); stroke = { start: at.paint.slice(), max: new Float32Array(at.W * at.H), touched: new Set() }; }
function applyList(list, rgb, a, erase) {
  const at = curAtlas(), P = at.paint, S = stroke.start, Mx = stroke.max, mask = paintMask(), out = [];
  const one = (p, w) => {
    if (p < 0 || (mask && !mask(p))) return; const des = w * a; if (des <= Mx[p]) return; Mx[p] = des; const o = p * 4, sa = S[o + 3] / 255;
    if (erase) { P[o] = S[o]; P[o + 1] = S[o + 1]; P[o + 2] = S[o + 2]; P[o + 3] = sa * (1 - des) * 255; }
    else if (sa <= 0) { P[o] = rgb[0]; P[o + 1] = rgb[1]; P[o + 2] = rgb[2]; P[o + 3] = des * 255; }
    else { const na = des + sa * (1 - des); P[o] = (rgb[0] * des + S[o] * sa * (1 - des)) / na; P[o + 1] = (rgb[1] * des + S[o + 1] * sa * (1 - des)) / na; P[o + 2] = (rgb[2] * des + S[o + 2] * sa * (1 - des)) / na; P[o + 3] = na * 255; }
    out.push(p);
  };
  for (let k = 0; k < list.length; k += 2) { const p = list[k], w = list[k + 1]; one(p, w); if (TL.sym && TL.tool !== 'text') { const m = at.mirrorPix(p); if (m >= 0 && m !== p) one(m, w); } }
  if (out.length) touch(out);
}
function touch(pix) {
  const at = curAtlas(), m = curModel(), vox = []; for (const p of pix) for (let i = at.head[p]; i >= 0; i = at.nxt[i]) vox.push(i);
  if (m && m.mesh) m.mesh.recolor(vox); if (NETV) drawNet(); changed = true; if (VW) VW.touch();
}
function discAt(i, r, hard) { const m = curModel(); const P = new V.Paint(m.at, m.s); return P.discVox(i, r, hard); }
function pickVox(e) { const m = curModel(); if (!m || !VW) return null; const ray = VW.rayAt(e.clientX, e.clientY); return m.mesh.pick(ray.origin, ray.dir); }
function stampPix(at, p, kind) {
  const f = at.faceAt(p), rc = at.faceRect[f]; if (!rc) return []; const bm = V.stampBitmap(kind === 'text' ? 'text' : TL.stamp, Math.round(TL.ssz * brushK()), TL.text, 0), cx = p % at.W, cy = (p / at.W) | 0, out = [];
  for (let y = 0; y < bm.h; y++) for (let x = 0; x < bm.w; x++) { if (!bm.a[y * bm.w + x]) continue; const px = cx - (bm.w >> 1) + x, py = cy - (bm.h >> 1) + y; if (px < rc.x || py < rc.y || px >= rc.x + rc.w || py >= rc.y + rc.h) continue; if (at.head[py * at.W + px] >= 0) out.push(py * at.W + px, 1); }
  return out;
}
function voxLine(s, a, b) {
  const out = [], n = Math.max(1, Math.ceil(Math.hypot(s.X[b] - s.X[a], s.Y[b] - s.Y[a], s.Z[b] - s.Z[a]) * 1.6));
  for (let k = 0; k <= n; k++) { const t = k / n, x = Math.round(s.X[a] + (s.X[b] - s.X[a]) * t), y = Math.round(s.Y[a] + (s.Y[b] - s.Y[a]) * t), z = Math.round(s.Z[a] + (s.Z[b] - s.Z[a]) * t); let i = s.at(x, y, z); if (i < 0) { for (let d = 0; d < 6 && i < 0; d++) i = s.at(x + V.NB[d][0], y + V.NB[d][1], z + V.NB[d][2]); } if (i >= 0) out.push(i); }
  return out;
}
function onTool(kind, e) {
  if (!painting()) return; const m = curModel(), at = m.at, s = m.s, t = TL.tool, hit = (kind === 'up' || kind === 'cancel') ? null : pickVox(e);
  if (kind === 'down') {
    pushH(); newStroke(); lastHit = hit ? hit.i : null; shapeStart = hit ? hit.i : null;
    if (!hit) return;
    if (t === 'pick') { at.rgb(hit.i, TMP); setColor(V.rgb2hex(TMP[0], TMP[1], TMP[2])); setTool('brush'); return; }
    if (t === 'fill') { const P = new V.Paint(at, s); applyList(P.fillFrom(hit.i, TL.tol), rgbOf(), TL.op, false); return; }
    if (t === 'sticker' || t === 'text') { applyList(stampPix(at, at.pix[hit.i], t), rgbOf(), TL.op, false); return; }
    if (t === 'brush' || t === 'eraser') applyList(discAt(hit.i, TL.size * brushK(), TL.hard), rgbOf(), TL.op, t === 'eraser');
  } else if (kind === 'move') {
    if (!hit || !stroke) return;
    if (t === 'brush' || t === 'eraser') { if (lastHit != null) for (const i of voxLine(s, lastHit, hit.i)) applyList(discAt(i, TL.size * brushK(), TL.hard), rgbOf(), TL.op, t === 'eraser'); lastHit = hit.i; }
  } else if (kind === 'up') {
    if (!stroke) return; const end = lastHitUp(e);
    if (shapeStart != null && end != null && (t === 'line' || t === 'rect' || t === 'circle')) shape3D(t, shapeStart, end);
    stroke = null; shapeStart = null; lastHit = null; syncUndo();
  } else if (kind === 'cancel') { if (stroke) { at.paint.set(stroke.start); curModel().mesh.recolor(); refreshAll(); const h = HIST[SEC]; h.u.pop(); } stroke = null; syncUndo(); }
}
function lastHitUp(e) { const h = pickVox(e); return h ? h.i : lastHit; }
function shape3D(t, a, b) {
  const m = curModel(), s = m.s, at = m.at, P = new V.Paint(at, s), out = [], seen = new Set();
  if (t === 'line') { for (const i of voxLine(s, a, b)) for (let k = 0, l = P.discVox(i, Math.max(0.8, TL.size * brushK() * 0.6), 1); k < l.length; k += 2) if (!seen.has(l[k])) { seen.add(l[k]); out.push(l[k], 1); } }
  else if (t === 'circle') { const r = Math.hypot(s.X[b] - s.X[a], s.Y[b] - s.Y[a], s.Z[b] - s.Z[a]); for (const q of P.discVox(a, Math.max(1, r), 1)) out.push(q); }
  else { const x0 = Math.min(s.X[a], s.X[b]), x1 = Math.max(s.X[a], s.X[b]), y0 = Math.min(s.Y[a], s.Y[b]), y1 = Math.max(s.Y[a], s.Y[b]), z0 = Math.min(s.Z[a], s.Z[b]), z1 = Math.max(s.Z[a], s.Z[b]), part = s.P[a];
    for (let i = 0; i < s.n; i++) { if (s.X[i] < x0 || s.X[i] > x1 || s.Y[i] < y0 || s.Y[i] > y1 || s.Z[i] < z0 || s.Z[i] > z1 || s.P[i] !== part || at.pix[i] < 0) continue; const p = at.pix[i]; if (!seen.has(p)) { seen.add(p); out.push(p, 1); } } }
  applyList(out, rgbOf(), TL.op, false);
}
function onTap(e) {
  if (SEC === 'helmet' && SUB.helmet === 'colors') { const h = pickVox(e), z = h ? M.helmet.s.P[h.i] : 0; if (CG.HELMET_ZONES.includes(z)) editColor('helmet.zc.' + z); return; }
  if (SEC === 'car' && TL.tool === 'orbit') { const h = pickVox(e); if (h) { SUB.car = 'parts'; selectSeg(M.car.s.P[h.i]); } }
}
function onHover(e) {
  if (SEC !== 'car' || !M.car || painting()) return; const h = pickVox(e), sg = h ? M.car.s.P[h.i] : 0;
  if (sg !== hoverSeg) { hoverSeg = sg; applyIsolation(); }
}

/* ------------------------------ vista 2D (rete) ------------------------------ */
let NZ = 4;
function netFit() { const w = $('cuNetWrap'), at = curAtlas(); if (!w || !at) return; const k = Math.min((w.clientWidth - 6) / at.W, (w.clientHeight - 6) / at.H); NZ = k >= 3 ? Math.min(12, Math.floor(k)) : Math.max(0.35, Math.floor(k * 20) / 20); }       // reti grandi (il casco fitto): zoom frazionario, così la rete sta tutta nello schermo
function drawNet() {
  const at = curAtlas(), cv = $('cuNet'), ov = $('cuNetOv'); if (!at || !cv) return; const W = at.W, H = at.H;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data, t = [0, 0, 0], m = curModel(), car = SEC === 'car';
  for (let p = 0; p < W * H; p++) {
    const i = at.head[p], o = p * 4;
    if (i < 0) { const c = (((p % W) >> 2) + (((p / W) | 0) >> 2)) & 1; d[o] = c ? 52 : 44; d[o + 1] = c ? 57 : 49; d[o + 2] = c ? 66 : 58; d[o + 3] = 255; continue; }
    at.rgb(i, t); let k = 1; if (car && isolate && selSeg && m.s.P[i] !== selSeg) k = 0.22; d[o] = t[0] * k + (1 - k) * 40; d[o + 1] = t[1] * k + (1 - k) * 42; d[o + 2] = t[2] * k + (1 - k) * 48; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const cw = W * NZ, ch = H * NZ; cv.style.width = ov.style.width = cw + 'px'; cv.style.height = ov.style.height = ch + 'px'; if (ov.width !== cw || ov.height !== ch) { ov.width = cw; ov.height = ch; }
  const o = ov.getContext('2d'); o.clearRect(0, 0, cw, ch); o.font = '700 ' + Math.max(8, NZ * 2.4) + 'px sans-serif'; o.textBaseline = 'top';
  for (const f in at.faceRect) {
    const r = at.faceRect[f]; o.strokeStyle = 'rgba(255,255,255,.35)'; o.lineWidth = 1; o.strokeRect(r.x * NZ + 0.5, r.y * NZ + 0.5, r.w * NZ - 1, r.h * NZ - 1);
    const lb = at.cfg.labels && at.cfg.labels[f]; if (lb) { o.fillStyle = 'rgba(255,255,255,.75)'; o.fillText(lb, r.x * NZ + 3, r.y * NZ + 2); }
    if (TL.sym && at.cfg.axis && at.cfg.axis[f]) { o.strokeStyle = 'rgba(69,220,255,.9)'; o.setLineDash([4, 3]); o.beginPath(); if (at.cfg.axis[f] === 'u') { const x = (r.x + r.w / 2) * NZ; o.moveTo(x, r.y * NZ); o.lineTo(x, (r.y + r.h) * NZ); } else { const y = (r.y + r.h / 2) * NZ; o.moveTo(r.x * NZ, y); o.lineTo((r.x + r.w) * NZ, y); } o.stroke(); o.setLineDash([]); }
  }
  if (NZ >= 6) { o.strokeStyle = 'rgba(255,255,255,.07)'; o.beginPath(); for (let x = 0; x <= W; x++) { o.moveTo(x * NZ + 0.5, 0); o.lineTo(x * NZ + 0.5, ch); } for (let y = 0; y <= H; y++) { o.moveTo(0, y * NZ + 0.5); o.lineTo(cw, y * NZ + 0.5); } o.stroke(); }
}
let nets = null;                                                       // gesto in corso sulla rete
const netPix = e => { const cv = $('cuNet'), r = cv.getBoundingClientRect(), at = curAtlas(); return { x: clamp(Math.floor((e.clientX - r.left) / NZ), 0, at.W - 1), y: clamp(Math.floor((e.clientY - r.top) / NZ), 0, at.H - 1) }; };
function netShape(t, a, b, commit) {
  const at = curAtlas(), f = at.faceAt(a.y * at.W + a.x), rc = at.faceRect[f]; if (!rc) return [];
  const out = [], inF = (x, y) => x >= rc.x && y >= rc.y && x < rc.x + rc.w && y < rc.y + rc.h && at.head[y * at.W + x] >= 0, r = Math.max(0.6, TL.size * brushK() * 0.5);
  if (t === 'line') { const pts = V.linePts(a.x, a.y, b.x, b.y); for (let k = 0; k < pts.length; k += 2) for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) if (dx * dx + dy * dy <= r * r + 0.5 && inF(pts[k] + dx, pts[k + 1] + dy)) out.push((pts[k + 1] + dy) * at.W + pts[k] + dx, 1); }
  else if (t === 'rect') { for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) if (inF(x, y)) out.push(y * at.W + x, 1); }
  else { const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2 + 0.5, ry = Math.abs(b.y - a.y) / 2 + 0.5; for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) <= 1 && inF(x, y)) out.push(y * at.W + x, 1); }
  return out;
}
function netPreview(list) { const ov = $('cuNetOv'), o = ov.getContext('2d'), at = curAtlas(); drawNetOverlayOnly(); o.fillStyle = 'rgba(255,255,255,.45)'; for (let k = 0; k < list.length; k += 2) { const p = list[k]; o.fillRect((p % at.W) * NZ, ((p / at.W) | 0) * NZ, NZ, NZ); } }
function drawNetOverlayOnly() { drawNet(); }
function netDown(e) {
  nets = nets || { ptrs: new Map() }; nets.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('cuNet').setPointerCapture && $('cuNetOv').setPointerCapture(e.pointerId);
  if (nets.ptrs.size > 1) { nets.pan = true; nets.cancel = true; return; }
  if (!painting()) { nets.pan = true; return; }
  const p = netPix(e), at = curAtlas(), t = TL.tool, i = at.head[p.y * at.W + p.x]; nets.pan = false; nets.cancel = false;
  pushH(); newStroke(); nets.start = p; nets.last = p;
  if (i < 0) return;
  if (t === 'pick') { at.rgb(i, TMP); setColor(V.rgb2hex(TMP[0], TMP[1], TMP[2])); setTool('brush'); stroke = null; HIST[SEC].u.pop(); syncUndo(); return; }
  if (t === 'fill') { applyList(new V.Paint(at, curModel().s).fillFrom(i, TL.tol), rgbOf(), TL.op, false); return; }
  if (t === 'sticker' || t === 'text') { applyList(stampPix(at, p.y * at.W + p.x, t), rgbOf(), TL.op, false); return; }
  if (t === 'brush' || t === 'eraser') applyList(new V.Paint(at, curModel().s).discNet(p.x, p.y, Math.max(0.5, TL.size * brushK() * 0.5), TL.hard), rgbOf(), TL.op, t === 'eraser');
}
function netMove(e) {
  if (!nets || !nets.ptrs.has(e.pointerId)) return; const q = nets.ptrs.get(e.pointerId), dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  if (nets.pan || nets.ptrs.size > 1) { const w = $('cuNetWrap'); w.scrollLeft -= dx; w.scrollTop -= dy; return; }
  if (!stroke) return; const p = netPix(e), t = TL.tool, at = curAtlas();
  if (t === 'brush' || t === 'eraser') { const P = new V.Paint(at, curModel().s), pts = V.linePts(nets.last.x, nets.last.y, p.x, p.y); for (let k = 0; k < pts.length; k += 2) applyList(P.discNet(pts[k], pts[k + 1], Math.max(0.5, TL.size * brushK() * 0.5), TL.hard), rgbOf(), TL.op, t === 'eraser'); nets.last = p; }
  else if (t === 'line' || t === 'rect' || t === 'circle') { nets.cur = p; netPreview(netShape(t, nets.start, p)); }
}
function netUp(e) {
  if (!nets) return; nets.ptrs.delete(e.pointerId); if (nets.ptrs.size) return;
  const t = TL.tool; if (stroke && nets.start && (t === 'line' || t === 'rect' || t === 'circle') && !nets.pan) { const p = nets.cur || netPix(e); applyList(netShape(t, nets.start, p), rgbOf(), TL.op, false); }
  stroke = null; nets = null; syncUndo(); drawNet();
}

/* ------------------------------ interfaccia: pannello ------------------------------ */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chip = (label, set, val, on, extra) => '<button type="button" class="cu-chip' + (on ? ' on' : '') + '" data-set="' + set + '" data-val="' + esc(val) + '"' + (extra || '') + '>' + esc(label) + '</button>';
const sw = (col, set, val, on, title) => '<button type="button" class="cu-sw' + (on ? ' on' : '') + '" style="background:' + col + '" data-set="' + set + '" data-val="' + esc(val) + '" title="' + esc(title || col) + '"></button>';
const colBtn = (label, path, hex) => '<div class="cu-cf"><span>' + esc(label) + '</span><button type="button" class="cu-sw big" style="background:' + hex + '" data-col="' + path + '"></button></div>';
const slider = (label, path, min, max, step, val, fmt) => '<label class="cu-sl"><span>' + esc(label) + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" data-rng="' + path + '"><b>' + (fmt ? fmt(val) : (+val).toFixed(step < 1 ? 2 : 0)) + '</b></label>';
const grp = (title, body) => '<div class="cu-g"><h4>' + esc(title) + '</h4>' + body + '</div>';
const subs = (sec, items) => '<div class="cu-subs">' + items.map(([k, n]) => '<button type="button" class="cu-sub' + (SUB[sec] === k ? ' on' : '') + '" data-sub="' + k + '">' + n + '</button>').join('') + '</div>';
const VISORS = [['clear', 'Clear'], ['smoke', 'Smoke'], ['silver', 'Mirror silver'], ['gold', 'Mirror gold'], ['blue', 'Mirror blue'], ['red', 'Mirror red'], ['iri', 'Iridescent'], ['grad', 'Gradient']];
const FINS = { gloss: 'Gloss', matte: 'Matte', metallic: 'Metallic', pearl: 'Pearl', chrome: 'Chrome', carbon: 'Carbon' };
const PAL = ['#e8212e', '#ff7a00', '#ffd400', '#2ecc71', '#00b3a4', '#1f6fe5', '#6a3df0', '#ff4fa3', '#ffffff', '#b8bec8', '#4a505a', '#101216'];

function pilotPanel() {
  const P = D.pilot, s = SUB.pilot;
  let h = subs('pilot', [['body', 'Body'], ['skin', 'Skin'], ['face', 'Head'], ['hair', 'Hair'], ['beard', 'Beard'], ['eyes', 'Eyes']]);
  if (s === 'body') h += grp('Gender', chip('Male', 'pilot.gender', 'm', P.gender === 'm') + chip('Female', 'pilot.gender', 'f', P.gender === 'f')) + '<p class="cu-note">The suit shape follows the body: the same suit design is kept for each gender separately.</p>' + grp('HOME screen', chip(D.on ? 'Show my custom driver' : 'Show the default driver', 'on.toggle', '1', D.on));
  if (s === 'skin') { let g = ''; CG.SKIN.forEach(row => { g += '<div class="cu-row">' + row.map((c, k) => sw(c, 'pilot.skin', c, P.skin.toLowerCase() === c.toLowerCase(), CG.SKIN_UNDER[k])).join('') + '</div>'; }); h += grp('Tone · cool / warm / olive', g + slider('Fine tone', 'pilot.skinAdj', -1, 1, 0.05, P.skinAdj)); }
  if (s === 'face') h += grp('Men', CG.HEADS.filter(x => x.g === 'm').map(x => chip(x.name, 'pilot.head', x.id, P.head === x.id)).join('')) + grp('Women', CG.HEADS.filter(x => x.g === 'f').map(x => chip(x.name, 'pilot.head', x.id, P.head === x.id)).join('')) + grp('Fine tune', CG.FACE_KEYS.map(k => slider(CG.FACE_NAMES[k], 'pilot.face.' + k, -1, 1, 0.05, P.face[k])).join(''));
  if (s === 'hair') h += grp('Style', CG.HAIR_STYLES.filter(x => x.only === P.gender).map(x => chip(x.name, 'pilot.hair.style', x.id, P.hair.style === x.id)).join('')) + grp('Color', '<div class="cu-row">' + CG.HAIR_COL.map(c => sw(c, 'pilot.hair.color', c, P.hair.color.toLowerCase() === c)).join('') + '<button type="button" class="cu-sw big" style="background:' + P.hair.color + '" data-col="pilot.hair.color" title="Custom"></button></div>') + grp('Shading', slider('Gradient', 'pilot.hair.grad', 0, 1, 0.05, P.hair.grad == null ? 0.6 : P.hair.grad));
  if (s === 'beard') h += P.gender === 'f' ? '<p class="cu-note">Facial hair is available for the male body.</p>' : grp('Facial hair', CG.BEARDS.map(x => chip(x.name, 'pilot.beard.style', x.id, P.beard.style === x.id)).join('')) + grp('Color', '<div class="cu-row">' + CG.HAIR_COL.map(c => sw(c, 'pilot.beard.color', c, P.beard.color.toLowerCase() === c)).join('') + '<button type="button" class="cu-sw big" style="background:' + P.beard.color + '" data-col="pilot.beard.color"></button></div>');
  if (s === 'eyes') h += grp('Eye color', '<div class="cu-row">' + CG.EYE_COL.map(c => sw(c, 'pilot.eye', c, P.eye.toLowerCase() === c)).join('') + '<button type="button" class="cu-sw big" style="background:' + P.eye + '" data-col="pilot.eye"></button></div>');
  h += '<div class="cu-act"><button type="button" class="gb" data-a="defPilot">Restore defaults</button></div>';
  return h;
}
/* icone degli strumenti (tratto unico, colore del testo) */
const IC = {
  orbit: '<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>', brush: '<path d="M20 4L10.5 13.5M8 13c2 0 3 1.3 3 3 0 3-3 4.500-7 4 1.500-1 1.200-2.200 1.400-3.800C5.600 14.300 6.400 13 8 13z"/>',
  eraser: '<path d="M8 20h12M5 15.500L14.500 6l5 5L11 19.500H8.500zM10 10.500l5 5"/>', fill: '<path d="M11 4l8 8-7 7-7.500-7.500zM4.500 11.500H18M20.500 15c1 1.600 1.500 2.500 1.500 3.300a1.500 1.500 0 01-3 0c0-.8.500-1.700 1.500-3.300z"/>',
  line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.600"/><circle cx="19" cy="5" r="1.600"/>', rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>', circle: '<circle cx="12" cy="12" r="8"/>',
  pick: '<path d="M4 20l1-4 8-8 3 3-8 8zM12 7l5 5M14.500 9.500l3-3a2 2 0 00-3-3l-3 3"/>', sticker: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>', text: '<path d="M5 6V4.500h14V6M12 4.500v15M9 19.500h6"/>'
};
const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>';
const TOOLS = [['brush', 'Draw'], ['eraser', 'Erase'], ['orbit', 'Turn']];
// tessera di colore: un tocco apre il selettore; se la zona ha un colore scelto a mano compare × per tornare a quello del disegno
const tile = (label, path, hex, own) => '<div class="cu-tile' + (PK && PK.id === path ? ' on' : '') + '"><button type="button" data-col="' + path + '"><i style="background:' + hex + '"></i><span>' + esc(label) + '</span></button>' + (own ? '<button type="button" class="cu-x" data-clr="' + path + '" title="Back to design color" aria-label="Back to design color">×</button>' : '') + '</div>';
const tiles = (body, cls) => '<div class="cu-tiles' + (cls || '') + '">' + body + '</div>';
const seg2 = items => '<div class="cu-seg">' + items.map(([n, attr, on]) => '<button type="button" ' + attr + (on ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
const thumb = (t, set, on) => '<button type="button" class="cu-th' + (on ? ' on' : '') + '" data-set="' + set + '" data-val="' + t.id + '"><canvas data-th="' + t.id + '"></canvas><span>' + esc(t.name) + '</span></button>';
const link = (label, a) => '<button type="button" class="cu-link" data-a="' + a + '">' + label + '</button>';
function paintPanel() {                                                  // disegno a mano libera: pennello, gomma, gira, colore, misura, simmetria. Nient'altro
  const t = TL.tool; TL.limit = false; TL.hard = 1; TL.op = 1;
  let h = '<div class="cu-tg">' + TOOLS.map(([k, n]) => '<button type="button" data-tool="' + k + '"' + (t === k ? ' class="on"' : '') + '>' + svg(k) + '<span>' + n + '</span></button>').join('') + '</div>';
  h += '<button type="button" class="cu-switch" role="switch" aria-checked="' + TL.sym + '" data-set="tl.symt" data-val="1"><span>Symmetry<small>' + (TL.sym ? 'Every stroke is mirrored on the other side' : 'You draw on one side only') + '</small></span><i></i></button>';
  h += '<div class="cu-pal"><button type="button" class="cu-sw cur" style="background:' + TL.color + '" data-col="tl.color" title="Custom color" aria-label="Custom color">+</button>' + [...new Set([...TL.recent.filter(c => !PAL.includes(c)).slice(0, 3), ...PAL])].map(c => sw(c, 'tl.color', c, TL.color.toLowerCase() === c)).join('') + '</div>';
  h += slider('Size', 'tl.size', 0.3, 10, 0.1, TL.size, v => (+v).toFixed(1));
  return h + '<p class="cu-note">Draw with one finger. Two fingers turn, move and zoom.</p>' + link('Clear drawing', 'clearPaint');
}
function suitPanel() {
  const S = D.suit, s = SUB.suit; let h = subs('suit', [['design', 'Design'], ['paint', 'Draw']]);
  if (s === 'design') {
    h += grp('Template', CG.SUIT_TEMPLATES.map(t => chip(t.name, 'suit.tpl', t.id, S.tpl === t.id)).join(''));
    h += grp('Colors', colBtn('Primary', 'suit.cols.0', S.cols[0]) + colBtn('Secondary', 'suit.cols.1', S.cols[1]) + colBtn('Accent', 'suit.cols.2', S.cols[2]) + colBtn('Trim', 'suit.cols.3', S.cols[3]));
    const zs = zoneSel.suit || 20; h += grp('Color by zone', '<div class="cu-row">' + CG.SUIT_PARTS.map(z => chip(CG.SUIT_ZONE_NAMES[z], 'zone.suit', z, zs === z)).join('') + '</div><div class="cu-row">' + colBtn('Zone color', 'suit.zc.' + zs, S.zc[zs] || '#888888') + '<button type="button" class="gb" data-a="zoneAuto">Auto</button></div>');
    h += grp('Fabric finish', ['matte', 'satin', 'gloss'].map(f => chip(V.FINISH[f].name, 'suit.finish', f, S.finish === f)).join(''));
    h += '<div class="cu-act"><button type="button" class="gb" data-a="defSuit">Restore defaults</button></div>';
  } else h += paintPanel();
  return h;
}
function helmetPanel() {
  const H = D.helmet, s = SUB.helmet; let h = subs('helmet', [['design', 'Design'], ['colors', 'Colors'], ['visor', 'Visor'], ['paint', 'Draw']]);
  if (s === 'design') h += '<div class="cu-ths">' + CG.HELMET_TEMPLATES.map(t => thumb(t, 'helmet.tpl', H.tpl === t.id)).join('') + '</div>' + link('Restore default helmet', 'defHelmet');
  else if (s === 'colors') {
    h += tiles(['Primary', 'Secondary', 'Accent'].map((n, k) => tile(n, 'helmet.cols.' + k, H.cols[k])).join(''), ' main');
    h += grp('Single parts · or tap the helmet', tiles(CG.HELMET_ZONES.map(z => tile(CG.HELMET_ZONE_NAMES[z], 'helmet.zc.' + z, H.zc[z] || CG.helmetZoneAuto(H.cols, z), !!H.zc[z])).join('')));
    h += grp('Finish', V.FINISH_KEYS.map(f => chip(FINS[f], 'helmet.finish', f, H.finish === f)).join(''));
  } else if (s === 'visor') h += grp('Lens', '<div class="cu-lens">' + VISORS.map(([k, n]) => '<button type="button" data-set="helmet.visor.type" data-val="' + k + '"' + (H.visor.type === k ? ' class="on"' : '') + '><i class="v-' + k + '"></i><span>' + n.replace('Mirror ', '') + '</span></button>').join('') + '</div>') + (['clear', 'smoke', 'grad'].includes(H.visor.type) ? tiles(tile('Tint', 'helmet.visor.tint', H.visor.tint), ' main') : '') + slider('Reflection', 'helmet.visor.refl', 0, 2.5, 0.05, H.visor.refl, v => Math.round(v * 100) + '%');
  else h += paintPanel();
  return h;
}
function carPanel() {
  const d = carDesign() || blank(), s = SUB.car; let h = subs('car', [['design', 'Design'], ['colors', 'Colors'], ['parts', 'Parts'], ['paint', 'Draw']]);
  if (s === 'design') {
    h += '<div class="cu-ths wide">' + thumb({ id: '', name: 'None' }, 'car.tpl', !d.tpl && !d.liv) + CA.TEMPLATES.map(t => thumb(t, 'car.tpl', d.tpl === t.id)).join('') + '</div>';
    h += grp('Copy a team livery', '<div class="cu-teams">' + O.teams.map(t => '<button type="button" data-set="car.from" data-val="' + t.key + '"' + (d.liv === t.key ? ' class="on"' : '') + '><i style="background:linear-gradient(90deg,' + t.body + ' 62%,' + (t.accent || '#fff') + ' 62%)"></i><span>' + esc(t.short || t.name) + '</span></button>').join('') + '</div><p class="cu-note">Replaces this design and your paint. Undo brings them back.</p>');
    h += link('Back to plain grey', 'resetCar');
  } else if (s === 'colors') {
    h += tiles(['Primary', 'Secondary', 'Accent'].map((n, k) => tile(n, 'car.tc.' + k, d.tc[k])).join(''), ' main') + '<p class="cu-note">These color the design. To color one piece only, use Parts or tap the car.</p>';
    if (selSeg) h += grp('Apply the design to', seg2([['Whole car', 'data-set="car.tscope" data-val="0"', !d.tscope], [CA.segName(selSeg), 'data-set="car.tscope" data-val="' + selSeg + '"', d.tscope === selSeg]]));
  } else if (s === 'parts') {
    if (selSeg) {
      const sg = d.segs[selSeg] || {};
      h += '<div class="cu-ph"><button type="button" class="cu-back" data-a="allCar">‹ Whole car</button><b>' + esc(CA.segName(selSeg)) + '</b></div>' + tiles(tile('Color', 'car.segc', getColPath('car.segc'), !!sg.c), ' main');
      h += grp('Finish', V.FINISH_KEYS.map(f => chip(FINS[f], 'car.segf', f, CA.finOf(d, selSeg) === f)).join('')) + link('Copy to all similar parts', 'segCopy');
    } else h += '<p class="cu-note">Tap a piece on the car, or choose it here.</p>' + '<div class="cu-list2">' + CA.SEGS.map(x => { const sg = d.segs[x.id] || {}, c = sg.c || (d.base && d.base[x.id]) || (x.kind === 'body' ? d.tc[0] : x.kind === 'helmet' ? V.rgb2hex(...helmetRGB(D)) : '#3a3d44'); return '<button type="button" data-set="seg" data-val="' + x.id + '"><i style="background:' + c + '"></i><span>' + esc(x.name) + '</span></button>'; }).join('') + '</div>';
  } else h += paintPanel();
  return h;
}
/* ------------------------------ miniature dei disegni ------------------------------ */
// una sola proiezione del modello (indice del cubetto per pixel + ombra); poi ogni disegno è solo un giro di colori: costa pochi millisecondi
const THM = {};
function thumbMap(s, yaw, pitch, W, H) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw), b = s.box, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, mz = (b.z0 + b.z1) / 2, U = new Float32Array(s.n), Vv = new Float32Array(s.n), Q = new Float32Array(s.n);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < s.n; i++) { const x = -(s.X[i] - mx), y = s.Z[i] - mz, z = s.Y[i] - my, u = x * cy - z * sy, v = y * cp - (x * sy + z * cy) * sp; U[i] = u; Vv[i] = v; Q[i] = y * sp + (x * sy + z * cy) * cp; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
  const k = Math.min((W - 4) / (u1 - u0), (H - 4) / (v1 - v0)), ox = W / 2 - (u0 + u1) / 2 * k, oy = H / 2 + (v0 + v1) / 2 * k, ix = new Int32Array(W * H).fill(-1), dp = new Float32Array(W * H).fill(-1e9), sh = new Float32Array(W * H);
  for (let i = 0; i < s.n; i++) { const p = Math.round(oy - Vv[i] * k) * W + Math.round(ox + U[i] * k); if (p >= 0 && p < dp.length && Q[i] > dp[p]) { dp[p] = Q[i]; ix[p] = i; } }
  for (let p = 0; p < ix.length; p++) { const i = ix[p]; if (i < 0) continue; if (s.nrm && SEC !== 'car') { const j = i * 3, l = -s.nrm[j] * -0.3 + s.nrm[j + 2] * 0.72 + s.nrm[j + 1] * 0.55; sh[p] = 0.62 + 0.42 * clamp(l, 0, 1); } else sh[p] = s.E[i] & 16 ? 1 : 0.78; }
  return { W, H, ix, sh };
}
function drawThumbs() {
  const el = $('cuPanel'), t = [0, 0, 0]; if (!el) return;
  el.querySelectorAll('[data-stamp]').forEach(c => { const bm = V.stampBitmap(c.dataset.stamp, 44, '', 0); c.width = bm.w; c.height = bm.h; const g = c.getContext('2d'), im = g.createImageData(bm.w, bm.h); for (let i = 0; i < bm.a.length; i++) if (bm.a[i]) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); });
  const list = el.querySelectorAll('[data-th]'), m = curModel(); if (!list.length || !m) return;
  const car = SEC === 'car', key = car ? 'car:' + m.key : 'helmet', s = m.s, cm = car ? m.cm.m : null, d = car ? carDesign() || blank() : D.helmet;
  if (car) for (const k in THM) if (k !== key && k !== 'helmet') delete THM[k];
  const T = THM[key] || (THM[key] = car ? thumbMap(s, 0.75, 0.62, 176, 104) : thumbMap(s, 0.85, 0.2, 132, 124)), own = {}; if (car) Object.keys(d.segs || {}).forEach(k => { if (d.segs[k].c) own[k] = V.hex2rgb(d.segs[k].c); }); else Object.keys(d.zc || {}).forEach(k => { own[k] = V.hex2rgb(d.zc[k]); });
  list.forEach(c => {
    c.width = T.W; c.height = T.H; const g = c.getContext('2d'), im = g.createImageData(T.W, T.H), id = c.dataset.th;
    for (let p = 0; p < T.ix.length; p++) {
      const i = T.ix[p]; if (i < 0) continue; const z = s.P[i]; let q = own[z];
      if (!q) {
        if (!car) q = CG.helmetBase(id, d.cols, z, s.X[i], s.Y[i], s.Z[i], t);
        else if (CA.segKind(z) === 'body') q = (id && CA.tplColor(id, d.tc, (s.Y[i] + 0.5) / cm.D, (s.X[i] + 0.5 - cm.W / 2) / (cm.W / 2), (s.Z[i] + 0.5) / cm.H, t)) || V.hex2rgb(d.tc[0]);
        else q = CA.segKind(z) === 'helmet' ? helmetRGB(D) : [44, 46, 52];
      }
      const o = p * 4, k = T.sh[p]; im.data[o] = q[0] * k; im.data[o + 1] = q[1] * k; im.data[o + 2] = q[2] * k; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
function renderPanel() {
  const p = $('cuPanel'); if (!p) return; const top = p.scrollTop;
  p.innerHTML = SEC === 'pilot' ? pilotPanel() : SEC === 'suit' ? suitPanel() : SEC === 'helmet' ? helmetPanel() : carPanel();
  p.scrollTop = top; syncUndo(); drawThumbs(); if (PK) $('cuPickTitle').textContent = colName(PK.id);
}
function setTool(t) { TL.tool = t; if (VW) VW.modePaint = painting() && !NETV; updateSymPlane(); if (SUB[SEC] === 'paint') renderPanel(); }
function setColor(hex) { TL.color = hex; TL.recent = [hex, ...TL.recent.filter(c => c !== hex)].slice(0, 8); renderPanel(); }

/* ------------------------------ interfaccia: eventi del pannello ------------------------------ */
function afterChange(path) {
  changed = true; const root = path.split('.')[0];
  if (root === 'pilot') rebuild('pilot', null);
  else if (root === 'suit') { if (path === 'suit.finish') rebuild('pilot', null); else { suitBase(M.pilot.at, M.pilot.s, D.suit); M.pilot.mesh.recolor(); refreshAll(); } }
  else if (root === 'helmet') {
    if (path === 'helmet.finish' || path.startsWith('helmet.visor')) rebuild('helmet', null); else { helmBase(M.helmet.at, M.helmet.s, D.helmet); M.helmet.mesh.recolor(); refreshAll(); }
  } else if (root === 'car') { carRefresh(path.includes('segf')); }
}
function carRefresh(rebuildMesh) {
  const m = M.car; if (!m) return; const d = carDesign() || blank(); carBase(m.at, m.cm, d, helmetRGB(D));
  if (rebuildMesh) m.mesh.build();
  applyIsolation(); refreshAll(); if (VW) VW.touch();
}
let dragPush = false;
function onPanelClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.sub) { SUB[SEC] = t.dataset.sub; if (SEC === 'pilot') { showScene(false); } closePicker(); if (SUB[SEC] !== 'paint') { TL.tool = 'orbit'; if (NETV) setView(false); } else if (TL.tool === 'orbit') TL.tool = 'brush'; setTool(TL.tool); $('cuPanel').scrollTop = 0; renderPanel(); return; }
  if (t.dataset.tool) { setTool(t.dataset.tool); return; }
  if (t.dataset.col) { editColor(t.dataset.col); return; }
  if (t.dataset.clr) { clearColor(t.dataset.clr); return; }
  if (t.dataset.a) return action(t.dataset.a);
  if (t.dataset.set) {
    const path = t.dataset.set; let v = t.dataset.val; if (/^\d+$/.test(v)) v = +v;
    if (path === 'seg') { selectSeg(selSeg === v ? 0 : v); return; }
    if (path === 'zone.suit') { zoneSel.suit = v; renderPanel(); return; } if (path === 'zone.helmet') { zoneSel.helmet = v; renderPanel(); return; }
    if (path === 'tl.color') { if (TL.tool !== 'brush') { TL.color = v; setTool('brush'); } setColor(v); return; } if (path === 'tl.stamp') { TL.stamp = v; if (TL.tool !== 'sticker') setTool('sticker'); renderPanel(); return; }
    if (path === 'on.toggle') { D.on = !D.on; D.offSet = !D.on; changed = true; renderPanel(); return; }
    if (path === 'tl.symt') { TL.sym = !TL.sym; renderPanel(); updateSymPlane(); refreshAll(); return; } if (path === 'tl.limit') { TL.limit = !TL.limit; renderPanel(); return; }
    setVal(path, v, true);
  }
}
// apre il selettore su un colore; la storia riceve una voce sola, al primo cambiamento vero
function editColor(p) {
  let pushed = p === 'tl.color';
  openPicker(getColPath(p), hex => { if (!pushed) { pushH(p === 'car.segc' ? 'car' : secOf(p)); pushed = true; } setColPath(p, hex, false); }, p); renderPanel();
}
function clearColor(p) {
  if (PK && PK.id === p) closePicker(); if (p === 'car.segc') { action('segOrig'); return; }
  pushH(secOf(p)); delete D.helmet.zc[p.split('.').pop()]; afterChange('helmet.zc'); renderPanel();
}
const colName = p => p === 'tl.color' ? 'Paint color' : p === 'car.segc' ? CA.segName(selSeg) : p.startsWith('helmet.zc.') ? CG.HELMET_ZONE_NAMES[p.split('.').pop()] : p === 'helmet.visor.tint' ? 'Visor tint' : ['Primary', 'Secondary', 'Accent'][+p.split('.').pop()] || 'Color';
function getColPath(p) {
  if (p.startsWith('helmet.zc.')) { const z = p.split('.').pop(); return D.helmet.zc[z] || CG.helmetZoneAuto(D.helmet.cols, +z); }
  if (p === 'tl.color') return TL.color; if (p === 'car.segc') { const d = carDesign(); return (d && d.segs[selSeg] && d.segs[selSeg].c) || (d && d.base && d.base[selSeg]) || (CA.segKind(selSeg) === 'body' ? (d || blank()).tc[0] : '#888888'); }
  const v = getP(D, p); return v || '#888888';
}
function setColPath(p, hex, discrete) {
  if (p === 'tl.color') { TL.color = hex; return; } if (p === 'car.segc') { const d = ensureDesign(); const sg = (d.segs[selSeg] = d.segs[selSeg] || {}); sg.c = hex; if (!sg.f && CA.defFin(selSeg) === 'carbon') sg.f = 'gloss'; afterChange('car.segc'); return; }
  if (p.startsWith('car.tc')) dropLiv(ensureDesign());
  if (p.startsWith('car.')) setP(ensureDesign(), p.slice(4), hex); else setP(D, p, hex); afterChange(p);
}
const secOf = p => p.startsWith('pilot') ? 'pilot' : p.startsWith('suit') ? 'suit' : p.startsWith('helmet') ? 'helmet' : 'car';
// parti dalla livrea di un'altra auto: sostituisce colori, template e finiture (e cancella la pittura a mano; con ANNULLA torna tutto)
async function startFrom(key) {
  const t = O.teams.find(x => x.key === key); if (!t || !M.car) return;
  const L = hiOf(TEAM.key) ? await loadLiv(key) : null; if (!M.car) return; let d;
  if (L) d = Object.assign(freshDesign(), { liv: key, tc: [t.body, t.accent || '#ffffff', '#15171b'], base: {}, fin: {} });
  else { d = CA.startDesign(t); d.hv = HI_VER; if (d.num && TEAM.num != null) d.num.n = String(TEAM.num); }
  pushH('car'); D.car[TEAM.key] = d; M.car.at.paint.fill(0); changed = true; selSeg = 0; isolate = false;
  carRefresh(true); renderPanel(); O.toast('Livery copied from ' + (t.short || t.name));
}
// scegliere un disegno o cambiarne i colori lascia la livrea copiata: si torna a un'auto a colori propri
function dropLiv(d) { if (!d.liv) return; delete d.liv; d.base = freshDesign().base; }
function setVal(path, v, discrete) {
  if (path === 'car.tpl' && !v) { action('tplNone'); return; }
  if (path === 'car.from') { startFrom(v); return; }
  if (path.startsWith('tl.')) { TL[path.slice(3)] = v; return; }
  if (path === 'pilot.gender') { pushH('pilot'); D.pilot.gender = v; if (v === 'f') D.pilot.beard.style = 'none'; { const hs = CG.HAIR_STYLES.find(x => x.id === D.pilot.hair.style); if (!hs || hs.only !== v) D.pilot.hair.style = CG.defHair(v); } changed = true; HIST.suit = { u: [], r: [] }; rebuild('pilot', () => renderPanel()); renderPanel(); return; }
  if (path === 'car.segf') { pushH(); const d = ensureDesign(); (d.segs[selSeg] = d.segs[selSeg] || {}).f = v; afterChange(path); renderPanel(); return; }
  if (path === 'car.tpl') { pushH(); const d = ensureDesign(); dropLiv(d); d.tpl = v; afterChange(path); renderPanel(); return; }
  if (path === 'car.tscope') { pushH(); const d = ensureDesign(); d.tscope = v; afterChange(path); renderPanel(); return; }
  if (discrete) pushH(secOf(path)); if (path.startsWith('car.')) { const d = ensureDesign(); setP(d, path.slice(4), v); } else setP(D, path, v);
  afterChange(path); renderPanel();
}
function onPanelInput(e) {
  const t = e.target;
  if (t.dataset.rng) {
    const path = t.dataset.rng, v = +t.value; if (!dragPush && !path.startsWith('tl.')) { pushH(secOf(path)); dragPush = true; }
    if (path.startsWith('tl.')) TL[path.slice(3)] = v; else { setP(D, path, v); afterChange(path); }
    const b = t.parentNode.querySelector('b'); if (b) b.textContent = path === 'tl.hard' || path === 'tl.op' || path === 'helmet.visor.refl' ? Math.round(v * 100) + '%' : (+t.step < 1 ? v.toFixed(+t.step >= 0.1 ? 1 : 2) : v);
  } else if (t.dataset.txt) { TL.text = t.value || '1'; }
}
function action(a) {
  const sec = SEC;
  if (a === 'defPilot') { pushH('pilot'); D.pilot = CG.defPilot(); changed = true; rebuild('pilot', () => renderPanel()); }
  else if (a === 'defSuit') { pushH('suit'); D.suit = defSuit(); if (PS.suit.m) PS.suit.m.a.fill(0); if (PS.suit.f) PS.suit.f.a.fill(0); changed = true; rebuild('pilot', () => renderPanel()); }
  else if (a === 'defHelmet') { pushH('helmet'); D.helmet = defHelmet(); if (PS.helmet) PS.helmet.a.fill(0); changed = true; rebuild('helmet', () => renderPanel()); }
  else if (a === 'zoneAuto') { const z = zoneSel[sec] || (sec === 'suit' ? 20 : 40); pushH(); delete D[sec].zc[z]; afterChange(sec + '.zc'); renderPanel(); }
  else if (a === 'clearPaint') { if (!curAtlas()) return; pushH(); curAtlas().paint.fill(0); curModel().mesh.recolor(); changed = true; refreshAll(); }
  else if (a === 'view3d') setView(false); else if (a === 'view2d') setView(true);
  else if (a === 'allCar') { selectSeg(0); isolate = false; }
  else if (a === 'segOrig') { pushH(); const d = ensureDesign(); if (d.segs[selSeg]) delete d.segs[selSeg].c; afterChange('car.segc'); renderPanel(); }
  else if (a === 'segCopy') { pushH(); const d = ensureDesign(), s = d.segs[selSeg] || {}; CA.SEGS.forEach(x => { if (x.id !== selSeg && CA.segKind(x.id) === CA.segKind(selSeg)) d.segs[x.id] = Object.assign({}, d.segs[x.id], s.c ? { c: s.c } : {}, s.f ? { f: s.f } : {}); }); afterChange('car.segf'); }
  else if (a === 'tplNone') { pushH(); dropLiv(ensureDesign()); D.car[TEAM.key].tpl = null; afterChange('car.tpl'); renderPanel(); }
  else if (a === 'resetCar') { pushH(); delete D.car[TEAM.key]; if (PS.car[TEAM.key]) PS.car[TEAM.key].a.fill(0); changed = true; selSeg = 0; isolate = false; rebuild('car', () => renderPanel()); O.toast('Car back to plain grey'); }
  else if (a === 'mirrorPaint') { pushH(); const at = M.car.at, P = at.paint, s = M.car.s; for (let i = 0; i < s.n; i++) { if (s.X[i] < (M.car.cm.m.W - 1) / 2) continue; const j = at.mir[i]; if (j < 0) continue; const p = at.pix[i], q = at.pix[j]; if (p < 0 || q < 0 || p === q) continue; for (let k = 0; k < 4; k++) P[q * 4 + k] = P[p * 4 + k]; } M.car.mesh.recolor(); changed = true; refreshAll(); }
}
function setView(v2) {
  NETV = !!v2 && SEC !== 'pilot'; $('cuView').classList.toggle('net', NETV);
  if (NETV) { netFit(); drawNet(); } if (VW) { VW.modePaint = painting() && !NETV; if (!NETV) { VW.fit(); VW.touch(); } } updateSymPlane(); renderPanel();
}

/* ------------------------------ selettore di colore ------------------------------ */
let PK = null;
function openPicker(hex, cb, id) {
  const el = $('cuPick'); $('tabCustom').classList.add('picking'); PK = { cb, hsv: V.rgb2hsv(...V.hex2rgb(hex)), id }; el.classList.remove('hidden'); $('cuPickHex').value = hex; $('cuPickTitle').textContent = colName(id); drawPicker();
}
function closePicker() { if (!PK) return; const id = PK.id; PK = null; $('cuPick').classList.add('hidden'); $('tabCustom').classList.remove('picking'); if (id === 'tl.color') setColor(TL.color); else renderPanel(); }
function pickerSet(commit) { const c = V.hsv2rgb(PK.hsv[0], PK.hsv[1], PK.hsv[2]), hex = V.rgb2hex(c[0], c[1], c[2]); $('cuPickHex').value = hex; $('cuPickPrev').style.background = hex; if (PK.cb) PK.cb(hex); drawPicker(); }
function drawPicker() {
  const cv = $('cuPickSV'), g = cv.getContext('2d'), w = cv.width, h = cv.height, hh = PK.hsv[0];
  const gr = g.createLinearGradient(0, 0, w, 0); const hc = V.hsv2rgb(hh, 1, 1); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgb(' + hc.map(Math.round) + ')'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); g.fillStyle = g2; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(PK.hsv[1] * w, (1 - PK.hsv[2]) * h, 6, 0, 7); g.stroke(); g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(PK.hsv[1] * w, (1 - PK.hsv[2]) * h, 7.5, 0, 7); g.stroke();
  $('cuPickHue').value = PK.hsv[0]; const c = V.hsv2rgb(...PK.hsv); $('cuPickPrev').style.background = V.rgb2hex(c[0], c[1], c[2]);
}
function bindPicker() {
  const cv = $('cuPickSV'); let down = false;
  const mv = e => { const r = cv.getBoundingClientRect(); PK.hsv[1] = clamp((e.clientX - r.left) / r.width, 0, 1); PK.hsv[2] = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); pickerSet(); };
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); mv(e); }); cv.addEventListener('pointermove', e => { if (down) mv(e); }); cv.addEventListener('pointerup', () => { down = false; });
  $('cuPickHue').addEventListener('input', e => { PK.hsv[0] = +e.target.value; pickerSet(); });
  $('cuPickHex').addEventListener('input', e => { const v = e.target.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { PK.hsv = V.rgb2hsv(...V.hex2rgb(v)); pickerSet(); } });
  $('cuPickOk').addEventListener('click', closePicker);
  const pp = $('cuPickPal'); pp.innerHTML = PAL.concat(['#7a0f16', '#f6d6a8', '#1e3a8a', '#0e5a3d']).map(c => '<button type="button" class="cu-sw" style="background:' + c + '" data-c="' + c + '"></button>').join('');
  pp.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { PK.hsv = V.rgb2hsv(...V.hex2rgb(b.dataset.c)); pickerSet(); } });
}

/* ------------------------------ slot / libreria ------------------------------ */
const CATS = [['helmet', 'Helmet'], ['car', 'Car'], ['full', 'Full look']];           // DRIVER e SUIT non sono più nella scheda (il codice resta: vedi README)
let slotCat = 'full';
function flushPaint() {
  if (PS.suit.m) D.suit.paint.m = arrToURL(PS.suit.m.a, PS.suit.m.W, PS.suit.m.H); if (PS.suit.f) D.suit.paint.f = arrToURL(PS.suit.f.a, PS.suit.f.W, PS.suit.f.H);
  if (PS.helmet) D.helmet.paint = arrToURL(PS.helmet.a, PS.helmet.W, PS.helmet.H);
  if (M.car && D.car[M.car.key]) { D.car[M.car.key].paint = arrToURL(M.car.at.paint, M.car.at.W, M.car.at.H); }
}
function dataFor(cat) {
  flushPaint();
  if (cat === 'pilot') return { pilot: clone(D.pilot) }; if (cat === 'suit') return { suit: clone(D.suit) }; if (cat === 'helmet') return { helmet: clone(D.helmet) };
  if (cat === 'car') return { carKey: TEAM.key, car: clone(D.car[TEAM.key] || null) };
  return { look: clone(D) };
}
async function applyData(cat, d) {
  pushAllH();
  if (cat === 'pilot') D.pilot = norm({ pilot: d.pilot }).pilot; else if (cat === 'suit') D.suit = norm({ suit: d.suit }).suit; else if (cat === 'helmet') D.helmet = norm({ helmet: d.helmet }).helmet;
  else if (cat === 'car') { if (d.car && d.car.hv === HI_VER) D.car[TEAM.key] = Object.assign(d.car, { out: undefined }); else { delete D.car[TEAM.key]; if (d.car) O.toast('That car was made with the old model and cannot be loaded'); } }
  else { const n = norm(clone(d.look)); D.pilot = n.pilot; D.suit = n.suit; D.helmet = n.helmet; D.car = {}; for (const k in n.car) if (n.car[k] && n.car[k].hv === HI_VER) D.car[k] = Object.assign(n.car[k], { out: undefined }); }
  PS = await loadPaints(D); changed = true; rebuild('all', () => renderPanel());
}
function pushAllH() { ['pilot', 'suit', 'helmet', 'car'].forEach(s => { const h = HIST[s]; h.u = []; h.r = []; }); }
function openSlots() { $('cuSlots').classList.remove('hidden'); renderSlots(); }
function renderSlots() {
  const L = libLoad(), el = $('cuSlotBody'); const tabs = CATS.map(([k, n]) => '<button type="button" class="cu-chip' + (slotCat === k ? ' on' : '') + '" data-cat="' + k + '">' + n + '</button>').join('');
  const rows = L[slotCat].map(x => '<div class="cu-slot"><b>' + esc(x.name) + '</b><span>' + new Date(x.t).toLocaleDateString() + '</span><button type="button" class="gb" data-sl="load" data-id="' + x.id + '">Load</button><button type="button" class="gb" data-sl="dup" data-id="' + x.id + '">Duplicate</button><button type="button" class="gb" data-sl="ren" data-id="' + x.id + '">Rename</button><button type="button" class="gb" data-sl="del" data-id="' + x.id + '">Delete</button></div>').join('') || '<p class="cu-note">No saved ' + CATS.find(c => c[0] === slotCat)[1].toLowerCase() + ' yet.</p>';
  el.innerHTML = '<div class="cu-row">' + tabs + '</div><div class="cu-list">' + rows + '</div><div class="cu-row"><input id="cuSlotName" class="cu-txt wide" maxlength="24" placeholder="Name"><button type="button" class="gb go" data-sl="save">Save current to slot</button></div>';
}
async function onSlotClick(e) {
  const t = e.target.closest('button'); if (!t) return; if (t.dataset.cat) { slotCat = t.dataset.cat; renderSlots(); return; }
  const L = libLoad(), a = t.dataset.sl; if (!a) return; const id = t.dataset.id, it = L[slotCat].find(x => x.id === id);
  if (a === 'save') { const nm = ($('cuSlotName').value || '').trim() || (CATS.find(c => c[0] === slotCat)[1] + ' ' + (L[slotCat].length + 1)); L[slotCat].unshift({ id: 'c' + Date.now().toString(36), name: nm, t: Date.now(), data: dataFor(slotCat) }); if (!libSave(L)) O.toast('Storage full: delete some slots'); renderSlots(); }
  else if (a === 'load' && it) { await applyData(slotCat, it.data); $('cuSlots').classList.add('hidden'); O.toast('Loaded “' + it.name + '”'); }
  else if (a === 'dup' && it) { L[slotCat].unshift({ id: 'c' + Date.now().toString(36), name: it.name + ' copy', t: Date.now(), data: clone(it.data) }); libSave(L); renderSlots(); }
  else if (a === 'ren' && it) { const nm = window.prompt('Name', it.name); if (nm) { it.name = nm.slice(0, 24); libSave(L); renderSlots(); } }
  else if (a === 'del' && it) { L[slotCat] = L[slotCat].filter(x => x.id !== id); libSave(L); renderSlots(); }
}

/* ------------------------------ salva / annulla ------------------------------ */
let saving = false, touched = 0;                                      // ogni modifica si salva da sola poco dopo l'ultimo tocco, e comunque uscendo
async function save() {
  if (saving) return; saving = true; changed = false;
  flushPaint(); for (const k in D.car) { const d = D.car[k], hasPaint = !!d.paint || (M.car && M.car.key === k && M.car.at.paint.some((v, i) => i % 4 === 3 && v)); if (!hasPaint && sameAsBlank(d)) delete D.car[k]; }
  const keys = Object.keys(D.car);
  for (const k of keys) {                                           // immagini pronte per giostra e gara
    const t = O.teams.find(x => x.key === k), d = D.car[k]; if (!t || !d) continue;
    const cm = await carModel(k); if (!cm) continue; if (d.liv) await loadLiv(d.liv); const st = (M.car && M.car.key === k) ? { a: M.car.at.paint, W: M.car.at.W, H: M.car.at.H } : await urlToArr(d.paint); d.out = carOut(cm, d, st, D);
  }
  if (!ST.on && !D.offSet) D.on = true; ST = clone(D); ls.set(KEY, JSON.stringify(ST));
  await applyTeams(); homePilot(); homeHelmet(); saving = false; if (O.saved) O.saved();
}
['pointerdown', 'pointerup', 'input'].forEach(k => document.addEventListener(k, e => { touched = performance.now() + (k === 'pointerdown' ? 1e6 : 0); }, true));
setInterval(() => { if (changed && performance.now() - touched > 1200) save(); }, 400);
addEventListener('pagehide', () => { if (changed && PS) { flushPaint(); ls.set(KEY, JSON.stringify(D)); } });

/* ------------------------------ scheda ------------------------------ */
function setSection(sec) {
  if (SEC === sec && shown) return; closePicker(); SEC = sec; if (SUB[sec] !== 'paint') TL.tool = 'orbit'; else if (TL.tool === 'orbit') TL.tool = 'brush'; if (sec === 'pilot') { SUB.pilot = SUB.pilot || 'body'; } NETV = false; $('cuView').classList.remove('net'); selSeg = SEC === 'car' ? selSeg : selSeg; if (sec !== 'car') { isolate = false; }
  document.querySelectorAll('.cu-sec').forEach(b => b.classList.toggle('on', b.dataset.sec === sec)); if (TL.tool !== 'orbit' && sec === 'pilot') TL.tool = 'orbit';
  if (sec === 'car' && !M.car) { rebuild('car', () => renderPanel(), true); } else showScene(false);
  renderPanel(); updateSymPlane();
}
function bindUI() {
  document.querySelectorAll('.cu-sec').forEach(b => b.addEventListener('click', () => { setSection(b.dataset.sec); }));
  const p = $('cuPanel'); p.addEventListener('click', onPanelClick); p.addEventListener('input', onPanelInput); p.addEventListener('change', () => { dragPush = false; }); p.addEventListener('pointerup', () => { dragPush = false; });
  $('cuUndo').addEventListener('click', () => { closePicker(); stepH(-1); }); $('cuRedo').addEventListener('click', () => { closePicker(); stepH(1); });
  $('cuViews').addEventListener('click', e => { const b = e.target.closest('button'); if (b && VW) VW.goto({ yaw: +b.dataset.yaw, pitch: +b.dataset.pitch }, 0.35); });
  $('cuSlotBtn').addEventListener('click', openSlots);
  $('cuSlots').addEventListener('click', e => { if (e.target.id === 'cuSlots' || e.target.id === 'cuSlotClose') $('cuSlots').classList.add('hidden'); else onSlotClick(e); });
  $('cuCam').addEventListener('click', () => { if (VW) { VW.userMoved = false; VW.reset(); if (SEC === 'car') { isolate = false; selSeg = 0; applyIsolation(); renderPanel(); } } });
  $('cuZin').addEventListener('click', () => { if (NETV) { NZ = NZ < 3 ? Math.min(3, NZ * 1.3) : Math.min(14, NZ + 1); drawNet(); } else if (VW) { VW.dist = clamp(VW.dist * 0.8, VW.minD || 5, VW.maxD || 999); VW.touch(); } });
  $('cuZout').addEventListener('click', () => { if (NETV) { NZ = NZ <= 3 ? Math.max(0.35, NZ / 1.3) : Math.max(3, NZ - 1); drawNet(); } else if (VW) { VW.dist = clamp(VW.dist * 1.25, VW.minD || 5, VW.maxD || 999); VW.touch(); } });
  const ov = $('cuNetOv'); ov.addEventListener('pointerdown', netDown); ov.addEventListener('pointermove', netMove); ov.addEventListener('pointerup', netUp); ov.addEventListener('pointercancel', netUp);
  $('tabCustom').addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  bindPicker();
}
let bound = false;
async function show() {
  if (!window.THREE || !V.Viewer) return; shown = true; document.body.classList.add('cu-on-body');
  if (!bound) { bindUI(); bound = true; }
  TEAM = curTeam(); const vw = ensureViewer();
  if (!ST.on && !changed) { const t = TEAM; D.suit.cols = [t.body, t.accent || '#ffffff', '#1b1d22', '#2b2f36']; D.helmet.cols = [t.helmet || t.accent || t.body, t.body, '#1b1d22']; ST = clone(D); }
  if (!PS) PS = await loadPaints(D);
  vw.fit(); vw.start(); document.querySelectorAll('.cu-sec').forEach(b => b.classList.toggle('on', b.dataset.sec === SEC));
  M.car = M.car && M.car.key === TEAM.key ? M.car : null;
  rebuild('all', () => renderPanel(), true);
  renderPanel();
}
function hide() { if (!shown) return; shown = false; document.body.classList.remove('cu-on-body'); $('cuSlots').classList.add('hidden'); if (VW) VW.stop(); if (changed) save(); }
async function open(k) { await show(); if (!shown) return; if (k === 'looks') openSlots(); else setSection(k); }

/* ------------------------------ API pubblica ------------------------------ */
function init(o) { O = Object.assign(O, o); applyTeams().then(() => { homePilot(); homeHelmet(); }); }
window.Custom = {
  carGroup, hasCar, init, show, hide, open, dirty: () => changed, spriteFor, homeShow, refreshHome: homePilot,
  snapshot: () => clone(ST),
  restore: async d => { ST = norm(migrate(clone(d))); D = clone(ST); changed = false; PS = null; M = {}; ls.set(KEY, JSON.stringify(ST)); await applyTeams(); homePilot(); homeHelmet(); if (shown) show(); },
  get look() { return ST; },
  _t: { showScene, get VW() { return VW; }, get D() { return D; }, get M() { return M; }, get PS() { return PS; }, TL, setSection, setVal, setTool, setView, selectSeg, action, save, get SUB() { return SUB; }, renderPanel, stepH, onTool, get NZ() { return NZ; } }
};
})();
