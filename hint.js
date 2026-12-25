/* Racing Line Assist: tante frecce a "chevron" (banda a V trasparente, vuota) puntate in avanti lungo la linea ideale della pista.
   Il colore dice quanto è stretta la curva che viene: verde (dritto o curva veloce), sale con gradualità ad arancione man mano che ci si avvicina a una curva
   stretta (o a una frenata) ed è rosso nella curva stretta stessa. Il colore dipende solo dalla pista (curvatura della mezzeria e velocità massima in curva
   dell'auto), mai dagli spostamenti laterali della linea da un lato all'altro: su un rettilineo resta verde. Dietro l'auto le frecce sfumano e spariscono.
   Linea: per quasi tutti i circuiti viene dai giri veloci veri della qualifica (assets/lines/<id>.json, creati da tools/racing-line/build_lines_of1.py), per
   gli altri (e per i tratti che non combaciano con la pista del gioco) si calcola dalla geometria: larga in ingresso, vicino all'interno alla corda, larga in
   uscita. Tutto si calcola una volta, quando la pista viene usata la prima volta; per frame si disegnano solo le frecce davanti all'auto.
   Qui ci sono geometria, colori e disegno; la fisica (aderenza, frenata dell'auto) arriva da game.js come oggetto P (vedi Hint.heat). */
