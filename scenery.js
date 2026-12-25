/* =====================================================================
   scenery.js — il mondo attorno alla pista, in pixel art e con un finto 3D visto dall'alto.
   Il trucco del rilievo è uno solo: ciò che è alto h si disegna spostato di h verso l'esterno rispetto al centro dello schermo (lean), come in una foto aerea.
   Contiene: tifosi (con la ola), tribune, alberi con ombra, palazzi, garage e casoni dei box, ombre delle nuvole, riflesso del sole sull'asfalto
   e i segni PERMANENTI (gomma, erba, detriti, botte): mattonelle a bassa risoluzione su cui si dipinge una volta sola e che restano per tutta la gara.
   game.js decide quando chiamare; qui non c'è stato di gioco. Coordinate in unità di mondo; sole in alto a sinistra → ombre verso destra e in basso.
   ===================================================================== */
(function () {
'use strict';
const S = window.Scenery = {}, TAU = Math.PI * 2;
const mul = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g); return c; };
const SUN = [0.62, 0.8];                                         // direzione delle ombre (per unità di altezza)
let cam = { x: 0, y: 0 }, V = { x0: 0, y0: 0, x1: 0, y1: 0 }, now = 0;
S.view = (c, x0, y0, x1, y1, t) => { cam = c; V.x0 = x0; V.y0 = y0; V.x1 = x1; V.y1 = y1; now = t; };
const seen = (x, y, r) => x > V.x0 - r && x < V.x1 + r && y > V.y0 - r && y < V.y1 + r;
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16 & 255) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };

/* ------------------------------ sprite ------------------------------ */
let TREES = null, CROWD = null, CLOUD = null, PAT = null;
const SKIN = ['#f0c8a0', '#d9a070', '#a86b42', '#6b4128'];
function sprites(teams) {
  const R = mul(11), px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const disc = (g, n, r, cols, ragged) => { const m = n / 2 - 0.5; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - m, y - m), a = Math.atan2(y - m, x - m), rr = r * (1 - ragged * (0.5 + 0.5 * Math.sin(a * 7 + r))) + (R() - 0.5) * 0.9; if (d > rr) continue; const l = -((x - m) * 0.6 + (y - m) * 0.8) / r; px(g, x, y, cols[l > 0.45 ? 2 : l > -0.3 ? (R() < 0.15 ? 2 : 1) : (R() < 0.15 ? 1 : 0)]); } };
  const palm = (g, n, len, cols) => { const m = n / 2; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.3; for (let d = 0; d < len; d++) { const w = d < 2 ? 1 : d < len * 0.7 ? 2 : 1; for (let q = -w; q <= w; q++) px(g, Math.round(m + Math.cos(a) * d - Math.sin(a) * q * 0.7), Math.round(m + Math.sin(a) * d + Math.cos(a) * q * 0.7), cols[q < 0 ? 2 : k % 2 ? 1 : 0]); } } };
  const G = [['#2f6b2b', '#458c38', '#6fb14b'], ['#2a5f34', '#3b7d42', '#5fa259'], ['#477f2c', '#5f9a38', '#88ba50'], ['#1f5236', '#2c6b44', '#468a57']];
  const kinds = [];                                               // 0-2 palme · 3-4 chiome tonde · 5 cespuglio · 6 pino
  for (let v = 0; v < 3; v++) kinds.push([mk(32, 32, g => palm(g, 32, 13 - v, ['#2e7a34', '#3f963c', '#74bd55'])), mk(32, 32, g => palm(g, 32, 9 - v, ['#3a8a3a', '#55a845', '#93d065']))]);
  for (let v = 0; v < 2; v++) kinds.push([mk(32, 32, g => disc(g, 32, 14.5, G[v * 2], 0.10)), mk(32, 32, g => disc(g, 32, 11, G[v * 2].map((c, i) => G[v * 2][Math.min(2, i + (i ? 0 : 1))]), 0.12)), mk(32, 32, g => disc(g, 32, 6.5, [G[v * 2][1], G[v * 2][2], G[v * 2][2]], 0.15))]);
  kinds.push([mk(32, 32, g => disc(g, 32, 12, G[1], 0.15))]);
  kinds.push([mk(32, 32, g => disc(g, 32, 13, G[3], 0.32)), mk(32, 32, g => disc(g, 32, 9, G[3], 0.34)), mk(32, 32, g => disc(g, 32, 5, [G[3][1], G[3][2], G[3][2]], 0.36))]);
  TREES = kinds.map(l => ({ l, sh: mk(32, 32, g => { g.drawImage(l[0], 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0b1a10'; g.fillRect(0, 0, 32, 32); }) }));
  // tifosi: mattonelle da 4 persone (20 × 12 pixel) in tre pose: seduti, in piedi, braccia alzate. Le magliette hanno i colori delle scuderie
  const shirts = teams.map(t => t.body).concat(teams.map(t => t.accent), ['#ffffff', '#ffffff', '#ffd23f', '#e10600']).filter(c => /^#[0-9a-f]{6}$/i.test(c || ''));
  CROWD = []; for (let v = 0; v < 8; v++) {
    const P = []; for (let k = 0; k < 4; k++) P.push({ s: shirts[Math.floor(R() * shirts.length)], k: SKIN[Math.floor(R() * 4)], cap: R() < 0.4 ? shirts[Math.floor(R() * shirts.length)] : ['#2a1a12', '#4a3020', '#111111'][Math.floor(R() * 3)], fl: R() < 0.16 });
    CROWD.push([0, 1, 2].map(f => mk(20, 12, g => P.forEach((p, k) => {
      const x = k * 5, y = 6 - f * 2; g.fillStyle = p.s; g.fillRect(x, y + 2, 4, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 5, 4, 1);
      g.fillStyle = p.k; g.fillRect(x + 1, y, 2, 2); g.fillStyle = p.cap; g.fillRect(x + 1, y - 1, 2, 1);
      if (f === 2) { g.fillStyle = p.k; g.fillRect(x, y - 1, 1, 3); g.fillRect(x + 3, y - 1, 1, 3); if (p.fl) { g.fillStyle = p.s; g.fillRect(x, y - 2, 4, 2); } }
    }))));
  }
  CLOUD = [0, 1].map(v => mk(192, 120, g => { const Q = mul(40 + v); g.fillStyle = '#08131f'; const b = []; for (let k = 0; k < 15; k++) b.push([40 + Q() * 112, 42 + Q() * 40, 15 + Q() * 22]); for (let y = 0; y < 120; y++) for (let x = 0; x < 192; x++) if (b.some(q => Math.hypot(x - q[0], (y - q[1]) * 1.3) < q[2])) g.fillRect(x, y, 1, 1); }));
}
// terreno e asfalto a pixel grossi
function patterns(g0) {
  const R = mul(5), tile = (n, base, spots) => { const c = mk(n, n, g => { g.fillStyle = base; g.fillRect(0, 0, n, n); for (const [cnt, col, w, h] of spots) { g.fillStyle = col; for (let i = 0; i < cnt; i++) g.fillRect(Math.floor(R() * n / 2) * 2, Math.floor(R() * n / 2) * 2, w, h); } }); return g0.createPattern(c, 'repeat'); };
  const lawn = (a, b, d, l) => { const c = mk(256, 256, g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.6 ? d : l; const x = Math.floor(R() * 128) * 2, y = Math.floor(R() * 128) * 2; g.fillRect(x, y, 2, 4); if (R() < 0.4) g.fillRect(x + 2, y + 2, 2, 2); } for (let i = 0; i < 26; i++) { g.fillStyle = R() < 0.5 ? '#f3e27a' : '#ffffff'; g.fillRect(Math.floor(R() * 128) * 2, Math.floor(R() * 128) * 2, 2, 2); } }); return g0.createPattern(c, 'repeat'); };
  PAT = {
    grass: lawn('#5a9a37', '#528f32', '#437c2a', '#77b548'), dunes: tile(256, '#d9c795', [[500, '#c4ae76', 4, 2], [350, '#e9dcae', 4, 2], [260, '#8f9a4c', 2, 4]]),
    sand: tile(256, '#d8c08a', [[600, '#c5aa70', 4, 2], [400, '#e8d6a4', 4, 2]]), city: tile(256, '#8d9299', [[500, '#80858d', 4, 4], [300, '#9aa0a7', 4, 2]]),
    runoff: tile(128, '#1f9cb0', [[240, '#1b91a5', 4, 2], [160, '#2ba9bc', 4, 2]]), apron: tile(128, '#a3abb2', [[240, '#99a1a9', 4, 2], [160, '#adb5bb', 4, 2]]),
    asphalt: tile(128, '#43464d', [[420, '#3b3e45', 2, 2], [300, '#4c5058', 2, 2], [40, '#575b63', 2, 2]])
  }; S.pat = PAT; return PAT;
}
S.init = (ctx, teams) => { sprites(teams); return patterns(ctx); };

/* ------------------------------ costruzione ------------------------------ */
let D = null, PITB = [], CL = [];
S.build = function (o) {                                          // o: { TR, PIT, DECOR, ground, D_BAR, id, team(k) }
  const { TR, PIT, DECOR, D_BAR } = o, { C, N, ANG } = TR, R = mul(991 + o.id * 31); D = DECOR; DECOR.fans = [];
  const clash = (x, y, r) => DECOR.stands.some(s => Math.hypot(s.x - x, s.y - y) < s.w / 2 + r) || DECOR.fans.some(s => Math.hypot(s.x - x, s.y - y) < s.w / 2 + r) || DECOR.blocks.some(b => Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.y - y) < b.h / 2 + r) || DECOR.ponds.some(p => Math.hypot(p.x - x, p.y - y) < p.rx + r);
  const at = (i, d) => ({ x: C[i].x - Math.sin(ANG[i]) * d, y: C[i].y + Math.cos(ANG[i]) * d }), wall = i => (TR.wallD && TR.wallD[i]) || D_BAR;
  // pubblico in piedi dietro le barriere, dove non ci sono tribune
  for (let i = 12; i < N; i += 26) for (const sd of [1, -1]) {
    if (R() < 0.3) continue; const j = (i + 6) % N, w = 100, q = at(j, sd * (wall(j) + 22)); if (Math.abs(((ANG[(j + 5) % N] - ANG[(j + N - 5) % N] + Math.PI * 3) % TAU) - Math.PI) > 0.16) continue;
    if (TR.distToTrack(q.x, q.y, 300) < Math.min(D_BAR, wall(j)) + 16 || (PIT && PIT.near(q.x, q.y, 190)) || clash(q.x, q.y, 34)) continue;
    DECOR.fans.push({ x: q.x, y: q.y, a: ANG[j], w, sd, id: i });
  }
  // alberi vicini alla pista: danno il senso della velocità e buttano ombra sulle vie di fuga
  const dens = { grass: 0.62, dunes: 0.22, sand: 0.2, city: 0.3 }[o.ground] || 0.4;
  for (let i = 0; i < N; i += 5) for (const sd of [1, -1]) {
    if (R() > dens) continue; const d = wall(i) + 44 + R() * R() * 170, q = at(i, sd * d); if (TR.distToTrack(q.x, q.y, 400) < D_BAR + 26 || (PIT && PIT.near(q.x, q.y, 215)) || clash(q.x, q.y, 26)) continue;
    const r = R(), k = o.ground === 'sand' ? (r < 0.75 ? Math.floor(R() * 3) : 5) : o.ground === 'dunes' ? (r < 0.6 ? 5 : 6) : o.ground === 'city' ? (r < 0.5 ? Math.floor(R() * 3) : 3 + Math.floor(R() * 2)) : r < 0.55 ? 3 + Math.floor(R() * 2) : r < 0.85 ? 6 : 5;
    DECOR.trees.push({ x: q.x, y: q.y, k, sc: 0.8 + R() * 0.7 });
  }
  if (o.ground === 'grass') for (const t of DECOR.trees) if (t.k < 3) t.k = 3 + (t.k + Math.floor(t.x)) % 2 + (((t.x | 0) & 3) === 0 ? 0 : 0);        // niente palme nei prati
  for (const t of DECOR.trees) if (t.k < 0 || t.k > 6) t.k = 3;
  DECOR.trees.sort((a, b) => a.y - b.y);
  // box: garage, piano superiore con le vetrate, casoni delle squadre nel paddock
  PITB = []; if (PIT && PIT.garages) for (const g of PIT.garages) {
    if (g.h <= 6) continue; const t = o.team(g.k), n = [-Math.sin(g.a) * PIT.side, Math.cos(g.a) * PIT.side], b = { g, t, n, m: null };
    if (g.k % 2 === 0) { const d = g.h / 2 + 52, x = g.x + n[0] * d + Math.cos(g.a) * g.w * 0.55, y = g.y + n[1] * d + Math.sin(g.a) * g.w * 0.55; if (TR.distToTrack(x, y, 400) > D_BAR + 34) b.m = { x, y, w: Math.max(40, g.w * 1.7), d: 40 }; }
    PITB.push(b);
  }
  DECOR.trees = DECOR.trees.filter(t => !PITB.some(b => b.m && Math.hypot(b.m.x - t.x, b.m.y - t.y) < 60));
  CL = []; for (let k = 0; k < 5; k++) CL.push({ x: (k + R() * 0.6) / 5, y: (k * 2 % 5 + R() * 0.6) / 5, s: 3 + R() * 1.6, v: k % 2, k: 0.6 + R() * 0.6 });
  S.reset();
};

/* ------------------------------ disegno: solidi ------------------------------ */
// parallelepipedo visto dall'alto: prima le pareti rivolte verso il centro dello schermo, poi il tetto (roof disegna in coordinate locali, già ingrandite)
function box(c, x, y, a, w, d, h, wall, roof, win, h0) {     // h0: altezza da cui partono le pareti (0 = terreno)
  h0 = h0 || 0;
  const ca = Math.cos(a), sa = Math.sin(a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [x + ca * q[0] * w / 2 - sa * q[1] * d / 2, y + sa * q[0] * w / 2 + ca * q[1] * d / 2]), L = (p, k) => [p[0] + (p[0] - cam.x) * h * k, p[1] + (p[1] - cam.y) * h * k];
  for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0], mx = (p[0] + q[0]) / 2 - cam.x, my = (p[1] + q[1]) / 2 - cam.y; if (mx * nx + my * ny >= 0) continue;
    const l = Math.hypot(nx, ny) || 1, lit = 0.72 - 0.24 * (nx * SUN[0] + ny * SUN[1]) / l, A = L(p, 1), B = L(q, 1), P0 = L(p, h0 / h), Q0 = L(q, h0 / h);
    c.fillStyle = shade(wall, lit); c.beginPath(); c.moveTo(P0[0], P0[1]); c.lineTo(Q0[0], Q0[1]); c.lineTo(B[0], B[1]); c.lineTo(A[0], A[1]); c.fill();
    if (win) { c.strokeStyle = win; for (let k = 1; k <= 3; k++) { const f = h0 / h + (1 - h0 / h) * (k / 4 + 0.02), a1 = L(p, f), b1 = L(q, f); c.lineWidth = 1.6 + h * 4; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke(); } c.setLineDash([]); }
  }
  const T = L([x, y], 1); c.save(); c.translate(T[0], T[1]); c.rotate(a); c.scale(1 + h, 1 + h); roof(c); c.restore();
}
function shadowBox(c, x, y, a, w, d, h) { const e = h * 150; c.save(); c.translate(x + SUN[0] * e, y + SUN[1] * e); c.rotate(a); c.fillRect(-w / 2, -d / 2, w, d); c.restore(); }
const fr = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

/* tifosi: in ogni istante una fila sa in che posa sta. La ola attraversa la tribuna, poi si riposa; quando passa il giocatore saltano di più */
function pose(u, id, k, hot) {
  const T = 6.5, p = ((now + id * 0.37) % T) / 2.6, d = Math.abs(p - u * 0.9 - 0.05);
  if (d < 0.07) return 2; if (d < 0.15) return 1;
  const h = (k * 7 + id * 13 + Math.floor(now * (hot ? 7 : 2.6)) * 5) % (hot ? 4 : 17); return h === 0 ? (hot ? 2 : 1) : 0;
}
let HOT = null; S.focus = p => { HOT = p; };
function rowOf(c, s, y, h, w, seed, hot) {
  const n = Math.max(1, Math.floor(w / 20)), x = s.x - Math.sin(s.a) * y, yy = s.y + Math.cos(s.a) * y;
  c.save(); c.translate(x + (x - cam.x) * h, yy + (yy - cam.y) * h); c.rotate(s.a + (s.sd > 0 ? 0 : Math.PI)); c.scale(1 + h, 1 + h);      // le persone guardano la pista
  for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, f = S.lite ? 0 : pose(s.sd > 0 ? u : 1 - u, s.id || 0, k + seed * 3, hot); c.drawImage(CROWD[(k * 5 + seed * 3 + (s.id || 0)) & 7][f], -n * 10 + k * 20, -7, 20, 12); }
  c.restore();
}
S.stands = function (c) {
  c.imageSmoothingEnabled = false;
  for (const s of D.fans) { if (!seen(s.x, s.y, 90)) continue; const hot = HOT && Math.hypot(HOT.x - s.x, HOT.y - s.y) < 230;
    c.save(); c.translate(s.x, s.y); c.rotate(s.a); fr(c, 'rgba(70,55,30,.35)', -s.w / 2 - 4, -17, s.w + 8, 34); fr(c, '#c9ced5', -s.w / 2 - 4, -s.sd * 19 - 1, s.w + 8, 2); c.restore();
    for (let k = -1; k <= 1; k++) rowOf(c, s, 9 * k * s.sd, 0.012 + (k + 1) * 0.005, s.w, k + 3, hot); }
  for (const s of D.stands) {
    if (!seen(s.x, s.y, s.w)) continue; const sd = s.sd || 1, hot = HOT && Math.hypot(HOT.x - s.x, HOT.y - s.y) < 320, R = 5, w = s.w, d = s.h, id = s.id;
    c.fillStyle = 'rgba(8,18,10,.30)'; shadowBox(c, s.x, s.y, s.a, w + 6, d + 6, 0.15);
    for (let r = 0; r < R; r++) {                                  // gradoni: ognuno un po' più alto e più lontano dalla pista
      const dr = d / R, y = sd * (-d / 2 + dr * (r + 0.5)), h = 0.014 + r * 0.022, bx = s.x - Math.sin(s.a) * y, by = s.y + Math.cos(s.a) * y;
      box(c, bx, by, s.a, w, dr, h, '#8d949d', g => { fr(g, r % 2 ? '#c3c8cf' : '#b4bac2', -w / 2, -dr / 2, w, dr); fr(g, '#e9c84a', -3, -dr / 2, 6, dr); }, null, r ? h - 0.022 : 0);
      rowOf(c, s, y, h, w - 8, r + 2, hot);
    }
    // tettoia sulle ultime file, a strisce, con le bandiere
    const yR = sd * (d / 2 + 1), rx = s.x - Math.sin(s.a) * yR, ry = s.y + Math.cos(s.a) * yR, col = s.col || '#d4202c';
    box(c, rx, ry, s.a, w + 8, 18, 0.145, '#c9ced5', g => { const n = Math.round((w + 8) / 20); for (let k = 0; k < n; k++) fr(g, k % 2 ? '#f5f6f8' : col, -w / 2 - 4 + k * (w + 8) / n, -10, (w + 8) / n + 0.5, 20); fr(g, 'rgba(255,255,255,.35)', -w / 2 - 4, -10, w + 8, 3);
      for (let k = 0; k < 4; k++) { const fx = -w / 2 + 20 + k * (w - 40) / 3, f = Math.floor(now * 5 + k) % 3; fr(g, '#e9edf0', fx, -2, 2, 2); fr(g, ['#ffd23f', '#1f6fe5', '#2ecc71', '#ff7a00'][(k + id) & 3], fx + 2, -4 + (f === 1 ? 1 : 0), 9, 3); fr(g, '#ffffff', fx + 2, -1 + (f === 2 ? 1 : 0), 8, 2); } }, null, 0.128);
  }
  c.imageSmoothingEnabled = true;
};
S.treeShadows = function (c) {
  c.imageSmoothingEnabled = false; c.globalAlpha = 0.34;
  for (const t of D.trees) { const z = 58 * t.sc * (t.k === 5 ? 0.62 : 1), e = t.k === 5 ? 5 : 17 * t.sc; if (!seen(t.x, t.y, z + 30)) continue; c.drawImage(TREES[t.k].sh, t.x - z / 2 + SUN[0] * e, t.y - z / 2 + SUN[1] * e, z, z); }
  c.globalAlpha = 1; c.imageSmoothingEnabled = true;
};
S.trees = function (c) {
  c.imageSmoothingEnabled = false;
  for (const t of D.trees) {
    const z = 58 * t.sc * (t.k === 5 ? 0.62 : 1); if (!seen(t.x, t.y, z)) continue; const L = TREES[t.k].l, H = t.k < 3 ? [0.13, 0.15] : t.k === 5 ? [0.02] : [0.05, 0.11, 0.17], dx = t.x - cam.x, dy = t.y - cam.y, top = H[H.length - 1];
    if (t.k !== 5) { c.strokeStyle = t.k < 3 ? '#a07a4c' : '#5d4128'; c.lineWidth = 5 * t.sc; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + dx * top * t.sc, t.y + dy * top * t.sc); c.stroke(); }
    for (let k = 0; k < L.length; k++) { const h = H[k] * t.sc; c.drawImage(L[k], t.x + dx * h - z / 2, t.y + dy * h - z / 2, z, z); }
  }
  c.imageSmoothingEnabled = true;
};
S.blocks = function (c) {
  c.fillStyle = 'rgba(12,16,26,.30)'; for (const b of D.blocks) if (seen(b.x, b.y, 150)) shadowBox(c, b.x, b.y, 0, b.w, b.h, 0.06 + b.tall * 0.09);
  const l = D.blocks.filter(b => seen(b.x, b.y, 150)).sort((a, b) => Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));
  for (const b of l) box(c, b.x, b.y, 0, b.w, b.h, 0.06 + b.tall * 0.13, b.col, g => {
    fr(g, b.col, -b.w / 2, -b.h / 2, b.w, b.h); fr(g, 'rgba(255,255,255,.28)', -b.w / 2, -b.h / 2, b.w, 3); fr(g, 'rgba(255,255,255,.28)', -b.w / 2, -b.h / 2, 3, b.h); fr(g, 'rgba(0,0,0,.10)', -b.w / 2 + 7, -b.h / 2 + 7, b.w - 14, b.h - 14);
    for (let q = 0; q < b.units; q++) { fr(g, 'rgba(0,0,0,.25)', -b.w / 2 + 18 + q * 24, -b.h / 2 + 18, 14, 12); fr(g, '#dfe3e8', -b.w / 2 + 15 + q * 24, -b.h / 2 + 15, 14, 12); fr(g, '#8b929b', -b.w / 2 + 18 + q * 24, -b.h / 2 + 18, 8, 6); }
  }, 'rgba(60,84,112,.55)');
};
/* box: pavimento illuminato, garage con il colore e il numero della squadra, piano vetrato, casoni nel paddock */
S.pit = function (c, num) {
  c.fillStyle = PAT.apron; for (const b of PITB) { const g = b.g; if (!seen(g.x, g.y, 190)) continue; const e = 104, sd = b.n[0] * -Math.sin(g.a) + b.n[1] * Math.cos(g.a) > 0 ? 1 : -1; c.save(); c.translate(g.x, g.y); c.rotate(g.a); c.fillRect(-g.w / 2 - 11, sd > 0 ? -g.h / 2 - 4 : -g.h / 2 - e, g.w + 22, g.h + 4 + e); c.restore(); }
  for (const b of PITB) {
    const g = b.g; if (!seen(g.x, g.y, 190)) continue; const sd = b.n[0] * -Math.sin(g.a) + b.n[1] * Math.cos(g.a) > 0 ? 1 : -1;
    c.fillStyle = 'rgba(8,12,18,.32)'; shadowBox(c, g.x, g.y, g.a, g.w + 6, g.h, 0.1); if (b.m) shadowBox(c, b.m.x, b.m.y, g.a, b.m.w, b.m.d, 0.1);
  }
  for (const b of PITB) {
    const g = b.g, t = b.t; if (!seen(g.x, g.y, 190)) continue; const sd = b.n[0] * -Math.sin(g.a) + b.n[1] * Math.cos(g.a) > 0 ? 1 : -1;
    if (b.m) box(c, b.m.x, b.m.y, g.a, b.m.w, b.m.d, 0.1, '#e4e7eb', q => { const m = b.m; fr(q, t.body, -m.w / 2, -m.d / 2, m.w, m.d); fr(q, 'rgba(255,255,255,.25)', -m.w / 2, -m.d / 2, m.w, 4); fr(q, '#f3f5f7', -m.w / 2 + 6, -5, m.w - 12, 10); fr(q, t.accent || '#fff', -m.w / 2 + 6, 7, m.w - 12, 3); fr(q, '#20242b', -m.w / 2 + 9, -m.d / 2 + 7, 8, 5); }, 'rgba(50,80,110,.6)');
    c.save(); c.translate(g.x, g.y); c.rotate(g.a); fr(c, '#f7e9b8', -g.w / 2 + 2, -sd * g.h / 2 - (sd > 0 ? 7 : 0), g.w - 4, 7); fr(c, '#14171c', -g.w / 2, -g.h / 2, g.w, g.h); c.restore();      // luce che esce dal garage
    const dp = g.h * 0.72, ox = g.x + b.n[0] * (g.h - dp) / 2, oy = g.y + b.n[1] * (g.h - dp) / 2;
    box(c, ox, oy, g.a, g.w + 8.5, dp, 0.075, '#cfd4da', q => { fr(q, '#dfe3e8', -g.w / 2 - 4.5, -dp / 2, g.w + 9, dp); fr(q, t.body, -g.w / 2 - 4.5, sd > 0 ? -dp / 2 : dp / 2 - 9, g.w + 9, 9); fr(q, t.accent || '#fff', -g.w / 2 - 4.5, sd > 0 ? -dp / 2 + 9 : dp / 2 - 11, g.w + 9, 2);
      q.save(); q.translate(0, sd > 0 ? -dp / 2 + 4.8 : dp / 2 - 4.5); if (sd < 0) q.rotate(Math.PI); q.fillStyle = '#fff'; q.font = '900 7px "Formula1 Display", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(num(g.k)), 0, 0); q.restore(); });
    const d2 = dp * 0.5, px = ox + b.n[0] * (dp - d2) / 2, py = oy + b.n[1] * (dp - d2) / 2;
    box(c, px, py, g.a, g.w + 8.5, d2, 0.14, '#9db4c8', q => { fr(q, '#eef1f4', -g.w / 2 - 4.5, -d2 / 2, g.w + 9, d2); fr(q, 'rgba(0,0,0,.12)', -g.w / 2 - 4.5, sd > 0 ? d2 / 2 - 3 : -d2 / 2, g.w + 9, 3); fr(q, '#8b929b', -5, -4, 10, 8); fr(q, '#c5cbd2', -4, -3, 6, 5); }, 'rgba(40,70,104,.75)', 0.075);
  }
};
/* portale del traguardo: due torri e una trave sospesa con le cinque luci */
S.gantry = function (c, x, y, a, L, lit) {
  if (!seen(x, y, L)) return; const n = [-Math.sin(a), Math.cos(a)]; c.imageSmoothingEnabled = false;
  c.fillStyle = 'rgba(8,10,16,.30)'; c.save(); c.translate(x + SUN[0] * 26, y + SUN[1] * 26); c.rotate(a); c.fillRect(-6, -L / 2, 12, L); c.restore();
  for (const k of [-1, 1]) box(c, x + n[0] * k * L / 2, y + n[1] * k * L / 2, a, 13, 11, 0.12, '#5b626c', g => fr(g, '#2b2f36', -6.5, -5.5, 13, 11));
  box(c, x, y, a, 11, L + 11, 0.15, '#8d949d', g => { fr(g, '#20242b', -5.5, -L / 2 - 5.5, 11, L + 11); fr(g, '#e10600', 3.5, -L / 2 - 5.5, 2, L + 11); for (let k = 0; k < 5; k++) { fr(g, '#0c0d10', -4.5, -23 + k * 10, 7, 7); fr(g, k < lit ? '#ff2a2a' : '#4a1414', -3.5, -22 + k * 10, 5, 5); if (k < lit) fr(g, '#ff9a8a', -3.5, -22 + k * 10, 2, 2); } const m = L / 2 - 11; for (const q of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) fr(g, (i + j) % 2 ? '#fff' : '#111', -4 + j * 3.5, q * m - 10 + i * 3.5, 3.5, 3.5); }, null, 0.11);
};
/* ------------------------------ luce ------------------------------ */
S.sunOn = (c, R) => { if (!isFinite(cam.x + cam.y + R)) return 'rgba(0,0,0,0)'; const x = cam.x - R * 0.34, y = cam.y - R * 0.42, g = c.createRadialGradient(x, y, 0, x, y, R * 1.05); g.addColorStop(0, 'rgba(255,226,168,.30)'); g.addColorStop(0.35, 'rgba(255,214,150,.14)'); g.addColorStop(1, 'rgba(255,214,150,0)'); return g; };      // riflesso del sole: si usa come colore di tratto della pista
S.clouds = function (c) {                                          // ombre di nuvole che attraversano la pista, a pixel grossi
  const W = 3400, m = (a, n) => ((a % n) + n) % n; c.imageSmoothingEnabled = false; c.globalAlpha = 0.13;
  for (const q of CL) { const w = 192 * q.s, h = 120 * q.s, x = V.x0 - w + m(q.x * W + now * 16 * q.k - V.x0, W), y = V.y0 - h + m(q.y * W + now * 6 * q.k - V.y0, W); if (x < V.x1 && y < V.y1) c.drawImage(CLOUD[q.v], x, y, w, h); }
  c.globalAlpha = 1; c.imageSmoothingEnabled = true;
};

/* ------------------------------ segni permanenti ------------------------------ */
// mattonelle da 512 unità disegnate a mezza risoluzione (256 px): un segno costa una volta sola, quando nasce, e resta fino al via successivo
const TS = 512, PXT = 256, K = PXT / TS, MAXT = 260; let TL = new Map();
let TLid = 0;
S.reset = id => { if (id && id === TLid) { TL.forEach(t => { t.g.setTransform(1, 0, 0, 1, 0, 0); t.g.clearRect(0, 0, PXT, PXT); }); return; } TLid = id || 0; TL.forEach(t => { t.c.width = t.c.height = 0; }); TL = new Map(); };      // stessa pista: si puliscono, non si rifanno
S.prepare = pts => { for (const p of pts) onTiles(p.x - 60, p.y - 60, p.x + 60, p.y + 60, () => {}); };                       // mattonelle pronte lungo tutto il giro, prima del via
function tile(i, j) { const k = i * 100003 + j; let t = TL.get(k); if (!t) { if (TL.size >= MAXT) return null; const c = document.createElement('canvas'); c.width = c.height = PXT; t = { i, j, c, g: c.getContext('2d') }; TL.set(k, t); } return t.g; }
function onTiles(x0, y0, x1, y1, fn) { for (let i = Math.floor(x0 / TS); i <= Math.floor(x1 / TS); i++) for (let j = Math.floor(y0 / TS); j <= Math.floor(y1 / TS); j++) { const g = tile(i, j); if (!g) continue; g.setTransform(K, 0, 0, K, -i * PXT, -j * PXT); fn(g); } }
S.mark = (ax, ay, bx, by, a, col, w) => onTiles(Math.min(ax, bx) - 3, Math.min(ay, by) - 3, Math.max(ax, bx) + 3, Math.max(ay, by) + 3, g => { g.strokeStyle = 'rgba(' + (col || '8,8,10') + ',' + a + ')'; g.lineWidth = w || 2.4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); });
S.stamp = p => { const r = Math.max(p.l, p.w) + 2; onTiles(p.x - r, p.y - r, p.x + r, p.y + r, g => { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.col || '#0a0a0c'; const l = Math.max(2, p.l), w = Math.max(2, p.w); g.fillRect(-l / 2, -w / 2, l, w); g.restore(); }); };
const RS = mul(77);                                                // caso tutto suo: la grafica non tocca i numeri casuali della gara
S.scorch = (x, y, r) => { onTiles(x - r, y - r, x + r, y + r, g => { for (let k = 0; k < r * 2.2; k++) { const a = RS() * TAU, d = Math.sqrt(RS()) * r; g.fillStyle = RS() < 0.75 ? 'rgba(14,14,16,.4)' : 'rgba(90,92,98,.5)'; g.fillRect(Math.round((x + Math.cos(a) * d) / 2) * 2, Math.round((y + Math.sin(a) * d) / 2) * 2, 2, 2); } }); };
S.marks = function (c) { if (!TL.size) return; c.imageSmoothingEnabled = false; c.globalAlpha = 0.8; for (let i = Math.floor(V.x0 / TS); i <= Math.floor(V.x1 / TS); i++) for (let j = Math.floor(V.y0 / TS); j <= Math.floor(V.y1 / TS); j++) { const t = TL.get(i * 100003 + j); if (t) c.drawImage(t.c, i * TS, j * TS, TS, TS); } c.globalAlpha = 1; c.imageSmoothingEnabled = true; };
Object.defineProperty(S, 'tiles', { get: () => TL.size });
})();
