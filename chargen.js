/* =====================================================================
   chargen.js — generatori a cubetti di PILOTA, TUTA e CASCO (sezione CUSTOM). Usa vox.js.
   Il pilota è un modello unico (corpo + testa + capelli + peli del viso); la tuta è la parte "corpo" dello stesso modello, con zone di colore e il suo atlante di pittura.
   Il corpo viene dalle figure 3D con scheletro (pilotdata.js), la testa dal pacco teste (headdata.js), i capelli dai modelli 3D (hairdata.js, hairfdata.js): tutto a cubetti da 0,4 cm (FS = 2 rispetto ai 0,8 cm).
   Il casco è un modello a parte (guscio + visiera) con zone e atlante propri, procedurale (nessun file esterno).
   ===================================================================== */
(function () {
'use strict';
const V = window.Vox, CG = window.CharGen = {};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ------------------------------ parti ------------------------------ */
const P = CG.P = { SKIN: 0, EYEW: 1, IRIS: 2, PUPIL: 3, BROW: 4, LIP: 5, NOSE: 6, EAR: 7, HAIR: 8, BEARD: 9, NECK: 10,
  TORSO: 20, SHOULDER: 21, SLEEVE: 22, SIDE: 23, LEG: 24, COLLAR: 25, CUFF: 26, GLOVE: 27, BOOT: 28,
  H_TOP: 40, H_SIDE: 41, H_FRONT: 42, H_CHIN: 43, H_BACK: 44, H_TRIM: 45, H_IN: 46, H_PLATE: 47, H_SPOILER: 48, H_POD: 49, H_VENT: 50, H_BOLT: 51, H_WING: 52 };
CG.SUIT_PARTS = [P.TORSO, P.SHOULDER, P.SLEEVE, P.SIDE, P.LEG, P.COLLAR, P.CUFF, P.GLOVE, P.BOOT];
CG.SUIT_ZONE_NAMES = { 20: 'Torso', 21: 'Shoulders', 22: 'Sleeves', 23: 'Sides', 24: 'Legs', 25: 'Collar', 26: 'Cuffs', 27: 'Gloves', 28: 'Boots' };
CG.isSuit = p => p >= 20 && p <= 28;
CG.HELMET_PARTS = [P.H_TOP, P.H_SIDE, P.H_FRONT, P.H_CHIN, P.H_BACK, P.H_TRIM, P.H_PLATE, P.H_SPOILER, P.H_POD, P.H_VENT, P.H_BOLT, P.H_WING];
CG.HELMET_ZONES = [P.H_TOP, P.H_SIDE, P.H_FRONT, P.H_CHIN, P.H_BACK, P.H_TRIM, P.H_PLATE, P.H_SPOILER, P.H_WING, P.H_POD, P.H_VENT];   // zone con il colore scelto dal giocatore (i bulloni hanno un colore fisso)
CG.HELMET_ZONE_NAMES = { 40: 'Top', 41: 'Sides', 42: 'Brow', 43: 'Chin', 44: 'Back', 45: 'Trim', 46: 'Lining', 47: 'Plates', 48: 'Spoiler', 49: 'Ear plugs', 50: 'Vents', 51: 'Bolts', 52: 'Chin wing' };

/* ------------------------------ palette ------------------------------ */
// 18 tonalità: 6 profondità × 3 sottotoni (freddo, caldo, olivastro)
CG.SKIN = [
  ['#F5E1DA', '#F6E0C2', '#EBDCB6'], ['#ECC9BC', '#F0C9A0', '#E2C9A0'], ['#D9A38F', '#E0AE7F', '#CFAE82'],
  ['#B8795F', '#C48A56', '#AF8A5B'], ['#8D5540', '#9A6235', '#85613A'], ['#5B3226', '#63391F', '#503822']];
CG.SKIN_UNDER = ['cool', 'warm', 'olive'];
CG.HAIR_COL = ['#16130f', '#2e2018', '#4a3122', '#6e4a2c', '#8a3d22', '#b5532a', '#a8884a', '#d2b469', '#e8dfc4', '#8d8d8d', '#e9e9e9'];
CG.EYE_COL = ['#3a2415', '#5b3a1e', '#8a6a2c', '#4d7a43', '#3f78b8', '#7c8c99', '#b07a2a'];

/* ------------------------------ teste (pacco "Human Head pack") ------------------------------ */
// 11 teste reali (6 uomini, 5 donne) convertite in cubetti da 0,4 cm (headdata.js): occhi, sopracciglia, labbra e orecchie fanno già parte della testa.
// Si scelgono per etnia e valgono per tutti e due i corpi. I cursori "larghezza" e "altezza" ingrandiscono o stringono la testa scelta (±8%).
CG.HEADS = Object.keys(window.HEADD || {}).map(id => ({ id, name: (id[0] === 'M' ? 'Man ' : 'Woman ') + (+id.slice(-2)), g: id[0] === 'M' ? 'm' : 'f' }));
CG.FACE_KEYS = ['w', 'h']; CG.FACE_NAMES = { w: 'Head width', h: 'Head height' };

/* ------------------------------ capelli: 12 maschili + 12 femminili (modelli 3D a cubetti) ------------------------------ */
CG.HAIR_STYLES = [];
if (window.HAIRD) for (const id of Object.keys(window.HAIRD)) { const man = id[0] === 'h'; CG.HAIR_STYLES.push({ id, name: (man ? 'Man ' : 'Woman ') + (+id.slice(1)), only: man ? 'm' : 'f' }); }   // hairdata.js ('h01'..) e hairfdata.js ('w01'..)
CG.BEARDS = [{ id: 'none', name: 'None' }, { id: 'stubble', name: 'Short beard' }, { id: 'beard', name: 'Beard' }, { id: 'mus', name: 'Moustache' }, { id: 'goatee', name: 'Goatee' }];
CG.defHair = g => g === 'f' ? 'w01' : 'h01';
CG.defHead = g => g === 'f' ? 'Women01' : 'Man01';

/* ------------------------------ default ------------------------------ */
CG.defPilot = () => ({ gender: 'm', skin: '#E0AE7F', skinAdj: 0, head: CG.defHead('m'), face: { w: 0, h: 0 }, eye: '#5b3a1e', hair: { style: CG.defHair('m'), color: '#2e2018', grad: 0.6 }, beard: { style: 'none', color: '#2e2018' } });

/* ------------------------------ utilità ------------------------------ */
CG.skinRGB = p => { const c = V.hex2rgb(p.skin), k = p.skinAdj || 0; return k >= 0 ? V.mix(c, [255, 245, 235], k * 0.28) : V.mix(c, [40, 22, 14], -k * 0.35); };
const lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/* ------------------------------ corpo ------------------------------ */
// I corpi (maschio e femmina) vengono da due figure 3D con scheletro (GLB), messe in posa con le braccia lungo i fianchi e convertite in cubetti da 0,4 cm (48 volte i cubetti da 1,5 cm di prima):
// pilotdata.js (generato da tools/pilot_pipeline/) contiene, per ogni cubetto, la parte (collo e le 9 zone della tuta). La testa viene dal pacco teste (headdata.js); capelli e barba si costruiscono sopra.
const PD = window.PILOTD || { m: { nx: 1, ny: 1, nz: 1, cx: 0, cy: 0, c: 0.004 } }, HD = window.HEADD || {}, NX = PD.m.nx, NY = PD.m.ny, NZ = PD.m.nz, CX = PD.m.cx, CY = PD.m.cy;
CG.GRID = { NX, NY, NZ, CX, CY };
const KS = 1.5 / (PD.m.c * 100);                                      // quanti cubetti di oggi per un vecchio cubetto da 1,5 cm (1,875)
CG.KS = KS;
const FS = KS / 1.875;                                              // risoluzione rispetto ai cubetti da 0,8 cm (a 0,4 cm: 2): le misure scritte in cubetti da 0,8 si moltiplicano per FS
CG.FS = FS;
CG.PK = 133 * KS / 104;                                               // il pilota è alto 133·KS cubetti (il pilota procedurale di prima 104): pennello e adesivi si ingrandiscono in proporzione, i template della tuta si riportano alla vecchia scala
const BUF = new Map(), CAP = { x: 4, h: 4 };                         // corpi sempre in memoria; acconciature e teste decodificate: solo le ultime 4 (a 0,4 cm pesano qualche MB l'una)
function dec(d, k) {                                                   // dati compressi (RLE: valore, lunghezza a varint, base64) → un byte per cubetto, 255 = vuoto
  if (k && BUF.has(k)) { const v = BUF.get(k); BUF.delete(k); BUF.set(k, v); return v; }
  const bin = atob(d.data), part = new Uint8Array(d.nx * d.ny * d.nz).fill(255); let i = 0, o = 0;
  while (i < bin.length) { const v = bin.charCodeAt(i++); let r = 0, sh = 0, c; do { c = bin.charCodeAt(i++); r |= (c & 127) << sh; sh += 7; } while (c & 128); part.fill(v, o, o + r); o += r; }
  if (k) { BUF.set(k, part); const cap = CAP[k[0]]; if (cap) { const same = [...BUF.keys()].filter(q => q[0] === k[0]); for (let n = same.length - cap, q = 0; n > 0; n--, q++) BUF.delete(same[q]); } }
  return part;
}

// costruisce la griglia del pilota (corpo + testa + capelli + peli) e la sua superficie. Restituisce { g, s, info }
CG.buildPilot = function (p) {
  const g = new V.Grid(NX, NY, NZ), F = p.face, fm = p.gender === 'f', B = dec(PD[fm ? 'f' : 'm'], 'b' + (fm ? 'f' : 'm')), H = HD[p.head] || HD[CG.defHead(p.gender)];
  // ---- corpo: ogni cubetto con la sua parte; la testa e il collo della figura servono solo a sapere dove stavano (si rifanno sotto)
  let hy0 = NY, hy1 = -1, hz1 = -1, nz0 = NZ; const occ = g.occ, par = g.part;
  for (let z = 0, k = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) {
    const v = B[k]; if (v === 255) continue;
    if (v === P.NECK) { if (z < nz0) nz0 = z; continue; }
    if (v === P.SKIN) { if (y < hy0) hy0 = y; if (y > hy1) hy1 = y; if (z > hz1) hz1 = z; continue; }
    occ[k] = 1; par[k] = v;
  }
  // ---- testa: dal pacco, ridimensionata dai due cursori, con la cima alla stessa altezza della testa della figura
  const HS = 1.08, sw = HS * (1 + 0.08 * F.w), sh = HS * (1 + 0.08 * F.h), topG = hz1 + 1 - 8 * FS, eyeZ = topG - (H.top - H.cz + 1) * sh, hyc = (hy0 + hy1 + 1) / 2 - 1.8 * KS, ycs = (H.back + H.front + 1) / 2;
  const HA = dec(H, 'h' + p.head);
  { const x0 = Math.max(0, Math.floor(CX - (H.cx + 2) * sw)), x1 = Math.min(NX - 1, Math.ceil(CX + (H.nx - H.cx + 2) * sw)), y0 = Math.max(0, Math.floor(hyc - ycs - 2)), y1 = Math.min(NY - 1, Math.ceil(hyc - ycs + H.ny + 2)), z0 = Math.max(0, Math.floor(eyeZ - (H.cz + 2) * sh)), z1 = Math.min(NZ - 1, Math.ceil(eyeZ + (H.nz - H.cz + 2) * sh));
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = Math.floor((x + 0.5 - CX) / sw + H.cx), j = Math.floor(y + 0.5 - hyc + ycs), k = Math.floor((z + 0.5 - eyeZ) / sh + H.cz);
      if (i < 0 || j < 0 || k < 0 || i >= H.nx || j >= H.ny || k >= H.nz) continue;
      const q = HA[(k * H.ny + j) * H.nx + i]; if (q === 255) continue;
      if (g.has(x, y, z) && CG.isSuit(g.part[g.i(x, y, z)])) continue;                                  // il collo della testa sparisce nel colletto
      g.put(x, y, z, q);
    } }
  // ---- collo: cilindro dalla base del collo della figura fino al collo della testa
  { const botZ = eyeZ + (H.bot - H.cz) * sh, nyc = hyc + H.nk[1] - ycs, nrx = H.nk[2] * sw * 0.8, nry = H.nk[3] * 0.8;
    for (let z = nz0 - 2 * FS; z <= Math.ceil(botZ) + 3 * FS; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const u = (x + 0.5 - CX) / nrx, w = (y + 0.5 - nyc) / nry; if (u * u + w * w <= 1 && !g.has(x, y, z)) g.put(x, y, z, P.NECK); } }
  const rx = H.hw * sw, ry = (H.front - H.back + 1) / 2, topW = eyeZ + (H.top - H.cz + 1) * sh, lz = eyeZ + (H.mz + 0.5 - H.cz) * sh, czb = eyeZ - 1.1 * FS, rzb = 8.6 * KS * sh;
  // ---- peli del viso (uomo): si colorano i cubetti della pelle nella zona e si fa crescere uno strato (barba) verso fuori
  if (!fm && p.beard.style !== 'none') {
    const st = p.beard.style, layers = (st === 'beard' ? 3 : st === 'goatee' ? 2 : st === 'mus' ? 1 : 0) * FS;
    const want = (x, y, z) => {
      const u = (x + 0.5 - CX) / rx, v = (y + 0.5 - hyc) / ry, w = (z + 0.5 - czb) / rzb, ax = Math.abs(x + 0.5 - CX);
      if (ax < 5.6 * FS * sw && z >= lz - 2.5 * FS && z <= lz + 1.6 * FS && v > 0.3) return false;                       // intorno alla bocca restano le labbra
      if (st === 'beard' || st === 'stubble') { if (!(w < -0.1 - 0.15 * Math.max(0, v) && v > -0.25 && z < eyeZ + KS)) return false; return !(v > 0.3 && Math.abs(u) < 0.5 && z > lz + 2 * KS && z < eyeZ - 3 * KS); }
      if (st === 'mus') return z >= lz + 1.6 * FS && z <= lz + 3.6 * FS && Math.abs(u) < 0.5 && v > 0.2;
      return (w < -0.55 && v > 0.15 && Math.abs(u) < 0.4) || (z >= lz + 1.6 * FS && z <= lz + 3.4 * FS && Math.abs(u) < 0.42 && v > 0.2);
    };
    const zA = Math.max(0, Math.floor(czb - rzb - 2 * FS)), zB = Math.min(NZ - 1, Math.ceil(eyeZ + 3 * FS)), yA = Math.max(0, Math.floor(hyc - ry - 6 * FS)), yB = Math.min(NY - 2, Math.ceil(hyc + ry + 8 * FS)), xA = Math.max(1, Math.floor(CX - rx - 6 * FS)), xB = Math.min(NX - 2, Math.ceil(CX + rx + 6 * FS));
    let cur = [];
    for (let z = zA; z <= zB; z++) for (let y = yA; y <= yB; y++) for (let x = xA; x <= xB; x++) if (g.has(x, y, z) && g.part[g.i(x, y, z)] === P.SKIN && want(x, y, z)) { g.part[g.i(x, y, z)] = P.BEARD; cur.push(x, y, z); }
    for (let l = 0; l < layers; l++) {
      const nxt = [];
      for (let q = 0; q < cur.length; q += 3) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const x = cur[q] + dx, y = cur[q + 1] + dy, z = cur[q + 2] + dz; if (x < 1 || y < 1 || z < 1 || x >= NX - 1 || y >= NY - 1 || z >= NZ - 1 || g.has(x, y, z) || !want(x, y, z)) continue; g.put(x, y, z, P.BEARD); nxt.push(x, y, z);
      }
      cur = nxt;
    }
  }
  // ---- capelli
  const hb = hairFromData(g, p.hair.style, { rx, ry, cx: CX, cy: hyc, top: topW }) || { z0: topW - 20, z1: topW, y0: hyc - ry, y1: hyc + ry };
  const s = V.surface(g), chin = eyeZ + (H.ch + 0.5 - H.cz) * sh;
  return { g, s, info: { fs: FS, rx, ry, rz: rzb, cz: eyeZ - FS, hy: hyc, ez: eyeZ + 0.5 * FS, lz, fm, cx: CX, chin, top: topW, hz0: hb.z0, hz1: hb.z1, hy0: hb.y0, hy1: hb.y1 } };
};

