/* Schermata di caricamento (prima del titolo): logo e barra da 0 a 100.
   0 = niente caricato, 100 = tutto pronto: script, caratteri, immagini, audio (radio, motori, musica), auto 3D di assets/models e primo disegno della giostra.
   Il titolo compare solo dopo il 100 (game.js: Boot.ready.then(showTitle)). Ogni passo che fallisce conta come finito: la barra non resta mai appesa
   (e dopo HARD secondi il gioco parte comunque, il caricamento continua in sottofondo).
   Boot.fetch(url) / Boot.url(url): radio.js, engine.js e music.js prendono da qui i file già scaricati, così non si scarica due volte.
   Con window.__apexNoTitle (prove automatiche) la schermata non c'è. */
(() => {
'use strict';
const B = window.Boot = { done: false, pct: 0 };
let resolve; B.ready = new Promise(r => { resolve = r; });
const root = document.getElementById('boot');
if (!root || window.__apexNoTitle) {
  if (root) root.remove();
  B.done = true; resolve(); B.begin = () => {}; B.fetch = (u, o) => fetch(u, o); B.url = u => u;
  return;
}

/* peso di ogni fase sul totale (in base al tempo che richiedono di solito) */
const W = { scripts: 10, fonts: 2, img: 5, audio: 30, models: 48, warm: 5 };
const LABEL = { scripts: 'Game', fonts: 'Fonts', img: 'Images', audio: 'Sound', models: '3D cars', warm: 'Garage' };
const ORDER = ['scripts', 'fonts', 'img', 'audio', 'models', 'warm'];
const P = {}; ORDER.forEach(k => { P[k] = 0; });
const set = (k, v) => { v = Math.max(0, Math.min(1, v || 0)); if (v > P[k]) P[k] = v; };      // mai indietro
const HARD = 90000, MIN = 700;                                                               // limite massimo e tempo minimo di visione (ms)
const N_SCRIPTS = +(document.currentScript && document.currentScript.dataset.n) || 30;      // script del gioco in index.html (solo per la barra)
const T0 = performance.now();

/* ---------------------- audio: scaricato qui, consegnato a chi lo usa ---------------------- */
const JOBS = {}, MIME = { wav: 'audio/wav', mp3: 'audio/mpeg', json: 'application/json' };
const mime = u => MIME[u.split('.').pop()] || 'application/octet-stream';
function grab(url, w) {
  const j = JOBS[url] = { url, w, f: 0, buf: null, blob: null };
  j.promise = fetch(url).then(async r => {
    if (!r.ok) throw new Error('http ' + r.status);
    const len = +r.headers.get('content-length') || 0;
    if (!r.body || !r.body.getReader) { j.buf = await r.arrayBuffer(); j.f = 1; return j.buf; }
    const rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) {
      const x = await rd.read(); if (x.done) break;
      parts.push(x.value); got += x.value.length; if (len) j.f = Math.min(0.99, got / len);
    }
    const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    j.buf = out.buffer; j.f = 1; return j.buf;
  }).catch(() => { j.buf = null; j.f = 1; return null; });
  return j;
}
B.fetch = (url, opts) => {
  const j = JOBS[url];
  if (!j || (opts && opts.method && opts.method !== 'GET')) return fetch(url, opts);
  return j.promise.then(buf => {
    if (!buf || JOBS[url] !== j) return fetch(url, opts);                                    // fallito qui o già consegnato: rete normale
    delete JOBS[url];
    return new Response(buf, { status: 200, headers: { 'content-type': mime(url) } });
  });
};
B.url = url => {                                                                              // per <audio>: indirizzo in memoria se il file è già qui
  const j = JOBS[url];
  if (!j || !j.buf) return url;
  return j.blob || (j.blob = URL.createObjectURL(new Blob([j.buf], { type: mime(url) })));
};
const AUDIO = [['assets/audio/radio_en.wav', 17.2], ['assets/audio/theme.mp3', 3.3], ['assets/audio/radio_en.json', 0.15], ['assets/audio/radio_open_orig.wav', 0.13]];
let audioJobs = [];
function startAudio() {
  audioJobs = AUDIO.map(([u, w]) => grab(u, w));
  const base = 'assets/audio/engines/', man = grab(base + 'engines.json', 0.02); audioJobs.push(man);
  man.promise.then(buf => {                                                                   // l'elenco dei motori dice quali file servono
    let names = [];
    try { const m = JSON.parse(new TextDecoder().decode(buf)); names = Object.keys(m.engines).map(k => m.engines[k].file); } catch (e) { names = []; }
    names.forEach(f => audioJobs.push(grab(base + f, 0.45)));
    audioListed = true;
  }).catch(() => { audioListed = true; });
}
let audioListed = false;
function audioP() {
  if (!audioJobs.length) return 0;
  let tot = 0, got = 0; audioJobs.forEach(j => { tot += j.w; got += j.w * j.f; });
  const p = got / tot;
  return audioListed ? p : Math.min(p, 0.97);                                                // finché non si sa l'elenco dei motori non è finito
}

/* ---------------------- immagini ---------------------- */
let imgTotal = 0, imgDone = 0;
function startImages(teams) {
  const urls = new Set(['assets/cars/safetycar.png', 'assets/cars/mistral_sf26.png']);
  teams.forEach(t => {
    urls.add(t.img || t.show || 'assets/cars/' + t.key + '.png');
    ['_3d', '_side'].forEach(s => urls.add('assets/cars/' + t.key + s + '.png'));
  });
  imgTotal = urls.size;
  urls.forEach(u => { const im = new Image(); im.onload = im.onerror = () => { imgDone++; }; im.src = u; });
}

/* ---------------------- caratteri ---------------------- */
function startFonts() {
  const fs = document.fonts;
  if (!fs || !fs.load) { set('fonts', 1); return; }
  const done = () => set('fonts', 1);
  Promise.all(['500 16px "Formula1 Display"', '900 16px "Formula1 Display"'].map(f => fs.load(f))).then(done, done);
  setTimeout(done, 8000);
}

/* ---------------------- avvio (chiamato da game.js a gioco pronto) ---------------------- */
let began = false, warmOn = false, opts = {};
B.begin = o => {
  if (began) return; began = true; opts = o || {};
  startFonts(); startAudio(); startImages(opts.teams || []);
};

/* ---------------------- disegno ---------------------- */
const fill = document.getElementById('btDial'), pctEl = document.getElementById('btPct'), labEl = document.getElementById('btLabel');
let shown = 0, last = T0, finished = false, shownInt = -1, labelTxt = '';
function poll(now) {
  const entries = performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
  let n = 0; for (const e of entries) if (e.initiatorType === 'script') n++;
  set('scripts', document.readyState === 'loading' ? Math.min(0.97, n / N_SCRIPTS) : 1);
  if (began) {
    set('audio', audioP());
    if (imgTotal) set('img', imgDone / imgTotal);
    const CI = window.CarImport;
    if (!CI || !CI.begun) set('models', 1);                                                   // nessun importatore (o niente WebGL): niente da aspettare
    else if (CI.ready) set('models', 1);
    else if (CI.total) set('models', Math.min(0.98, (CI.count || 0) / CI.total));
    if (P.models >= 1 && !warmOn) {                                                           // modelli pronti: si costruisce e si disegna la giostra una volta
      warmOn = true;
      let p = null; try { p = opts.warm && opts.warm(); } catch (e) { p = null; }
      if (p && p.then) { const f = () => set('warm', 1); p.then(f, f); setTimeout(f, 25000); } else set('warm', 1);
    }
  }
  if (now - T0 > HARD) ORDER.forEach(k => set(k, 1));                                         // il gioco parte comunque
}
function total() { let s = 0, w = 0; ORDER.forEach(k => { s += W[k] * P[k]; w += W[k]; }); return s / w; }
function label() {
  for (const k of ORDER) if (P[k] < 1) { return k === 'models' && window.CarImport && CarImport.total ? '3D cars ' + (CarImport.count || 0) + '/' + CarImport.total : LABEL[k]; }
  return 'Ready';
}
function draw() {
  const pct = Math.min(100, Math.floor(shown * 100 + 1e-6));
  fill.style.setProperty('--p', shown.toFixed(4));
  if (pct !== shownInt) { shownInt = pct; pctEl.textContent = pct + '%'; root.setAttribute('aria-valuenow', pct); B.pct = pct; }
  const l = label(); if (l !== labelTxt) { labelTxt = l; labEl.textContent = l; }
}
function finish() {
  finished = true; B.pct = 100;
  setTimeout(() => {                                                                          // un attimo sul 100, poi sfuma e compare il titolo
    root.classList.add('out'); B.done = true; resolve();
    const gone = () => { if (root.parentNode) root.remove(); };
    root.addEventListener('transitionend', gone, { once: true }); setTimeout(gone, 1200);
  }, 260);
}
function tick(ts) {
  if (finished) return;
  requestAnimationFrame(tick);
  const now = performance.now(); poll(now);
  const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts;
  const target = total();
  shown += (target - shown) * (1 - Math.exp(-dt * 6));                                       // la barra insegue il carico vero, senza scatti
  if (target - shown < 0.002) shown = target;
  draw();
  if (shown >= 1 && now - T0 >= MIN) finish();
}
draw(); requestAnimationFrame(tick);
})();