(() => {
'use strict';

/* ------------------------------ parametri regolabili ------------------------------ */
const ARROW_SPACING_M = 5;        // distanza tra due frecce lungo la linea (m)
const AHEAD_M = 220;              // tratto visibile davanti all'auto (m): 150–250
const FADE_FAR_M = 90;            // negli ultimi metri del tratto l'opacità scende fino a 0
const ARROW_W_FRAC = 0.26;        // larghezza del chevron (da punta a punta delle ali) / larghezza della pista
const CHEV_RISE = 0.30;           // quanto il vertice sta più avanti delle punte delle ali, / larghezza (0.30 ≈ angolo al vertice di 118°)
const CHEV_BAND = 0.20;           // spessore della banda (nel senso di marcia) / larghezza
const TIP_LEN = 0.20, TIP_H = 0.7;   // triangolini pieni alle punte delle ali: lunghezza / larghezza del chevron, altezza / spessore della banda
const FILL_ALPHA = 0.14;          // opacità del riempimento (0–1): più è basso più la freccia è trasparente
const EDGE_ALPHA = 0.50, EDGE_PX = 1.3;   // bordo colorato: opacità e spessore in pixel dello schermo
const HALO = 'rgba(8,10,14,1)', HALO_ALPHA = 0.12, HALO_PX = 3.0;   // sottile alone scuro sotto il bordo, per leggere la freccia anche su fondo chiaro
const BEHIND_FULL_CL = 0.5;       // dietro il centro dell'auto la freccia resta piena per questa parte di lunghezza auto…
const BEHIND_FADE_CL = 1.4;       // …poi sfuma fino a sparire in altrettante lunghezze auto (totale ≤ 2)
const EDGE_MARGIN_M = 0.4;        // distanza minima tra il bordo dell'auto e il bordo dell'asfalto, sulla linea (m)
const LEAD_S = 0.4;               // anticipo del colore: ogni freccia mostra lo stato della pista LEAD_S secondi più avanti, alla velocità attuale
                                  // (a 300 km/h ≈ 33 m ≈ 6 frecce; a velocità bassa quasi nullo). 0 = nessun anticipo
const V_GREEN = 0.78, V_RED = 0.22;   // velocità massima in curva / velocità massima dell'auto: da V_GREEN in su è verde, da V_RED in giù è rosso (curva strettissima)
const RAMP_MIN_M = 90;            // la salita graduale verso una curva stretta dura almeno questi metri (o tutta la frenata, se più lunga)
const RAMP_POW = 1.25;            // forma della salita (1 = lineare; >1 resta verde più a lungo e sale vicino alla curva)
const SMOOTH_M = 14;              // lisciatura del colore tra frecce vicine (m)
const HUE = [[0, 138], [0.55, 32], [1, 3]];   // colore: 0 = verde, 0.55 = arancione, 1 = rosso (tonalità HSL, interpolata di continuo)

const H = window.Hint = { data: {}, wait: {}, cache: {}, L: null };

/* ------------------------------ colori ------------------------------ */
const NC = 64, COL = [], COL2 = [];
for (let i = 0; i < NC; i++) {
  const h = i / (NC - 1); let j = 1; while (j < HUE.length - 1 && h > HUE[j][0]) j++;
  const a = HUE[j - 1], b = HUE[j], hue = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  COL.push('hsl(' + hue.toFixed(0) + ',92%,' + (hue > 60 ? 46 : 50) + '%)');          // riempimento
  COL2.push('hsl(' + hue.toFixed(0) + ',100%,' + (hue > 60 ? 58 : 60) + '%)');        // bordo e punte: un po' più chiari
}

H.color = h => COL[Math.max(0, Math.min(NC - 1, Math.round(h * (NC - 1))))];

/* ------------------------------ dati ------------------------------ */
// Scarica (una volta) assets/lines/<id>.json e poi chiama cb; se il file manca o non è valido la pista usa la linea calcolata (data[id] = null).
H.prefetch = function (id, cb) {
  const cur = H.data[id];
  if (cur !== undefined && cur !== 'loading') { if (cb) cb(); return; }
  if (cb) (H.wait[id] = H.wait[id] || []).push(cb);
  if (cur === 'loading') return;
  H.data[id] = 'loading';
  const ok = d => d && d.source !== 'auto' && Array.isArray(d.u) && d.u.length > 8 && d.u.length === d.n;
  fetch('assets/lines/' + id + '.json').then(r => r.ok ? r.json() : null).catch(() => null).then(d => {
    H.data[id] = ok(d) ? d : null;
    const w = H.wait[id] || []; H.wait[id] = null; w.forEach(f => f());
  });
};

/* ------------------------------ linea ------------------------------ */

/* Scostamento laterale d[i] (unità, + = destra nel senso di marcia) della linea dalla mezzeria C, con ANG = direzione, N campioni a distanza ds, entro ±lim.
   fixed[i] = scostamento noto (dai dati reali) oppure NaN dove va calcolato. Il calcolo è una minimizzazione della curvatura (la linea più "dolce" entro i
   bordi: entra larga, tocca l'interno alla corda, esce larga): ogni punto libero si sposta dove lo porterebbe il polinomio che passa per i suoi quattro
   vicini (differenze seconde nulle), prima su tratti lunghi e poi sempre più corti; i punti noti restano dove sono. */
const SPANS = [[96, 120], [48, 120], [24, 120], [12, 120], [6, 120], [3, 120], [1, 120]], UNDER = 0.8;   // (distanza dai vicini in campioni, passate)
H.offsets = function (C, ANG, N, ds, lim0, fixed) {                 // lim0: numero, oppure funzione del campione (larghezza variabile)
  const lims = new Float32Array(N); for (let i = 0; i < N; i++) lims[i] = typeof lim0 === 'function' ? lim0(i) : lim0;
  const nx = new Float32Array(N), ny = new Float32Array(N), d = new Float32Array(N), X = new Float32Array(N), Y = new Float32Array(N), pin = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    nx[i] = -Math.sin(ANG[i]); ny[i] = Math.cos(ANG[i]);
    if (fixed && !isNaN(fixed[i])) { pin[i] = 1; d[i] = Math.max(-lims[i], Math.min(lims[i], fixed[i])); }
    X[i] = C[i].x + nx[i] * d[i]; Y[i] = C[i].y + ny[i] * d[i];
  }
  let free = 0; for (let i = 0; i < N; i++) free += 1 - pin[i];
  if (free) {
    for (const [s, it] of SPANS) {
      for (let k = 0; k < it; k++) {
        for (let i = 0; i < N; i++) {
          if (pin[i]) continue;
          const a = (i - s + N) % N, b = (i + s) % N, a2 = (i - 2 * s + 2 * N) % N, b2 = (i + 2 * s) % N;
          const px = (4 * (X[a] + X[b]) - (X[a2] + X[b2])) / 6, py = (4 * (Y[a] + Y[b]) - (Y[a2] + Y[b2])) / 6;
          const v = Math.max(-lims[i], Math.min(lims[i], d[i] + UNDER * ((px - C[i].x) * nx[i] + (py - C[i].y) * ny[i] - d[i])));
          d[i] = v; X[i] = C[i].x + nx[i] * v; Y[i] = C[i].y + ny[i] * v;
        }
      }
    }
  }
  const tmp = new Float32Array(N);
  for (let p = 0; p < 3; p++) {                                   // lisciatura leggera (una media: non esce mai dai limiti)
    for (let i = 0; i < N; i++) tmp[i] = (d[(i - 1 + N) % N] + 2 * d[i] + d[(i + 1) % N]) / 4;
    d.set(tmp);
  }
  return d;
};

/* Costruisce la linea della pista TR (mezzeria C, ANG, N, ds) con i dati opzionali data (JSON). env: { HALF, CAR_W, CAR_L, U_M, br } (br = Uint8Array del cavalcavia). */
H.make = function (TR, env, data) {
  const { C, ANG, N, ds } = TR, U = env.U_M, lim = env.HALF - env.CAR_W / 2 - EDGE_MARGIN_M * U;
  const lm = i => env.hw ? Math.max(2, env.hw[i] - env.CAR_W / 2 - EDGE_MARGIN_M * U) : lim;         // pista a larghezza variabile
  let fixed = null;
  if (data) {                                                     // u(s) → scostamento sui campioni della pista (+ = destra), NaN dove il layout non corrisponde
    const u = data.u, n = u.length, hw = data.norm === 'halfwidth'; fixed = new Float32Array(N);   // halfwidth: u·(w/2) = metri veri di scostamento (limitati ai bordi con il margine dell'auto); altrimenti u·lim
    for (let i = 0; i < N; i++) {
      const x = i * n / N, k = Math.floor(x), f = x - k, a = u[k % n], b = u[(k + 1) % n];
      fixed[i] = a == null || b == null ? NaN : hw ? Math.max(-lm(i), Math.min(lm(i), (a + (b - a) * f) * (env.hw ? env.hw[i] : env.HALF))) : (a + (b - a) * f) * lm(i);
    }
  }
  const d = H.offsets(C, ANG, N, ds, lm, fixed);
  const X = new Float32Array(N), Y = new Float32Array(N), seg = new Float32Array(N), cum = new Float32Array(N + 1);
  for (let i = 0; i < N; i++) { X[i] = C[i].x - Math.sin(ANG[i]) * d[i]; Y[i] = C[i].y + Math.cos(ANG[i]) * d[i]; }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; seg[i] = Math.hypot(X[j] - X[i], Y[j] - Y[i]); cum[i + 1] = cum[i] + seg[i]; }
  // frecce: equidistanti lungo la linea
  const Lt = cum[N], Na = Math.max(8, Math.round(Lt / (ARROW_SPACING_M * U))), step = Lt / Na;
  const ax = new Float32Array(Na), ay = new Float32Array(Na), cs = new Float32Array(Na), sn = new Float32Array(Na), ai = new Float32Array(Na), ah = new Float32Array(Na), ab = new Uint8Array(Na);
  for (let a = 0, i = 0; a < Na; a++) {
    const s = a * step; while (cum[i + 1] < s && i < N - 1) i++;
    const f = (s - cum[i]) / (seg[i] || 1), j = (i + 1) % N, tx = X[j] - X[i], ty = Y[j] - Y[i], tl = Math.hypot(tx, ty) || 1;
    ax[a] = X[i] + tx * f; ay[a] = Y[i] + ty * f; cs[a] = tx / tl; sn[a] = ty / tl; ai[a] = i + f;
    if (env.br && env.br[Math.round(i + f) % N] === 2) ab[a] = 1;
  }
  return { id: TR.id, C, N, ds, d, X, Y, seg, cum, Lt, Kc: TR.KAPm, Na, step, ax, ay, cs, sn, ai, ah, ab, lim, real: !!data, ang: ANG, U, sigV: null, t: -1e9 };
};