/* ------------------------------ capelli: i modelli 3D a cubetti si adattano alla testa ------------------------------ */
// ogni acconciatura è già nel riferimento della testa di prova (d.rx, d.ry, d.rz): si porta alla testa attuale (larghezza, profondità, cima) e si copre la pelle sotto i capelli
const KEEP = [P.EYEW, P.IRIS, P.PUPIL, P.BROW, P.LIP, P.NOSE], LIFT = 1.2 * KS;
function hairFromData(g, id, H) {
  const d = window.HAIRD && window.HAIRD[id]; if (!d) return null;
  const A = dec(d, 'x' + id), { rx, ry, cx, cy } = H, sx = rx / d.rx, sy = ry / d.ry, sz = (sx + sy) / 2, rz = d.rz * sz, cz = H.top - rz + LIFT;
  const x0 = Math.max(0, Math.floor(cx - d.cx * sx) - 1), x1 = Math.min(NX - 1, Math.ceil(cx + (d.nx - d.cx) * sx) + 1), y0 = Math.max(0, Math.floor(cy - d.cy * sy) - 1), y1 = Math.min(NY - 1, Math.ceil(cy + (d.ny - d.cy) * sy) + 1), z0 = Math.max(0, Math.floor(cz - d.cz * sz) - 1), z1 = Math.min(NZ - 1, Math.ceil(cz + (d.nz - d.cz) * sz) + 1);
  const bb = { z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 };
  for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = Math.floor((x + 0.5 - cx) / sx + d.cx), j = Math.floor((y + 0.5 - cy) / sy + d.cy), k = Math.floor((z + 0.5 - cz) / sz + d.cz);
    if (i < 0 || j < 0 || k < 0 || i >= d.nx || j >= d.ny || k >= d.nz || A[(k * d.ny + j) * d.nx + i] === 255) continue;
    if (g.has(x, y, z)) { const q = g.part[g.i(x, y, z)]; if (KEEP.indexOf(q) >= 0 || CG.isSuit(q)) continue; }          // i capelli lunghi non bucano la tuta né il viso
    g.put(x, y, z, P.HAIR); bb.z0 = Math.min(bb.z0, z); bb.z1 = Math.max(bb.z1, z); bb.y0 = Math.min(bb.y0, y); bb.y1 = Math.max(bb.y1, y);
  }
  // sotto i capelli non deve rimanere pelle: i cubetti della testa coperti (in linea radiale) da capelli diventano capelli
  const under = [], cc = cz;
  for (let z = Math.floor(cc - rz * 1.1); z <= Math.ceil(cc + rz * 1.3); z++) for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry * 1.3); y++) for (let x = Math.floor(cx - rx * 1.3); x <= Math.ceil(cx + rx * 1.3); x++) {
    if (!g.has(x, y, z) || g.part[g.i(x, y, z)] !== P.SKIN) continue;
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, w = (z + 0.5 - cc) / rz, r = Math.sqrt(u * u + v * v + w * w); if (r < 0.55) continue;
    const dx = u * rx / r, dy = v * ry / r, dz = w * rz / r, dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    for (let t = 1; t <= 8 * FS; t += 0.5 * FS) { const X = Math.floor(x + 0.5 + dx / dl * t), Y = Math.floor(y + 0.5 + dy / dl * t), Z = Math.floor(z + 0.5 + dz / dl * t); if (g.has(X, Y, Z) && g.part[g.i(X, Y, Z)] === P.HAIR) { under.push(g.i(x, y, z)); break; } }
  }
  for (const i of under) g.part[i] = P.HAIR;
  return bb;
}

