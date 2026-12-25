/* =====================================================================
   env_monza.js — Autodromo Nazionale Monza: cosa c'è attorno alla pista e dove (misure in metri, fonti in tools/env/MONZA.md).
   «stimato» = la fonte dà la posizione ma non la misura. Fattore di riduzione della pista: 1 : 1 (5.793 m veri).
   ===================================================================== */
(function () {
'use strict';
const U = 6.207, D2 = Math.PI / 180, LON0 = 9.281223, LAT0 = 45.618975;      // unità per metro · punto geografico del traguardo
const RED = '#c8393f', CROWD = ['#c8393f', '#c8393f', '#d14a42', '#b92f3a', '#c8393f', '#e0594a', '#f0e9dc', '#f0e9dc', '#e6b93f', '#e6b93f', '#38436b', '#3f7f86', '#e58a3a', '#5b6f8f', '#8f7ac0', '#4d6b4a'];
/* tribune: [numero, nome, lato (-1 esterno a sinistra, +1 interno a destra), inizio m, lunghezza m, file, coperta]
   posizione: guide delle tribune · lunghezza e file: stimate dai posti (12,2 posti per metro = Tribuna Garden 833 posti / 68,5 m) e dallo spazio disponibile */
const STANDS = [
  ['30', 'TRAGUARDO', -1, -470, 60, 8, 0], ['29', 'TRAGUARDO', -1, -400, 60, 8, 0], ['26C', 'LATERALE DESTRA', -1, -325, 72, 16, 1], ['26B', 'LATERALE DESTRA', -1, -245, 72, 16, 1], ['26A', 'LATERALE DESTRA', -1, -165, 80, 16, 1],
  ['1', 'CENTRALE', -1, -70, 150, 22, 1], ['4', 'LATERALE SINISTRA', -1, 95, 90, 16, 1], ['2', 'TRAGUARDO', -1, 200, 70, 8, 0], ['5', 'PISCINA', -1, 330, 100, 14, 0],
  ['G', 'GARDEN', 1, 300, 68.5, 6, 0], ['6A', 'ALTA VELOCITA', 1, 440, 55, 11, 0], ['6B', 'ALTA VELOCITA', 1, 502, 45, 11, 0], ['6C', 'ALTA VELOCITA', 1, 554, 45, 11, 0],
  ['8A', 'PRIMA VARIANTE', -1, 530, 72, 13, 0], ['8B', 'PRIMA VARIANTE', -1, 608, 60, 13, 0], ['7', 'BIASSONO', -1, 1010, 70, 10, 0],
  ['9', 'SECONDA VARIANTE', 1, 1752, 72, 12, 0], ['33', 'SECONDA VARIANTE', -1, 1765, 64, 12, 0], ['10', 'ROGGIA', 1, 1912, 60, 12, 0],
  ['34', 'LESMO 1', -1, 2185, 84, 12, 0], ['10B', 'LESMO 2', 1, 2492, 46, 8, 0], ['11', 'SERRAGLIO', 1, 3120, 60, 8, 0],
  ['13', 'ASCARI', 1, 3530, 50, 12, 0], ['12', 'ASCARI 3', 1, 3584, 46, 12, 0], ['17A', 'ASCARI ESTERNA', -1, 3632, 52, 12, 0], ['17B', 'ASCARI ESTERNA', -1, 3690, 52, 12, 0], ['16', 'ASCARI', 1, 3866, 60, 12, 0],
  ['18', 'USCITA ASCARI', -1, 3905, 60, 12, 1], ['19', 'USCITA ASCARI', -1, 3972, 60, 12, 1], ['20', 'USCITA ASCARI', -1, 4039, 60, 12, 0],
  ['21E', 'LATERALE PARABOLICA', -1, 4480, 56, 12, 0], ['21D', 'LATERALE PARABOLICA', -1, 4543, 56, 12, 0], ['21C', 'LATERALE PARABOLICA', -1, 4606, 56, 12, 0], ['21B', 'LATERALE PARABOLICA', -1, 4669, 56, 12, 0], ['21A', 'LATERALE PARABOLICA', -1, 4732, 56, 12, 0],
  ['22', 'PARABOLICA', -1, 4808, 84, 16, 1], ['GF', 'INTERNO PARABOLICA', 1, 4690, 90, 8, 0], ['23A', 'PARABOLICA INTERNA', 1, 5060, 48, 13, 0], ['23B', 'PARABOLICA INTERNA', 1, 5114, 48, 13, 0], ['24', 'VEDANO', -1, 5080, 90, 14, 1]
];
// boschi: [da m, a m, lato, densità 0..1, specie] — querco-carpineti, robinieti e quercia rossa (Sherwood, parcomonza.org); Lesmo «nel fitto della vegetazione» (monzanet.it); la distribuzione metro per metro è stimata
const QC = ['farnia', 'farnia', 'farnia', 'carpino', 'carpino', 'nocciolo', 'rossa'], RO = ['robinia', 'robinia', 'robinia', 'farnia', 'carpino', 'nocciolo'], QR = ['rossa', 'rossa', 'rossa', 'farnia', 'robinia'], PI = ['pino', 'pino', 'pino', 'pino', 'farnia'], FI = ['carpino', 'farnia'];
const WOODS = [[-560, 530, -1, 0.62, RO, 230], [-520, 430, 1, 0.10, FI, 330], [430, 700, 1, 0.5, RO, 0], [530, 860, -1, 0.75, QR, 0], [700, 1700, 1, 0.80, QC, 0], [860, 1700, -1, 0.92, QC, 0], [1700, 2100, -1, 0.85, RO, 0], [1700, 2100, 1, 0.62, QC, 0], [2100, 2700, -1, 1, QC, 0], [2100, 2700, 1, 0.92, QC, 0], [2700, 3400, -1, 0.88, RO, 0], [2700, 3400, 1, 0.80, QC, 0], [3400, 3900, -1, 0.70, QC, 0], [3400, 3900, 1, 0.45, QC, 0], [3900, 4480, -1, 0.70, RO, 0], [3900, 4400, 1, 0.45, QR, 0], [4480, 4800, -1, 0.55, PI, 150], [4400, 4820, 1, 0.22, FI, 160], [4800, 5240, -1, 0.72, RO, 90], [4820, 5240, 1, 0.06, FI, 120]];
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

Env.scenes[15] = { build(B, o) {
  const { TR, PIT, HALF, KERB, RUNOFF, D_BAR, TEAMS } = o, { C, N, ANG, ds, KAP, wallD } = TR, R = rng(1922), LM = TR.len / U, A = Env.A(), K = Env.K;
  const ix = m => ((Math.round(m * U / ds) % N) + N) % N, sOf = i => { const m = i * ds / U; return m > LM - 560 ? m - LM : m; };
  const at = (i, l) => [C[i].x - Math.sin(ANG[i]) * l, C[i].y + Math.cos(ANG[i]) * l], geo = (lon, lat) => [C[0].x + (lon - LON0) * Math.cos(LAT0 * D2) * 111320 * U, C[0].y - (lat - LAT0) * 111132 * U];
  // distanza dalla mezzeria (griglia)
  const GC = 160, gr = new Map(), gk = (a, b) => a * 65536 + b; for (let i = 0; i < N; i++) { const k = gk(Math.floor(C[i].x / GC), Math.floor(C[i].y / GC)); let a = gr.get(k); if (!a) gr.set(k, a = []); a.push(i); }
  const near = (x, y, r) => { let b = 1e9, bi = -1; const cx = Math.floor(x / GC), cy = Math.floor(y / GC), n = Math.ceil(r / GC); for (let a = cx - n; a <= cx + n; a++) for (let c = cy - n; c <= cy + n; c++) { const l = gr.get(gk(a, c)); if (l) for (const i of l) { const d = (C[i].x - x) ** 2 + (C[i].y - y) ** 2; if (d < b) { b = d; bi = i; } } } return [Math.sqrt(b), bi]; };
  const occ = [], busy = (x, y, r) => occ.some(q => { const dx = x - q[0], dy = y - q[1], u = dx * q[4] + dy * q[5], v = -dx * q[5] + dy * q[4]; return Math.abs(u) < q[2] + r && Math.abs(v) < q[3] + r; }), take = (x, y, w, d, a) => occ.push([x, y, w / 2, d / 2, Math.cos(a), Math.sin(a)]);
  const BD = TR.bounds, mask = { x: BD.minx - 760, y: BD.miny - 760, q: 16 }; mask.w = Math.ceil((BD.maxx - BD.minx + 1520) / 16); mask.h = Math.ceil((BD.maxy - BD.miny + 1520) / 16); mask.d = new Uint8Array(mask.w * mask.h * 4); mask.b = [mask.x, mask.y, mask.w * 16, mask.h * 16];
  const paint = (x, y, r, ch, v) => { const a = (x - mask.x) / 16 - 0.5, b = (y - mask.y) / 16 - 0.5, q = Math.ceil(r / 16) + 1; for (let i = Math.floor(a) - q; i <= a + q; i++) for (let j = Math.floor(b) - q; j <= b + q; j++) { if (i < 0 || j < 0 || i >= mask.w || j >= mask.h) continue; const d = Math.hypot(i - a, j - b) * 16, k = (j * mask.w + i) * 4 + ch, w = v * Math.max(0, Math.min(1, (r - d) / 16 + 0.5)); if (mask.d[k] < w) mask.d[k] = w; } };
  const clearOf = (x, y, m) => near(x, y, m + GC)[0] > m;

  /* ---- 1. barriere: guard-rail, reti dove c'è pubblico, gomme all'esterno delle curve ---- */
  const gravel = [new Float32Array(N), new Float32Array(N)], painted = [new Float32Array(N), new Float32Array(N)], rub = new Float32Array(N), gap = (i, sd) => TR.noBar[i] || (PIT && sd === PIT.side && PIT.gap[i]);
  for (let i = 0; i < N; i++) { let k = 0; for (let j = 0; j < 26; j++) k = Math.max(k, Math.abs(KAP[(i - j * 1 + N) % N])); const kk = KAP[i]; let tot = 0; for (let j = -14; j <= 14; j++) tot += KAP[(i + j + N) % N]; rub[i] = Math.max(-TR.hw[i] * 0.55, Math.min(TR.hw[i] * 0.55, tot / 29 * TR.hw[i] * 520)); void kk; }
  // via di fuga in ghiaia: Lesmo, Ascari e Parabolica sul lato esterno; asfalto dipinto alle due varianti
  const span = (a, b, sd, arr) => { for (let m = a; m <= b; m += ds / U) arr[sd < 0 ? 0 : 1][ix(m)] = 1; };
  [[2185, 2420, -1], [2540, 2720, -1], [3635, 3705, 1], [3712, 3900, -1], [4805, 5200, -1], [880, 1300, -1]].forEach(q => span(q[0], q[1], q[2], gravel)); [[600, 690, -1], [650, 790, 1], [1828, 1880, 1], [1866, 1960, -1]].forEach(q => span(q[0], q[1], q[2], painted));
  const standAt = [new Uint8Array(N), new Uint8Array(N)]; for (const t of STANDS) for (let m = t[3] - 6; m <= t[3] + t[4] + 6; m += 1) standAt[t[2] < 0 ? 0 : 1][ix(m)] = 1;
  // all'interno delle curve strette la linea parallela farebbe un cappio: si tengono solo i punti alla distanza giusta e si uniscono tra loro
  for (const sd of [-1, 1]) { const keep = i => { const w = wallD[i], p = at(i, sd * w); return near(p[0], p[1], w + 40)[0] > w - 2.5; }, ks = []; for (let i = 0; i < N; i += 2) if (keep(i)) ks.push(i); for (let k = 0; k < ks.length; k++) {
    const i = ks[k], j = ks[(k + 1) % ks.length]; { const p = at(i, sd * wallD[i]), q = at(j, sd * wallD[j]); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 70) continue; } if (gap(i, sd) || gap(j, sd) || gap((i + 1) % N, sd)) continue; const w = wallD[i], w2 = wallD[j], a = at(i, sd * w), b = at(j, sd * w2), c = at(i, sd * (w + 3.5)), d = at(j, sd * (w2 + 3.5)), u = i * ds, q = sd > 0 ? [a, b, c, d] : [b, a, d, c];
    B.wall(q[1], q[0], 0, 6.5, '#b9b7c0', 7, 0, u); B.wall(q[2], q[3], 0, 6.5, '#a5a2ad', 7, 0, u); B.quad([[...a, 6.5], [...b, 6.5], [...d, 6.5], [...c, 6.5]], [0, 0, 1], '#e9e4dc', 0);
    if (Math.abs(KAP[i]) > 0.0016 && KAP[i] * sd < 0 && w > TR.hw[i] + KERB + RUNOFF + 10) { const e = at(i, sd * (w - 6)), f = at(j, sd * (w2 - 6)), g = sd > 0 ? [e, f] : [f, e]; B.wall(g[1], g[0], 0, 6, RED, 3, 0, u); B.quad([[...e, 6], [...f, 6], [...b, 6], [...a, 6]], [0, 0, 1], '#3a3644', 3, [[u, 0], [u + 20, 0], [u + 20, 6], [u, 6]]); }
    if (standAt[sd < 0 ? 0 : 1][i]) { const e = at(i, sd * (w + 5)), f = at(j, sd * (w2 + 5)); B.wall(e, f, 4, 24, '#9a98a4', 4, 0, u); }
  } }

  /* ---- 2. tribune: gradoni veri (0,80 m di pedata, 0,42 di alzata), pubblico su ogni gradone, coperture ---- */
  const seat = 0.5 * U, dep = 0.8 * U, rise = 0.42 * U, info = []; let sid = 0;
  const FL = ['#c8393f', '#f0e9dc', '#e6b93f'];
  for (const [num, name, sd, s0, L, rows, roof] of STANDS) {
    const nC = Math.max(2, Math.round(L / 15)), cl = L / nC, Dp = rows * dep; let placed = 0; sid++;
    for (let c = 0; c < nC; c++) {
      const m = s0 + (c + 0.5) * cl, i = ix(m), a = ANG[i], w = cl * U + (Math.abs(KAP[i]) > 0.0006 ? 6 : 0.4), base = Math.min(wallD[i], D_BAR) + 15, nx = -Math.sin(a) * sd, ny = Math.cos(a) * sd, tx = Math.cos(a), ty = Math.sin(a), pt = (u, v) => [C[i].x + nx * (base + v) + tx * u, C[i].y + ny * (base + v) + ty * u];
      const mid = pt(0, Dp / 2); if ([[-w / 2, 0], [w / 2, 0], [-w / 2, Dp], [w / 2, Dp], [0, Dp]].some(q => { const p = pt(...q), k = near(p[0], p[1], 400); return k[0] < D_BAR + 8; }) || busy(mid[0], mid[1], 4)) continue;
      placed++; const steps = '#b8b3b6', face = [-nx, -ny, 0], front = ny > 0.05 ? 1 : 0;       // front: il pubblico guarda lontano dalla camera
      for (let r = 0; r < rows; r++) { const z = 9 + r * rise, v0 = r * dep, v1 = v0 + dep, p = [pt(-w / 2, v0), pt(w / 2, v0), pt(w / 2, v1), pt(-w / 2, v1)];
        B.quad([[...p[0], z - (r ? rise : 9)], [...p[1], z - (r ? rise : 9)], [...p[1], z], [...p[0], z]], face, r ? '#8f8a94' : '#d8d2cc', 0); B.quad(p.map(q => [...q, z]), [0, 0, 1], r % 2 ? steps : '#aaa5ab', 2, [[0, 0], [w, 0], [w, dep], [0, dep]]);
        for (let u = -w / 2 + 2; u < w / 2 - 2; u += seat) { if (Math.abs(((u + w / 2) % (w / 1)) - w / 2) < 4 || R() < 0.09) continue; const q = pt(u + (R() - 0.5) * 0.8, v0 + dep * 0.62); B.fan(q[0], q[1], z, front, (c + (u + w / 2) / w) / nC, sid, R(), CROWD[Math.floor(R() * CROWD.length)]); } }
      const top = 9 + rows * rise, bw = [pt(-w / 2, Dp), pt(w / 2, Dp)], sw = [pt(-w / 2, 0), pt(w / 2, 0)];
      B.wall(...(sd > 0 ? [bw[1], bw[0]] : [bw[0], bw[1]]), 0, top + 6, '#8d8792', 1); for (const e of [0, 1]) if ((e ? c === nC - 1 : c === 0)) { const g = [[...sw[e], 0], [...bw[e], 0], [...bw[e], top], [...sw[e], 9]]; B.quad(g, [tx * (e ? 1 : -1), ty * (e ? 1 : -1), 0], '#a39da5', 0); }
      B.wall(...(sd > 0 ? [sw[0], sw[1]] : [sw[1], sw[0]]), 9, 13, '#efe9e0', 0);
      if (roof) { const z = top + 4.6 * U, f = Dp * 0.52, p = [pt(-w / 2 - 0.5, f), pt(w / 2 + 0.5, f), pt(w / 2 + 0.5, Dp + 6), pt(-w / 2 - 0.5, Dp + 6)]; B.quad(p.map((q, k) => [...q, z + (k < 2 ? 3 : 0)]), [nx * 0.12, ny * 0.12, 1], '#b3adb3', 2, [[0, 0], [w, 0], [w, Dp / 2], [0, Dp / 2]]); B.wall(p[0], p[1], z - 3, z + 3, c % 2 ? RED : '#efe9e0', 0); B.wall(p[1], p[0], z - 3, z + 3, c % 2 ? RED : '#efe9e0', 0);
        for (const u of [-w / 2 + 2, w / 2 - 2]) { const q = pt(u, Dp + 2); B.box(q[0], q[1], a, 2.4, 2.4, 0, z, '#6f6a78', '#6f6a78'); } }
      else if (c % 2 === 0) { const q = pt(0, Dp + 1), z = top + 4 * U; B.box(q[0], q[1], a, 1.2, 1.2, top, z, '#cfcac8', '#efe9e0'); B.quad([[q[0], q[1], z - 9], [q[0] + 15, q[1], z - 9], [q[0] + 15, q[1], z], [q[0], q[1], z]], [0, 1, 0.3], c % 4 ? '#c8393f' : FL[c % 3], 8, [[0, 9], [15, 9], [15, 0], [0, 0]], c % 4 ? 0 : 255); }
      take(mid[0], mid[1], w, Dp + 26, a); for (let u = -w / 2; u <= w / 2; u += 12) { const q = pt(u, Dp + 26); paint(q[0], q[1], 26, 1, 220); const g = pt(u, -8); paint(g[0], g[1], 12, 1, 150); }
      if (c === (nC >> 1)) { const rf = roof ? pt(0, Dp * 0.76) : pt(0, Dp + 2), z = roof ? top + 4.6 * U + 2.4 : top + 1; let ta = a; if (Math.cos(ta) < -0.05) ta += Math.PI; if (roof) B.flat(rf[0], rf[1], ta, 84, 15, z, '#ffffff', 6, 0, B.text(num + ' ' + name, '#b3adb3', '#5b4a63', 84, 15)); else { const p = pt(0, Dp + 5), cs = Math.cos(ta), sn = Math.sin(ta), e = 32; const T = B.text(num, RED, '#ffffff', 26, 14); B.flat(p[0], p[1], ta, 26, 14, z + 6, '#ffffff', 6, 0, T); void cs; void sn; void e; } }
    }
    info.push({ num, name, sd, s0, L, rows, roof, seats: Math.round(placed * cl / 0.5 * rows * 0.98), ok: placed });
  }

  /* ---- 3. la Sopraelevata: due semicerchi di raggio 320 m, sviluppo 4.250 m → rettilinei di 1.120 m; pendenza fino all'80%, 10,43 m sul bordo esterno ---- */
  {
    const h = ANG[0], dir = [Math.cos(h), Math.sin(h)], rt = [-dir[1], dir[0]], Rr = 320 * U, north = 589 * U, LS = 1120 * U, W0 = 13 * U, cN = [C[0].x + dir[0] * north + rt[0] * Rr, C[0].y + dir[1] * north + rt[1] * Rr], cS = [cN[0] - dir[0] * LS, cN[1] - dir[1] * LS];
    // percorso: semicerchio nord (da ovest a est), rettilineo est, semicerchio sud. Il rettilineo ovest è quello dei box, in comune
    const pth = []; for (let k = 0; k <= 130; k++) { const t = k / 130 * Math.PI; pth.push([cN[0] - rt[0] * Rr * Math.cos(t) + dir[0] * Rr * Math.sin(t), cN[1] - rt[1] * Rr * Math.cos(t) + dir[1] * Rr * Math.sin(t), 1]); } for (let k = 1; k < 70; k++) pth.push([cN[0] + rt[0] * Rr - dir[0] * LS * k / 70, cN[1] + rt[1] * Rr - dir[1] * LS * k / 70, 0]); for (let k = 0; k <= 130; k++) { const t = k / 130 * Math.PI; pth.push([cS[0] + rt[0] * Rr * Math.cos(t) - dir[0] * Rr * Math.sin(t), cS[1] + rt[1] * Rr * Math.cos(t) - dir[1] * Rr * Math.sin(t), 1]); }
    const n = pth.length, prof = [[0, 0.4], [0.3, 1.6], [0.6, 4.6], [0.82, 7.6], [1, 10.43]]; let u = 0; o.oval = pth;
    const st = pth.map((p, i) => { const a = pth[Math.max(0, i - 1)], b = pth[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * -1, ny = -(b[0] - a[0]) / l, q = near(p[0], p[1], 900), m = q[1] < 0 ? -1 : sOf(q[1]); return { p, n: [nx, ny], d: q[0], m, br: m > 2950 && m < 3600 }; });
    let bk = 0; st.forEach((q, i) => { let b = 0; for (let j = Math.max(0, i - 16); j <= Math.min(n - 1, i + 16); j++) if (st[j].br && st[j].d < 40) b = Math.max(b, 1 - Math.max(0, Math.abs(j - i) - 5) / 11); q.lift = b; let f = 0; for (let j = Math.max(0, i - 7); j <= Math.min(n - 1, i + 7); j++) f += pth[j][2]; q.bank = f / 15; });
    for (let i = 0; i + 1 < n; i++) { const a = st[i], b = st[i + 1], sl = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]); u += sl; const okk = q => (q.br && q.lift > 0) || q.d > D_BAR + W0 + 26; if (!okk(a) || !okk(b)) continue; bk++;
      const P = (q, f, z) => [q.p[0] + q.n[0] * f * W0, q.p[1] + q.n[1] * f * W0, z * U * q.bank + q.lift * 5.2 * U + 0.4];
      for (let k = 0; k + 1 < prof.length; k++) { const [f0, z0] = prof[k], [f1, z1] = prof[k + 1], sl2 = (z1 - z0) / ((f1 - f0) * 13) * a.bank, q = [P(a, f0, z0), P(b, f0, z0), P(b, f1, z1), P(a, f1, z1)]; B.quad(q, [-a.n[0] * sl2, -a.n[1] * sl2, 1], k % 2 ? '#8f8889' : '#878083', 9, [[u - sl, f0 * W0], [u, f0 * W0], [u, f1 * W0], [u - sl, f1 * W0]]); }
      const e0 = P(a, 1, 10.43), e1 = P(b, 1, 10.43); if (a.bank > 0.05) { B.wall(e0, e1, 0, Math.min(e0[2], e1[2]), '#8f8790', i % 3 ? 0 : 1); B.quad([e0, e1, [e1[0] + b.n[0] * 4, e1[1] + b.n[1] * 4, e1[2] + 5], [e0[0] + a.n[0] * 4, e0[1] + a.n[1] * 4, e0[2] + 5]], [-a.n[0], -a.n[1], 0.6], '#b5adac', 7); } if (a.lift > 0.3) { const i0 = P(a, 0, 0.4), i1 = P(b, 0, 0.4); B.wall(i1, i0, Math.max(0, i0[2] - 9), i0[2], '#8a828c', 0); }
      const c = P(a, 0.55, 0); if (!(a.br && a.d < D_BAR + 60)) take(c[0], c[1], 40, W0 + 30, Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0])); }
    void bk;
  }

  /* ---- 4. box: palazzina 254 × 12,9 m, moduli da 4 m (5 per squadra), muretto, paddock ---- */
  const lamps = B.lamps;
  if (PIT && PIT.ub) {
    const sd = PIT.side, ga0 = PIT.garage0, ga1 = PIT.garage1, Dg = ga1 - ga0, sp = PIT.spacing, uA = PIT.ub[0] - sp * 0.5, uB = PIT.ub[PIT.ub.length - 1] + sp * 0.5, cut = ga0 + Dg * 0.56, zF = 3.6 * U, zT = 8.2 * U, pt = (u, l) => { const q = PIT.pt(u, sd * l); return q; };
    const bx = (u, l, w, d, z0, z1, wall, roof, pw, pr, mat) => { const q = pt(u, l); B.box(q.x, q.y, q.a, w, d, z0, z1, wall, roof, pw, pr, mat); }, fl = (u, l, w, d, z, c, pat, mat, uv) => { const q = pt(u, l); B.flat(q.x, q.y, q.a, w, d, z, c, pat, mat, uv); }, man = (u, l, col, face, pose) => { const q = pt(u, l), m = A.man[face || 'S'][pose || 0], n = parseInt(col.slice(1), 16); B.sprite(m, q.x, q.y, 1, { tint: [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], bias: 4 }); };
    const txt = (s, bg, fg, u, l, w, h, z) => { const q = pt(u, l); B.flat(q.x, q.y, q.a, w, h, z, '#ffffff', 6, 0, B.text(s, bg, fg, w, h)); };
    fl((uA + uB) / 2, (PIT.Wabs + ga0) / 2 + 6, uB - uA + 60, ga0 - PIT.Wabs - 2, 0.15, '#8b8790', 0);                               // fascia di cemento davanti ai box
    for (let t = 0; t < 11; t++) {
      const T = TEAMS[t], u0 = PIT.ub[2 * t], u1 = PIT.ub[2 * t + 1], um = (u0 + u1) / 2, w = sp * 2, c = T.body, c2 = /^#[0-9a-f]{6}$/i.test(T.accent || '') ? T.accent : '#f0e9dc', dark = '#2f2c3b';
      // interno a vista (spaccato): i primi 7 m del garage non hanno il soffitto disegnato, così si vede dentro
      fl(um, ga0 + Dg * 0.28, w - 3, Dg * 0.56, 0.3, '#c9c6cc', 0); fl(um, ga0 + 2.5, w - 3, 5, 0.5, c, 0); for (const u of [u0, u1]) { fl(u, ga0 + Dg * 0.3, 42, 20, 0.5, '#b3b0ba', 0); fl(u, ga0 + Dg * 0.3, 38, 16, 0.6, '#d6d3d8', 0); }
      for (const e of [-1, 1]) bx(um + e * (w / 2 - 0.8), ga0 + Dg * 0.28, 1.8, Dg * 0.56, 0, zF, '#e4e0e0', '#f0ece8'); bx(um, ga0 + 1.5, w, 3, zF - 4.5, zF + 0.4, c, c);                       // trave d'ingresso con il colore della squadra
      txt(String(T.num) + '  ' + (T.short || T.name || '').toUpperCase().slice(0, 14) + '  ' + String(T.num2 || ''), c, '#ffffff', um, ga0 + 5.4, w - 10, 7, zF + 0.6); bx(um, cut - 2, w, 4, 0, zF, c2, c2, 0);
      for (const u of [u0, u1]) { bx(u - 13, cut - 7, 12, 5, 0, 7, dark, c); bx(u + 13, cut - 7, 12, 5, 0, 7, dark, c); fl(u, cut - 5, 12, 2.4, 11, '#8fd0e0', 11); bx(u + sp / 2 - 6, ga0 + Dg * 0.32, 5, 16, 0, 8.6, '#34313f', '#34313f', 3, 3); bx(u - sp / 2 + 6, ga0 + Dg * 0.2, 5, 9, 0, 6, '#5a5668', c2); }
      // piazzola: braccio con le pistole e il semaforo, carrelli gomme, estintore
      for (const u of [u0, u1]) { bx(u - 20, (PIT.Wabs + ga0) / 2 + 4, 1.8, ga0 - PIT.Wabs + 6, 19, 20.6, '#d9d4d0', '#efe9e0'); bx(u - 20, PIT.Wabs + 2, 5, 3, 16, 21, dark, '#5fd07a', 0, 11); for (const v of [9, 15]) for (const e of [-1, 1]) { const q = pt(u + e * 25, PIT.Wabs + v + 3); B.box(q.x, q.y, q.a, 5.4, 5.4, 0, 5.6, '#2b2833', '#2b2833', 0); B.flat(q.x, q.y, q.a, 3.2, 3.2, 5.8, v > 10 ? '#e6b93f' : '#c8393f', 0); } bx(u + 27, ga0 - 3, 2, 2, 0, 5, RED, RED); }
      for (const [u, l, f, ps] of [[u0 - 9, ga0 + 14, 'S', 0], [u0 + 11, ga0 + 30, 'E', 0], [u1 - 12, ga0 + 24, 'N', 0], [u1 + 8, ga0 + 11, 'S', 0], [um, ga0 + 20, 'E', 1], [um - 3, cut - 13, 'N', 0]]) man(u, l, c, f, ps);
      // muretto: postazione degli ingegneri con schermi e tettuccio, dalla parte della pista
      const lw = D_BAR - 9; bx(um, lw, 40, 11, 0, 3.2, '#5a5668', '#8b8790'); bx(um, lw - 3.5, 40, 2, 3, 11, dark, dark); fl(um, lw - 1.6, 36, 1.8, 11.2, '#8fd0e0', 11); for (const e of [-18, 18]) bx(um + e, lw + 1, 1.4, 8, 3, 17, '#6f6a78', '#6f6a78'); bx(um, lw - 1.5, 42, 6.5, 17, 18.6, c, c); for (let k = 0; k < 4; k++) man(um - 13 + k * 8.6, lw + 3.5, c, sd > 0 ? 'E' : 'E', 1);
      // paddock: due bilici e un'ospitalità per squadra
      const pd = ga1 + 74; for (const e of [-24, 6]) bx(um + e, pd + 42, 15.5, 84, 0, 25, '#e9e4dc', c, 0, 0); bx(um + 38, pd + 32, 26, 60, 0, 44, '#dcd6d2', c2, 1, 5); for (let k = 0; k < 5; k++) man(um - 50 + R() * 100, ga1 + 16 + R() * 48, R() < 0.5 ? c : CROWD[Math.floor(R() * CROWD.length)], 'SNE'[Math.floor(R() * 3)], 0);
    }
    const L0 = uA - 20, L1 = uA - 20 + 254.3 * U, um = (L0 + L1) / 2, seg = 9; for (let k = 0; k < seg; k++) { const u = L0 + (k + 0.5) * (L1 - L0) / seg, w = (L1 - L0) / seg + 0.5; bx(u, (cut + ga1) / 2, w, ga1 - cut, 0, zT, '#d8d1cb', '#c4bdb9', 1, 2); bx(u, (cut + ga1) / 2 + 3, w - 4, (ga1 - cut) * 0.72, zT + 12, zT + 13.5, '#d9d2cd', '#d3ccc9', 0, k % 2 ? 0 : 5); for (const e of [-1, 1]) bx(u + e * (w / 2 - 4), cut + 6, 1.4, 1.4, zT, zT + 12, '#8d8792', '#8d8792'); for (let f = 0; f < 9; f++) { const q = pt(u - w / 2 + R() * w, cut + 3 + R() * 5); B.fan(q.x, q.y, zT + 0.5, 0, R(), 990, R(), CROWD[6 + Math.floor(R() * 10)]); } }
    bx(L1 + 7 * U, (cut + ga1) / 2 - 8, 14 * U, ga1 - ga0, 0, 11.5 * U, '#cfc7c2', '#b9b1ae', 1, 2); txt('DIREZIONE GARA', '#b9b1ae', '#5b4a63', L1 + 7 * U, (cut + ga1) / 2 - 8, 70, 12, 11.5 * U + 0.6);       // edificio a tre piani sul lato nord
    // podio sopra il muretto, unito al primo piano da una passerella
    const up = 34 * U; bx(up, (D_BAR + cut) / 2, 13, cut - D_BAR + 4, zF + 4, zF + 7, '#b9b1ae', '#d8d1cb', 0, 0); bx(up, D_BAR - 4, 62, 17, zF + 4, zF + 8, '#efe9e0', '#3b3a4b'); txt('MONZA', '#3b3a4b', '#efe9e0', up, D_BAR - 4, 56, 12, zF + 8.4);
    // ingresso e uscita: linea e cartello del limite, semaforo d'uscita
    bx(PIT.u0 + PIT.ramp * 0.9, PIT.Wabs + 34, 1.6, 1.6, 0, 12, '#6f6a78', '#6f6a78'); { const q = pt(PIT.u0 + PIT.ramp * 0.9, PIT.Wabs + 34); B.flat(q.x, q.y, 0, 15, 15, 12, '#ffffff', 6, 0, B.text('80', '#f4efe8', '#c8393f', 15, 15)); } bx(PIT.uX0 + 40, PIT.Fabs + 20, 3, 8, 0, 18, dark2(), '#5fd07a', 0, 11);
    for (let u = PIT.u0 - 40; u < PIT.uE + 40; u += 40) { const q = pt(u, (D_BAR + ga1) / 2 + 30); take(q.x, q.y, 44, ga1 - D_BAR + 330, q.a); } for (let u = L0 - 40; u < L1 + 100; u += 40) { fl(u, ga1 + 82, 54, 164, 0.12, '#75747f', 0); const g = pt(u, ga1 + 190); paint(g.x, g.y, 26, 1, 200); }
    for (let u = uA; u < uB; u += 62) { const q = pt(u, PIT.Fabs + 20); lamps.push([q.x, q.y, 110, 0.5, 0.49, 0.48]); }
  }
  function dark2() { return '#2f2c3b'; }

  /* ---- 5. arrivo: portale con le luci, torri dei tempi ai lati della Tribuna Centrale ---- */
  { const i = 5, a = ANG[i], w = TR.hw[5] + KERB + 24; for (const e of [-1, 1]) { const q = at(i, e * w); B.box(q[0], q[1], a, 9, 9, 0, 46, '#5b5868', '#7d7a8a', 7); } B.box(C[i].x, C[i].y, a, 9, w * 2 + 9, 42, 48, '#2f2c3b', '#3b3a4b'); B.flat(C[i].x, C[i].y, a + Math.PI / 2, 74, 8, 48.4, '#ffffff', 6, 0, B.text('GRAN PREMIO D\'ITALIA', '#3b3a4b', '#f0e9dc', 74, 8)); o.gantry = [C[i].x, C[i].y, a];
    for (const m of [-80, 88]) { const q = at(ix(m), -(D_BAR + 30)); if (!busy(q[0], q[1], 6)) { B.box(q[0], q[1], ANG[0], 22, 22, 0, 17 * U, '#c9c2bf', '#efe9e0', 1); take(q[0], q[1], 24, 24, 0); } } }
  // scritte dipinte sulle vie di fuga
  for (const [m, sd, s] of [[570, -1, 'MONZA'], [1800, 1, 'MONZA'], [4960, -1, 'MONZA']]) { const i = ix(m), q = at(i, sd * (TR.hw[i] + KERB + RUNOFF * 0.5)); let a = ANG[i]; if (Math.cos(a) < -0.05) a += Math.PI; B.flat(q[0], q[1], a, 60, 12, 0.3, '#ffffff', 6, 102, B.text(s, '#82808a', '#e9e4dc', 60, 12)); }

  /* ---- 6. pubblico sui prati, commissari, cartelli della frenata, torri faro ---- */
  const lawn = (a, b, sd, dens, far) => { for (let m = a; m < b; m += 1.1) { if (R() > dens) continue; const i = ix(m), l = Math.min(wallD[i], D_BAR) + 14 + R() * R() * far, q = at(i, sd * l); if (gap(i, sd) || near(q[0], q[1], 300)[0] < D_BAR + 11 || busy(q[0], q[1], 5)) continue; B.fan(q[0], q[1], 0, q[1] > C[i].y ? 1 : 0, R(), 995 + (R() < 0.3 ? 0 : -500), R(), CROWD[Math.floor(R() * CROWD.length)]); if (R() < 0.10) B.flat(q[0], q[1] + 7, R() * 3, 9, 7, 0.3, FL[Math.floor(R() * 3)], 5); if (R() < 0.35) paint(q[0], q[1], 16, 1, 165); } };
  lawn(700, 1700, 1, 0.45, 60); lawn(1000, 1650, -1, 0.30, 40); lawn(1960, 2170, -1, 0.5, 50); lawn(2300, 2480, 1, 0.55, 60); lawn(2600, 3000, 1, 0.35, 50); lawn(3300, 3600, -1, 0.35, 50); lawn(4250, 4680, 1, 0.7, 80); lawn(4800, 5050, 1, 0.95, 130); lawn(5180, 5300, -1, 0.5, 50);
  for (let m = 60; m < LM; m += 170) for (const sd of [-1, 1]) { const i = ix(m), q = at(i, sd * (wallD[i] + 9)); if (gap(i, sd) || near(q[0], q[1], 260)[0] < wallD[i] + 4 || busy(q[0], q[1], 7)) continue; B.box(q[0], q[1], ANG[i], 13, 9, 0, 14, '#e58a3a', '#f0e9dc'); take(q[0], q[1], 16, 12, ANG[i]); const g = at(i, sd * (wallD[i] + 17)); B.sprite(A.man.S[0], g[0], g[1], 0, { tint: [0.93, 0.48, 0.16], bias: 4 }); }       // postazioni dei commissari
  for (const [m, sd] of [[612, -1], [1828, 1], [3632, -1], [4812, -1]]) [50, 100, 150].forEach(k => { const i = ix(m - k), q = at(i, sd * (TR.hw[i] + KERB + RUNOFF + 6)); B.box(q[0], q[1], 0, 1.5, 1.5, 0, 8, '#6f6a78', '#6f6a78'); B.quad([[q[0] - 9, q[1] + 1, 7], [q[0] + 9, q[1] + 1, 7], [q[0] + 9, q[1] + 1, 21], [q[0] - 9, q[1] + 1, 21]], [0, 1, 0.4], '#ffffff', 6, (t => [t[3], t[2], t[1], t[0]])(B.text(String(k), '#f4efe8', '#2f2c3b', 18, 11))); });
  for (let m = 30, k = 0; m < LM; m += 62, k++) { const sd = k % 2 ? 1 : -1, i = ix(m), q = at(i, sd * (wallD[i] + 11)); lamps.push([...at(i, 0), 300, 0.80, 0.76, 0.68]); if (gap(i, sd) || near(q[0], q[1], 260)[0] < wallD[i] + 6 || busy(q[0], q[1], 3)) continue; B.box(q[0], q[1], ANG[i], 2.2, 2.2, 0, 15 * U, '#8d8792', '#8d8792', 12, 12); B.box(q[0], q[1], ANG[i], 14, 3.5, 15 * U, 16.4 * U, '#d8d1cb', '#fff1c9', 12, 11); }      // torri faro: servono solo al preset notturno, Monza non ha gare in notturna

  /* ---- 7. bosco. Regola: nessuna chioma, sollevata di K, può arrivare su asfalto, cordoli o via di fuga ---- */
  const KEEP = HALF + KERB + RUNOFF + 2, sp = 31, zone = (s, sd) => WOODS.find(w => w[2] === sd && s >= w[0] && s < w[1]), ok = (x, y, t) => { const H = t.h * K, top = H + t.r * 0.55, crown = Math.max(2, H - t.r * 1.9); for (let q = 0; q <= top; q += 9) if (near(x, y - q, KEEP + t.r + 40)[0] < KEEP + (q > crown ? t.r * 1.02 : 4)) return false; return true; };
  let tn = 0; const put = (list, x, y, r) => { for (const s of list) { const v = Math.floor(R() * 4), t = A.tree[s][v]; if (ok(x, y, t)) { B.tree(s, v, x, y, r); tn++; paint(x, y, t.h > 45 ? 30 : 12, 0, t.h > 45 ? 235 : 90); return t; } } return null; };
  // i crolli del nubifragio di luglio 2023 (circa 10.000 alberi): radure e alberi giovani attorno al Bosco Bello
  const glade = Array.from({ length: 16 }, () => { const m = 2500 + R() * 1200, q = at(ix(m), (R() < 0.5 ? -1 : 1) * (190 + R() * 330)); return [q[0], q[1], 60 + R() * 70]; });
  for (let gx = BD.minx - 680; gx < BD.maxx + 680; gx += sp) for (let gy = BD.miny - 680; gy < BD.maxy + 680; gy += sp) {
    const x = gx + (R() - 0.5) * 24, y = gy + (R() - 0.5) * 24, [d, i] = near(x, y, 660); if (i < 0 || d > 660 || d < D_BAR + 12) continue; const s = sOf(i), sd = ((x - C[i].x) * -Math.sin(ANG[i]) + (y - C[i].y) * Math.cos(ANG[i])) > 0 ? 1 : -1, z = zone(s, sd); if (!z) continue;
    let p = z[3]; if (z[5] && d < D_BAR + z[5]) p *= 0.14; if (glade.some(g => Math.hypot(g[0] - x, g[1] - y) < g[2])) { if (R() < 0.35 && !busy(x, y, 10)) put(['nocciolo', 'biancospino'], x, y, R()); continue; }
    if (R() > p || busy(x, y, 16)) { if (p > 0.4 && R() < 0.10 && !busy(x, y, 8)) put(['biancospino'], x, y, R()); continue; }
    const edge = d < D_BAR + 60; put(edge && R() < 0.5 ? ['nocciolo', 'biancospino'] : [z[4][Math.floor(R() * z[4].length)], 'carpino', 'nocciolo', 'biancospino'], x, y, R());
  }
  for (let i = 0; i < N; i += 3) for (const sd of [-1, 1]) { const z = zone(sOf(i), sd); if (!z || R() > z[3] * 0.75) continue; const q = at(i, sd * (D_BAR + 14 + R() * 34)); if (near(q[0], q[1], 260)[0] < D_BAR + 10 || busy(q[0], q[1], 8)) continue; put(R() < 0.3 ? ['nocciolo', 'biancospino'] : ['biancospino'], q[0], q[1], R()); }      // cespugli e siepi lungo le reti
  o.info = info; return { gravel, painted, rub, mask, info, glade };
} };
Env.MONZA = { STANDS, WOODS };
})();