/* Colore (calore 0…1) di ogni freccia. P = fisica dell'auto, in unità di gioco: { vcap, corner(kap), back(vn, ds) }:
   vcap = velocità massima, corner(kap) = velocità massima in una curva di curvatura kap (1/u), back(vn, ds) = velocità da cui si riesce a scendere a vn in ds.
   Tutto parte dalla curvatura della MEZZERIA della pista (Kc = KAPm, la stessa che usa l'IA): gli spostamenti della linea da un lato all'altro non contano.
   1) calore della curva: quanto la velocità massima in curva sta sotto la massima dell'auto (verde da V_GREEN in su, rosso da V_RED in giù);
   2) prima di una curva che obbliga a rallentare, il calore sale con gradualità da 0 (verde) fino al calore della curva (arancione → rosso) lungo la frenata
      (almeno RAMP_MIN_M metri), così il rosso c'è solo nella curva stretta e prima c'è un avvicinamento arancione; sul dritto senza curve davanti resta verde. */
H.heat = function (L, P) {
  const { N, Kc, Na, ai, ah, ds, U } = L;
  const vl = new Float32Array(N), v = new Float32Array(N), hc = new Float32Array(N), hb = new Float32Array(N);
  let s0 = 0;
  for (let i = 0; i < N; i++) { vl[i] = Math.min(P.vcap, P.corner(Kc[i] * 1.05)); if (vl[i] < vl[s0]) s0 = i; }
  v[s0] = vl[s0];                                                 // velocità massima sostenibile, andando all'indietro dal punto più lento: ogni curva "frena" ciò che la precede
  for (let k = 1; k < N; k++) { const i = (s0 - k + N) % N; v[i] = Math.min(vl[i], P.back(v[(i + 1) % N], ds)); }
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  for (let i = 0; i < N; i++) hc[i] = sm((V_GREEN - vl[i] / P.vcap) / (V_GREEN - V_RED));
  const bind = i => v[i] < vl[i] * 0.985, rmin = Math.ceil(RAMP_MIN_M * U / ds), look = Math.ceil(30 * U / ds);
  for (let k = 1; k < N; k++) {
    const i = (s0 + k) % N; if (!bind(i) || bind((i - 1 + N) % N)) continue;      // i = inizio di una frenata
    let e = i, n = 0; while (bind(e) && n++ < N) e = (e + 1) % N;                  // [i, e) = tratto in cui si deve già rallentare per la curva che segue
    let tgt = 0; for (let q = 0; q < look; q++) tgt = Math.max(tgt, hc[(e + q) % N]);   // calore della curva a cui si arriva
    const len = Math.max(n, rmin), st = (e - len + 2 * N) % N;
    for (let q = 0; q < len; q++) { const r = tgt * Math.pow((q + 1) / len, RAMP_POW), j = (st + q) % N; if (r > hb[j]) hb[j] = r; }
  }
  const h = new Float32Array(N), tmp = new Float32Array(N), rad = Math.max(1, Math.round(SMOOTH_M * U / ds / 4));
  for (let i = 0; i < N; i++) h[i] = Math.max(hc[i], hb[i]);
  for (let p = 0; p < 2; p++) {                                   // lisciatura (media mobile, due passate)
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += h[(i + k + N) % N]; tmp[i] = s / (2 * rad + 1); }
    h.set(tmp);
  }
  for (let a = 0; a < Na; a++) { const i = Math.floor(ai[a]), f = ai[a] - i; ah[a] = h[i % N] + (h[(i + 1) % N] - h[i % N]) * f; }
  L.heatN = h;
};