/* ------------------------------ colori delle parti non tuta ------------------------------ */
// sfumature: i capelli e i peli hanno un riflesso sulla cima che si spegne verso il basso, il dietro più scuro e ciocche a striature; la pelle è più chiara sulla fronte,
// con un velo di rosa sulle guance e un'ombra sotto il mento che scende sul collo. ctx = { x, y, z (cubetto), k (info del pilota) }
const nz3 = (x, y, z) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) % 1024 / 1024;
function hairGrad(c0, G, x, y, z, k, beard) {
  if (!k || !(G > 0)) return c0;
  const f = k.fs || 1; let t;
  if (beard) t = 0.45 + 0.18 * Math.max(-1, Math.min(1, (k.lz - z) / (8 * f)));
  else t = 0.12 + 0.55 * Math.exp(-(k.hz1 - z) / (20 * f)) + 0.3 * (y - k.hy0) / Math.max(1, k.hy1 - k.hy0);
  const sx = (beard ? 1 : 0.5) / f, n = nz3(Math.floor(x * sx), Math.floor(y * sx), Math.floor(z * sx * (beard ? 1 : 0.5)));
  let s = t + (n - 0.5) * 0.6; s = Math.max(0, Math.min(1, 0.5 + (s - 0.5) * 1.8 * G));
  const L = lum(c0) / 255, lo = V.mix(c0, [0, 0, 0], 0.45), hi = V.mix(c0, [255, 232, 205], 0.32 + 0.16 * (1 - L));
  return s < 0.5 ? V.mix(lo, c0, s * 2) : V.mix(c0, hi, (s - 0.5) * 2);
}
CG.partRGB = function (part, p, out, x, y, z, k) {
  const sk = CG.skinRGB(p), L = lum(sk), G = p.hair.grad == null ? 0.6 : p.hair.grad; let c;
  switch (part) {
    case P.SKIN: case P.NECK: case P.EAR: case P.NOSE: {
      c = part === P.NOSE ? V.mix(sk, [120, 60, 40], 0.06) : part === P.EAR ? V.mix(sk, [200, 90, 80], 0.08) : sk;
      if (k && x != null) {
        const q = k.fs || 1, dz = (z + 0.5 - k.ez) / q, ax = Math.abs(x + 0.5 - k.cx) / q; let f = 1;
        if (z + 0.5 < k.chin) f *= 1 - 0.46 * Math.exp((z + 0.5 - k.chin) / (5 * q));       // ombra sotto il mento, sul collo
        if (dz > 0) f *= 1 + 0.07 * Math.min(1, dz / 10);                                   // fronte più luminosa
        if (dz > 0.5 && dz < 1.8 && ax > 1.2 && ax < 6.5) f *= 0.9;                          // incavo sopra gli occhi
        c = [c[0] * f, c[1] * f, c[2] * f];
        if (dz < -1 && dz > -6 && ax > 4 && ax < 9) c = V.mix(c, [215, 95, 95], 0.07 * G / 0.6);     // guance
      }
      break;
    }
    case P.EYEW: c = [241, 238, 230]; break;
    case P.IRIS: c = V.hex2rgb(p.eye); break;
    case P.PUPIL: c = [18, 16, 16]; break;
    case P.BROW: c = V.mix(V.hex2rgb(p.hair.color), [14, 10, 8], 0.25); break;
    case P.LIP: c = L > 170 ? V.mix(sk, [190, 90, 100], 0.38) : L > 110 ? V.mix(sk, [150, 70, 70], 0.4) : V.mix(sk, [100, 45, 50], 0.42); break;
    case P.HAIR: c = hairGrad(V.hex2rgb(p.hair.color), G, x, y, z, k, false); break;
    case P.BEARD: c = hairGrad(V.hex2rgb(p.beard.color), G, x, y, z, k, true); break;
    default: c = [128, 128, 128];
  }
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return out;
};

/* ------------------------------ tuta: template (zone → colore) ------------------------------ */
// colori della tuta: c = [primario, secondario, accento, bordo/ finiture]; ogni template decide per ogni cubetto quale colore (indice 0-3, o un miscuglio) usare
const zoneDefault = z => ({ 20: 0, 21: 1, 22: 0, 23: 1, 24: 0, 25: 3, 26: 3, 27: 2, 28: 2 }[z]);
CG.SUIT_TEMPLATES = [
  { id: 'classic',  name: 'Classic',        f: (z, x, y, zz, a) => zoneDefault(z) },
  { id: 'solid',    name: 'Solid',     f: (z) => ({ 25: 3, 26: 3, 27: 2, 28: 2 }[z] ?? 0) },
  { id: 'twotone',  name: 'Two-tone',        f: (z, x, y, zz) => z === 24 || z === 28 ? (z === 28 ? 2 : 1) : z === 27 ? 2 : (z === 25 || z === 26) ? 3 : 0 },
  { id: 'shstripe', name: 'Shoulders & stripes',  f: (z, x, y, zz) => z === 21 ? 1 : z === 22 && (zz % 8 < 2) ? 2 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'sides',    name: 'Side panels', f: (z, x, y, zz, a) => z === 23 || (z === 24 && Math.abs(x + 0.5 - 22) > 7.0 && Math.abs(x + 0.5 - 22) < 11) ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'center',   name: 'Center band',  f: (z, x, y, zz) => (z === 20 || z === 24) && Math.abs(x + 0.5 - 22) < 1.8 && (z === 20 || zz < 46) ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'chevron',  name: 'Chevron',         f: (z, x, y, zz) => z === 20 && Math.abs(Math.abs(x + 0.5 - 22) * 0.9 + (zz - 62)) % 7 < 2 && zz > 54 ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'hoops',    name: 'Hoops',          f: (z, x, y, zz) => (z === 22 || z === 24) && zz % 9 < 2 ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'sash',     name: 'Diagonal sash', f: (z, x, y, zz) => z === 20 && Math.abs((x + 0.5 - 22) * 1.1 + (zz - 64) * 0.9) < 2.4 ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'block',    name: 'Half & half',     f: (z, x, y, zz) => (z === 20 || z === 21 || z === 22 || z === 23) ? 0 : (z === 24 ? 1 : zoneDefault(z)) },
  { id: 'racing',   name: 'Leg stripes', f: (z, x, y, zz) => z === 24 && (Math.abs(x + 0.5 - 22) > 9.8 || Math.abs(x + 0.5 - 22) < 1.4) ? 1 : zoneDefault(z) === 1 ? 0 : zoneDefault(z) },
  { id: 'fade',     name: 'Fade',         f: (z, x, y, zz) => (z === 25 || z === 26) ? 3 : z === 27 || z === 28 ? 2 : -(zz / 90) }
];
// colore del template per il cubetto (zona z, coordinate x,y,zz): rgb 0..255
CG.suitBase = function (tpl, cols, z, x, y, zz, out) {
  x = (x + 0.5 - CX) / CG.PK + 21.5; zz = zz / CG.PK;                  // i template sono scritti per il pilota vecchio (centro x=22, altezza 104)
  const T = CG.SUIT_TEMPLATES.find(t => t.id === tpl) || CG.SUIT_TEMPLATES[0], r = T.f(z, x, y, zz), C = cols.map(V.hex2rgb);
  let c; if (r < 0) c = V.mix(C[0], C[1], clamp(-r * 1.15, 0, 1)); else c = C[r] || C[0];
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return out;
};