/* ------------------------------ disegno ------------------------------ */
/* Posizione dell'auto lungo la linea (unità di lunghezza d'arco): dall'indice della mezzeria c.idx (che il gioco tiene sempre aggiornato, anche dopo box e
   riposizionamenti: la linea si riaggancia da sola al punto più vicino) più la parte frazionaria della proiezione sulla mezzeria. */
H.station = function (L, idx, x, y) {
  const { C, N, ds, cum, seg } = L, a = L.ang[idx];
  let fr = ((x - C[idx].x) * Math.cos(a) + (y - C[idx].y) * Math.sin(a)) / ds;
  fr = Math.max(-1, Math.min(1, fr));
  return fr >= 0 ? cum[idx] + fr * seg[idx] : cum[idx] + fr * seg[(idx - 1 + N) % N];
};

/* Punto (u, v) del sistema della freccia (u = verso destra, v = in avanti, origine in (x, y)) → moveTo / lineTo. Funzione di modulo: niente allocazioni per frame. */
function pt(ctx, first, x, y, c0, s0, u, v) {
  const px = x - s0 * u + c0 * v, py = y + c0 * u + s0 * v;
  if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}

/* Disegna le frecce davanti (e appena dietro) all'auto. Va chiamata dentro la trasformazione della camera.
   env: { TRACK_W, CAR_L, zoom }; pass: 0 = tutte tranne quelle sul cavalcavia, 1 = solo quelle sul cavalcavia (da disegnare dopo l'impalcato).
   Ogni freccia è un chevron: banda a V (vertice in avanti) con le estremità tagliate dritte, riempimento trasparente, bordo colorato, due triangolini pieni
   alle punte delle ali e un trattino al vertice. */