/* ------------------------------ casco ------------------------------ */
// Il casco è quello di Andrea Kimi Antonelli (modello 3D, 2026) convertito in cubetti con tools/helmet_pipeline/ (helmetdata.js): ~150.000 cubetti visibili da 0,25 mm-modello, circa
// 4,4 volte più fitti del casco di prima, così le curve del guscio restano morbide e si può disegnare a mano libera nei dettagli. Il guscio è una pelle di 2 cubetti: fuori le zone
// (Top, Sides, Brow, Chin, Back), il bordo (Trim), le piastre del perno della visiera (Plates), l'ala dietro (Spoiler), i tappini (Ear plugs), prese d'aria e bulloni; dentro la
// fodera (Lining, scura). La VISIERA non è di cubetti: è una superficie liscia (griglia di punti angolo × altezza, presa dalla visiera vera) che custom.js disegna in trasparenza.
// Griglia: x = laterale (simmetrica), y = avanti, z = alto.
const HELMD = window.HELMD, HX = HELMD ? HELMD.nx : 34, HY = HELMD ? HELMD.ny : 50, HZ = HELMD ? HELMD.nz : 38, HCX = HX / 2;
CG.HGRID = { HX, HY, HZ, HCX };
CG.HELMET_OK = !!HELMD;
const YO = 5;                                                          // i template sono scritti per il casco vecchio (34 × 50 × 38, guscio da y=5): si convertono le coordinate
const OKX = 32.8 / HX, OKY = 44.4 / HY, OKZ = 37.9 / HZ;
CG.HK = HELMD ? (HX / 32.8 + HY / 44.4 + HZ / 37.9) / 3 : 1;           // cubetti di oggi per un cubetto di prima: pennello e adesivi crescono in proporzione
CG.visorGrid = () => HELMD && HELMD.vis ? HELMD.vis : null;            // {na, nr, p:[x,y,z]*10 per nodo (angolo i, riga j), th: angolo massimo}
CG.buildHelmet = function () {
  const g = new V.Grid(HX, HY, HZ), a = dec({ data: HELMD.d, nx: HX, ny: HY, nz: HZ });
  for (let k = 0; k < a.length; k++) if (a[k] !== 255) { g.occ[k] = 1; g.part[k] = a[k]; }
  return { g, s: V.surface(g) };
};
// template di serie: f(zona, x, y, z) → indice colore (0,1,2) oppure numero negativo (sfumatura fra colore 0 e 1). Le zone speciali seguono sempre lo stesso schema:
// battuta/cornice = colore 2, placche = 2, spoiler = 1, tappini = 2. Coordinate nel sistema del casco vecchio, ma continue: x laterale (centro 17), y avanti (guscio da 5 a 49), z alto (0..38):
// le linee sono funzioni continue, quindi sul casco fitto vengono curve morbide e non gradini.
const SP = z => z === 45 || z === 47 || z === 49 || z === 52 ? 2 : z === 48 ? 1 : -1, cxl = x => Math.abs(x + 0.5 - 17);
CG.HELMET_TEMPLATES = [
  { id: 'solid',   name: 'Solid',        f: z => SP(z) >= 0 ? SP(z) : 0 },
  { id: 'center',  name: 'Center stripe', f: (z, x) => SP(z) >= 0 ? SP(z) : cxl(x) < 2.1 ? 1 : 0 },
  { id: 'twin',    name: 'Twin stripes', f: (z, x) => SP(z) >= 0 ? SP(z) : (cxl(x) > 1.5 && cxl(x) < 3.6) ? 1 : 0 },
  { id: 'wave',    name: 'Side wave',    f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (cxl(x) > 6 && Math.abs(zz - (13 + 0.42 * (y - 25 - YO) + 2 * Math.sin((y - YO) * 0.22))) < 2.6) ? 1 : 0 },
  { id: 'half',    name: 'Half & half',  f: (z, x) => SP(z) >= 0 ? SP(z) : x + 0.5 < 17 ? 1 : 0 },
  { id: 'cap',     name: 'Top cap',      f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : zz > 26.5 ? 1 : 0 },
  { id: 'chevron', name: 'Chevron',      f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : Math.abs(cxl(x) * 0.9 - (y - YO - 22) * 0.8 - (zz - 20) * 0.25 + 6) < 2.0 ? 1 : 0 },
  { id: 'arrow',   name: 'Arrow',        f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (zz > 20 && zz < 31 && Math.abs(zz - 25.5) < 5.2 - Math.max(0, (22 - (y - YO))) * 0.42 && (y - YO) > 5 && cxl(x) > 1.6) ? 1 : 0 },
  { id: 'checker', name: 'Checker band', f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (zz > 11 && zz < 17.6 && ((Math.floor(x / 2) + Math.floor(y / 2)) & 1)) ? 1 : 0 },
  { id: 'diag',    name: 'Diagonal',     f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (zz - 20) + (y - YO - 25) * 0.7 > 0 ? 1 : 0 },
  { id: 'dots',    name: 'Dots',         f: (z, x, y, zz) => { if (SP(z) >= 0) return SP(z); const m = (v, p) => (((v % p) + p) % p) - p / 2, r2 = 1.1 * 1.1; return (m(x, 5) ** 2 + (m(zz, 5)) ** 2 < r2 || (m(y, 5) ** 2 + m(zz + 2.5, 5) ** 2 < r2 && Math.floor(x) % 2 === 0)) ? 1 : 0; } },
  { id: 'hoops',   name: 'Hoops',        f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (zz > 4 && (zz % 8 < 3)) ? 1 : 0 },
  { id: 'wing',    name: 'Wing sweep',   f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : (cxl(x) > 7 && zz > 9 + (y - YO) * 0.3 && zz < 14 + (y - YO) * 0.45) ? 1 : 0 },
  { id: 'fade',    name: 'Fade',         f: (z, x, y, zz) => SP(z) >= 0 ? SP(z) : -clamp((zz - 4) / 30, 0, 1) }
];
// colore di partenza di una zona (quando il giocatore non ne ha scelto uno): serve alle tessere dei colori
CG.helmetZoneAuto = (cols, z) => z === P.H_VENT ? '#16181c' : cols[SP(z) >= 0 ? SP(z) : 0];
CG.helmetBase = function (tpl, cols, z, x, y, zz, out) {
  if (z === P.H_IN) { out[0] = 16; out[1] = 16; out[2] = 20; return out; }
  if (z === P.H_VENT) { out[0] = 22; out[1] = 24; out[2] = 28; return out; }                     // fessure e prese: nere
  if (z === P.H_BOLT) { out[0] = 168; out[1] = 174; out[2] = 184; return out; }                  // bulloni e perni: metallo
  x = 17 + (x + 0.5 - HCX) * OKX - 0.5; y = YO + (y + 0.5) * OKY; zz = (zz + 0.5) * OKZ;          // dal casco fitto al sistema del casco vecchio
  const T = CG.HELMET_TEMPLATES.find(t => t.id === tpl) || CG.HELMET_TEMPLATES[0], r = T.f(z, x, y, zz), C = cols.map(V.hex2rgb);
  let c; if (r < 0) c = V.mix(C[0], C[1], clamp(-r, 0, 1)); else c = C[r] || C[0];
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return out;
};