H.draw = function (ctx, L, c, env, pass) {
  const S = H.station(L, c.idx, c.x, c.y), step = L.step, U = L.U;
  const ahead = AHEAD_M * U, farFade = FADE_FAR_M * U, b0 = BEHIND_FULL_CL * env.CAR_L, b1 = BEHIND_FADE_CL * env.CAR_L;
  const W = env.TRACK_W * ARROW_W_FRAC, hw = W / 2, D = W * CHEV_RISE, T = W * CHEV_BAND;
  const vt = (T - D) / 2, vb = vt - T, va = vt + D, vm = (vt + vb) / 2;     // fronte e retro delle ali, vertice, mezzo della banda (centrata sull'origine)
  const tl = W * TIP_LEN, th = T * TIP_H / 2, g = W * 0.012;                // triangolini: lunghezza, mezza altezza, distanza dal bordo
  const { ax, ay, cs, sn, ah, ab, Na } = L, lw = 1 / env.zoom;
  const lead = Math.round(Math.min(ahead * 0.5, LEAD_S * Math.max(0, c.speed || 0)) / step);     // anticipo del colore, in numero di frecce
  const a0 = Math.floor((S - b0 - b1) / step), a1 = Math.ceil((S + ahead) / step);
  ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
  for (let q = a0; q <= a1; q++) {
    const a = ((q % Na) + Na) % Na; if ((pass === 1) !== (ab[a] === 1)) continue;
    const t = q * step - S;                                       // < 0: la freccia è già dietro il centro dell'auto
    let al;
    if (t < -b0) { al = 1 - (-t - b0) / b1; if (al <= 0) continue; al = al * al * (3 - 2 * al); }   // dietro: sfuma fino a sparire
    else if (t > ahead - farFade) { al = (ahead - t) / farFade; if (al <= 0) continue; al = al * al * (3 - 2 * al); }   // lontano: sfuma
    else al = 1;
    const c0 = cs[a], s0 = sn[a], x = ax[a], y = ay[a], k = Math.round(ah[(a + lead) % Na] * (NC - 1));
    ctx.beginPath();                                              // contorno del chevron
    pt(ctx, 1, x, y, c0, s0, -hw, vt); pt(ctx, 0, x, y, c0, s0, 0, va); pt(ctx, 0, x, y, c0, s0, hw, vt);
    pt(ctx, 0, x, y, c0, s0, hw, vb); pt(ctx, 0, x, y, c0, s0, 0, va - T); pt(ctx, 0, x, y, c0, s0, -hw, vb);
    ctx.closePath();
    ctx.strokeStyle = HALO; ctx.lineWidth = HALO_PX * lw; ctx.globalAlpha = al * HALO_ALPHA; ctx.stroke();   // alone scuro sottile
    ctx.fillStyle = COL[k]; ctx.globalAlpha = al * FILL_ALPHA; ctx.fill();                                  // riempimento trasparente
    ctx.strokeStyle = COL2[k]; ctx.lineWidth = EDGE_PX * lw; ctx.globalAlpha = al * EDGE_ALPHA; ctx.stroke(); // bordo colorato
    ctx.beginPath();                                              // triangolini alle punte (verso il centro) + trattino al vertice
    pt(ctx, 1, x, y, c0, s0, -hw + g, vm - th); pt(ctx, 0, x, y, c0, s0, -hw + g, vm + th); pt(ctx, 0, x, y, c0, s0, -hw + g + tl, vm);
    pt(ctx, 1, x, y, c0, s0, hw - g, vm - th); pt(ctx, 0, x, y, c0, s0, hw - g, vm + th); pt(ctx, 0, x, y, c0, s0, hw - g - tl, vm);
    ctx.fillStyle = COL2[k]; ctx.globalAlpha = al * EDGE_ALPHA * 0.9; ctx.fill();
    ctx.beginPath(); pt(ctx, 1, x, y, c0, s0, 0, va); pt(ctx, 0, x, y, c0, s0, 0, va - T); ctx.stroke();
  }
  ctx.restore();
};

/* Linea pronta per la pista corrente (o null se i dati si stanno ancora scaricando): la costruisce alla prima richiesta e la tiene per tutte le volte che la
   pista viene ricaricata (stessa geometria). */
H.get = function (TR, env) {
  const c = H.cache[TR.id];
  if (c && c.N === TR.N) return (H.L = c);
  const d = H.data[TR.id];
  if (d === undefined) { H.prefetch(TR.id); return null; }
  if (d === 'loading') return null;
  return (H.cache[TR.id] = H.L = H.make(TR, env, d));
};
})();