/* ------------------------------ atlanti: configurazioni della rete 2D ------------------------------ */
// normali morbide di una superficie a cubetti (s.nrm): per la rete 2D del casco e per l'ombreggiatura di casco e auto
CG.softNormals = function (s) {
  if (!s.nrm) {
    // occupazione sfocata (media scorrevole 7×7×7, un asse alla volta) e poi differenze centrali: normale morbida e veloce anche sulla griglia fitta
    const { nx, ny, nz, occ } = s.g, R = 3, N = s.nrm = new Float32Array(s.n * 3), L = occ.length; let A = new Uint16Array(L), B = new Uint16Array(L); for (let k = 0; k < L; k++) A[k] = occ[k];
    const blur = (n, st, n1, s1, n2, s2) => { for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { const o = i * s1 + j * s2; let sum = 0; for (let k = 0; k < Math.min(R, n); k++) sum += A[o + k * st];
      for (let k = 0; k < n; k++) { if (k + R < n) sum += A[o + (k + R) * st]; if (k - R - 1 >= 0) sum -= A[o + (k - R - 1) * st]; B[o + k * st] = sum; } } const t = A; A = B; B = t; };
    blur(nx, 1, nz, nx * ny, ny, nx); blur(ny, nx, nz, nx * ny, nx, 1); blur(nz, nx * ny, ny, nx, nx, 1);
    const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : A[(z * ny + y) * nx + x];
    for (let i = 0; i < s.n; i++) {
      const x = s.X[i], y = s.Y[i], z = s.Z[i], ax = at(x - 2, y, z) - at(x + 2, y, z), ay = at(x, y - 2, z) - at(x, y + 2, z), az = at(x, y, z - 2) - at(x, y, z + 2), l = Math.hypot(ax, ay, az) || 1;
      N[i * 3] = ax / l; N[i * 3 + 1] = ay / l; N[i * 3 + 2] = az / l;
    }
  }
  return s.nrm;
};
CG.helmetAtlasCfg = function (s) {
  const b = s.box, W = b.x1 - b.x0, D = b.y1 - b.y0, H = b.z1 - b.z0;
  // Sul casco fitto e liscio un cubetto di una pendenza ha due o tre facce scoperte: se andasse sempre nella prima faccia in ordine fisso, nella rete 2D i fianchi si riempirebbero di righe
  // prese dal davanti e dal dietro. Per questo ogni cubetto va nella faccia più rivolta verso la sua normale (gradiente dell'occupazione sfocata su 7×7×7, calcolato una volta sola; serve anche all'ombreggiatura).
  CG.softNormals(s);
  const FD = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], tmp = [0, 0, 0, 0, 0, 0], sc = [0, 0, 0, 0, 0, 0], PR = [2, 3, 0, 1, 4, 5];
  const order = i => {
    const nx = s.nrm[i * 3], ny = s.nrm[i * 3 + 1], nz = s.nrm[i * 3 + 2]; let n = 0;
    for (const f of PR) { if (!(s.E[i] & (1 << f))) continue; const d = FD[f]; sc[f] = d[0] * nx + d[1] * ny + d[2] * nz; let k = n++; while (k > 0 && sc[tmp[k - 1]] < sc[f] - 1e-6) { tmp[k] = tmp[k - 1]; k--; } tmp[k] = f; }
    tmp.length = n; return tmp;
  };
  return { prio: [2, 3, 0, 1, 4, 5], layout: { 0: [0, D], 2: [D, D], 1: [D + W, D], 3: [D + W + D, D], 4: [D, 0], 5: [D, D + H] }, mirror: 'x', include: i => CG.HELMET_PARTS.includes(s.P[i]), order };
};
CG.suitAtlasCfg = function (s) {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, z0 = 1e9, z1 = -1;
  for (let i = 0; i < s.n; i++) if (CG.isSuit(s.P[i])) { x0 = Math.min(x0, s.X[i]); x1 = Math.max(x1, s.X[i]); y0 = Math.min(y0, s.Y[i]); y1 = Math.max(y1, s.Y[i]); z0 = Math.min(z0, s.Z[i]); z1 = Math.max(z1, s.Z[i]); }
  const box = { x0, y0, z0, x1: x1 + 1, y1: y1 + 1, z1: z1 + 1 }, W = box.x1 - box.x0, D = box.y1 - box.y0;
  return { prio: [2, 3, 0, 1, 4, 5], box, layout: { 2: [0, 0], 3: [W, 0], 0: [2 * W, 0], 1: [2 * W + D, 0], 4: [2 * W + 2 * D, 0], 5: [2 * W + 2 * D, D] }, dims: { 4: [W, D], 5: [W, D] }, mirror: 'x', include: i => CG.isSuit(s.P[i]), labels: { 2: 'FRONT', 3: 'BACK', 0: 'RIGHT', 1: 'LEFT', 4: 'TOP', 5: 'BOTTOM' } };
};
CG.helmetLabels = { 2: 'FRONT', 3: 'BACK', 0: 'RIGHT', 1: 'LEFT', 4: 'TOP', 5: 'CHIN' };
})();
