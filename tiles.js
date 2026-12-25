/* =====================================================================
   tiles.js — le caselle inclinate dei menu e i selettori a tendina.
   ---------------------------------------------------------------------
   Tiles(host, o) disegna una fila orizzontale di caselle alte. Una sola è scelta: larga, a colori, con la fascia rossa e il nome grande; le altre sono
   strette, in bianco e nero, col nome piccolo.
   Regola delle due pressioni: la prima sceglie, la seconda sulla stessa casella entra. Durante l'animazione (MS) le pressioni non contano.
   Le misure le calcola layout(): --w stretta, --W larga, --sl taglio (uguale per tutte, quindi l'angolo non cambia mentre si allargano).
   L'interno (.tl-in) è sempre largo --W ed è centrato: allargando la casella se ne scopre di più, senza deformarlo.
     o = { items(): [{ id, name, sub, img, html, top: [riga, riga], lock, dark }], enter(id, k), pick(id, k), big (quota della casella scelta) }
   Chips(host, [ { label, get(), list(), set(v), cls } | { label, text, act } ]) sono i pulsantini «etichetta + valore» con la tendina delle scelte.
   ===================================================================== */
(function () {
'use strict';
const MS = 280, GAP = 5, PAD = 18;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cv = document.createElement('canvas').getContext('2d');
const FONT = '"Formula1 Display", "Formula1", sans-serif';
const tw = (t, px, wt) => { cv.font = (wt || 700) + ' ' + px + 'px ' + (getComputedStyle(document.body).fontFamily || FONT); return cv.measureText(t).width; };
const ARROW = '<svg class="tl-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15L20 12z"/></svg>', LOCK = '<svg class="tl-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0110 0v3h1.500v11h-13V10zm2.500 0h5V7a2.500 2.500 0 00-5 0z"/></svg>';
const all = [];

window.Tiles = function (host, o) {
  let items = [], sel = 0, lock = 0, moving = 0, M = null, raf = 0;
  host.classList.add('tls'); host.innerHTML = '<div class="tls-in"></div>'; const row = host.firstChild;
  const els = () => row.children, A = {};

  const label = (t, i) => '<b>' + esc(t.name) + '</b>' + (t.sub ? '<small>' + esc(t.sub) + '</small>' : '');
  A.build = k => {
    items = o.items(); sel = Math.max(0, Math.min(items.length - 1, k == null ? sel : k));
    row.innerHTML = items.map((t, i) => '<button type="button" class="tl' + (t.lock ? ' lock' : '') + (t.cls ? ' ' + t.cls : '') + '" data-id="' + esc(t.id) + '">' +
      '<span class="tl-in">' + (t.img ? '<i class="tl-im" style="background-image:url(' + t.img + ')' + (t.pos ? ';background-position:' + t.pos : '') + '"></i>' : '') + (t.html || '') + '</span>' +
      (t.top ? '<span class="tl-top">' + t.top.map(x => '<i' + (x.c ? ' class="' + x.c + '"' : '') + '>' + esc(x.t || x) + '</i>').join('') + '</span>' : '') +
      '<span class="tl-s">' + esc(t.short || t.name) + '</span><span class="tl-b"><span class="tl-n">' + label(t) + '</span>' + (t.lock ? LOCK : ARROW) + '</span></button>').join('');
    [...els()].forEach((b, i) => { b.addEventListener('focus', () => { if (b.matches(':focus-visible') && i !== sel) A.pick(i, true); }); });
    if (o.built) o.built(row); mark(); A.layout();
  };
  const mark = () => [...els()].forEach((b, i) => { const on = i === sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });

  /* misure: se ci stanno, le caselle riempiono la riga; altrimenti hanno la larghezza minima che contiene i testi e la fila scorre */
  A.layout = () => {
    const n = items.length, C = host.clientWidth - 2 * PAD, F = host.clientHeight; if (!n || C < 50 || F < 50) return;
    const tall = F > C, H = Math.round(tall ? Math.min(F, C * 1.6) : Math.min(F, Math.max(C * .42, 240))), sl = Math.round(Math.min(H * .28, C * .11)), fs = C > 1000 ? 16 : 13;
    const words = t => Math.max(...String(t).split(/\s+/).map(x => tw(x, fs, 800)));
    let min = Math.max(...items.map(t => Math.max(words(t.short || t.name) + 2 * fs + (C > 1000 ? 8 : 0), t.top ? Math.max(...t.top.filter(x => x.c !== 'only').map(x => tw(x.t || x, fs - 1, 800))) + 26 : 0))) + sl; min = Math.ceil(min);
    let W = Math.round(C * (o.big || .44)), w = Math.floor((C + (n - 1) * (sl - GAP) - W) / (n - 1));
    if (w < min) { w = min; W = Math.round(Math.min(C, Math.max(C * .42, Math.min(H * 1.45, C * (tall ? .7 : .8)))));  W = Math.max(W, C - (n - 1) * (w - sl + GAP));}
    else if (w > W * .62) { W = Math.floor((C + (n - 1) * (sl - GAP)) / (1 + .62 * (n - 1))); w = Math.floor((C + (n - 1) * (sl - GAP) - W) / (n - 1)); }
    M = { H, sl, W, w, step: w - sl + GAP, C };
    row.style.cssText = '--w:' + w + 'px;--W:' + W + 'px;--sl:' + sl + 'px;--H:' + H + 'px;--tf:' + fs + 'px;height:' + H + 'px';
    items.forEach((t, i) => fit(i)); A.reveal(false); if (o.sized) o.sized(M);
  };
  // il nome grande sta sempre per intero: carattere più piccolo o due righe
  const fit = i => {
    const b = els()[i]; if (!b || !M) return; const max = M.W - M.sl - (i ? 66 : 56), e = b.querySelector('.tl-n b'); const base = Math.max(17, Math.min(34, M.H * .1)), t = items[i].name, l = tw(t, base, 900);
    let px = base * Math.min(1, max / l), two = false; if (px < 16) { px = Math.min(17, base); two = true; } e.style.fontSize = px.toFixed(1) + 'px'; e.style.whiteSpace = two ? 'normal' : 'nowrap'; b.querySelector('.tl-n').style.maxWidth = max + 'px';
  };
  // la casella scelta resta tutta visibile, con un pezzo delle vicine
  A.reveal = smooth => {
    if (!M) return; cancelAnimationFrame(raf); const n = items.length, tot = M.W + (n - 1) * M.step, max = Math.max(0, tot + 2 * PAD - host.clientWidth), l = PAD + sel * M.step, r = l + M.W, peek = Math.min(M.step, (host.clientWidth - M.W) / 2);
    const from = host.scrollLeft; let to = from; if (l - peek < from) to = l - peek; else if (r + peek > from + host.clientWidth) to = r + peek - host.clientWidth; to = Math.max(0, Math.min(max, to));
    if (!smooth || Math.abs(to - from) < 1) { host.scrollLeft = to; return; }
    const t0 = performance.now(), f = now => { const p = Math.min(1, (now - t0) / MS), e = 1 - Math.pow(1 - p, 3); host.scrollLeft = from + (to - from) * e; if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  };
  A.busy = () => performance.now() < lock || moving > performance.now();       // moving: finché la casella si allarga davvero (telefoni lenti compresi), al massimo 900 ms
  A.hold = ms => { lock = performance.now() + (ms || MS); };
  A.pick = (i, force) => { if (i === sel || !items[i] || (A.busy() && !force)) return false; sel = i; A.hold(MS + 20); if (els()[i].offsetWidth) moving = performance.now() + 900; mark(); A.reveal(true); if (o.pick) o.pick(items[i].id, i); return true; };
  A.press = i => { if (A.busy()) return; if (i !== sel) { A.pick(i); return; } if (o.enter) o.enter(items[i].id, i); };
  A.move = d => { const r = A.pick(Math.max(0, Math.min(items.length - 1, sel + d))); if (r) els()[sel].focus({ preventScroll: true }); return r; };
  A.enter = () => A.press(sel);
  A.name = (i, name, sub) => { const t = items[i], b = els()[i]; if (!t || !b) return; t.name = name; t.sub = sub; b.querySelector('.tl-n').innerHTML = label(t); fit(i); };
  A.select = i => { sel = Math.max(0, Math.min(items.length - 1, i)); mark(); A.reveal(false); };
  Object.defineProperties(A, { sel: { get: () => sel }, id: { get: () => items[sel] && items[sel].id }, items: { get: () => items }, M: { get: () => M }, row: { get: () => row } });
  row.addEventListener('transitionend', e => { if (e.propertyName === 'width' && e.target.classList.contains('on')) moving = 0; });
  row.addEventListener('click', e => { const b = e.target.closest('.tl'); if (!b || (o.veto && o.veto())) return; A.press([...els()].indexOf(b)); });
  host.addEventListener('wheel', e => { if (host.scrollWidth <= host.clientWidth + 2) return; cancelAnimationFrame(raf); if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { host.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  host.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
  new ResizeObserver(() => A.layout()).observe(host); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.layout());
  all.push(A); return A;
};

/* ------------------------------ pulsantini con tendina ------------------------------ */
let pop = null;
const closePop = () => { if (!pop) return false; pop.el.remove(); pop.btn.setAttribute('aria-expanded', 'false'); pop.btn.classList.remove('open'); pop = null; return true; };
function openPop(btn, c, done) {
  const menu = document.getElementById('menu'), L = c.list(), el = document.createElement('div'); el.className = 'pop' + (L.length > 6 ? ' many' : ''); el.setAttribute('role', 'listbox'); el.setAttribute('aria-label', c.label);
  el.innerHTML = L.map((x, i) => '<button type="button" role="option" aria-selected="' + !!x.on + '" class="' + (x.on ? 'on' : '') + '" data-i="' + i + '">' + (x.sw ? '<i class="pop-sw" style="background:' + x.sw + '"></i>' : '') + '<span>' + esc(x.t) + '</span>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</button>').join('');
  menu.appendChild(el); const m = menu.getBoundingClientRect(), r = btn.getBoundingClientRect(), top = r.bottom - m.top + 5;
  el.style.maxHeight = m.height - top - 10 + 'px'; el.style.top = top + 'px'; el.style.left = Math.max(10, Math.min(m.width - el.offsetWidth - 10, r.left - m.left)) + 'px';
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closePop(); c.set(L[+b.dataset.i].v); done(); btn.focus({ preventScroll: true }); });
  pop = { el, btn }; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('open'); const on = el.querySelector('.on') || el.firstChild; if (on) { on.scrollIntoView({ block: 'nearest' }); if (!document.body.classList.contains('is-touch')) on.focus(); }
}
document.addEventListener('pointerdown', e => { if (pop && !pop.el.contains(e.target) && !pop.btn.contains(e.target)) closePop(); }, true);
window.Chips = function (host, list) {
  host.classList.add('sels');
  const A = { draw() {
    host.innerHTML = list.map((c, i) => c.hide && c.hide() ? '' : c.info ? '<span class="sel-info">' + esc(c.info()) + '</span>' : '<button type="button" class="selb' + (c.cls ? ' ' + c.cls : '') + '" data-i="' + i + '"' + (c.list ? ' aria-haspopup="listbox" aria-expanded="false"' : '') + '><small>' + esc(c.label) + '</small><b>' + esc(c.get()) + '</b></button>').join('');
  } };
  host.addEventListener('click', e => { const b = e.target.closest('.selb'); if (!b) return; const c = list[+b.dataset.i]; if (c.act) { c.act(); return; } if (pop && pop.btn === b) { closePop(); return; } closePop(); openPop(b, c, A.draw); });
  return A;
};
// tastiera nella tendina aperta: true = tasto già usato
window.Chips.key = e => {
  if (!pop) return false; const b = [...pop.el.children], i = b.indexOf(document.activeElement);
  if (e.code === 'Escape') { const t = pop.btn; closePop(); t.focus(); } else if (/^Arrow(Up|Left)$/.test(e.code)) b[Math.max(0, i - 1)].focus(); else if (/^Arrow/.test(e.code)) b[Math.min(b.length - 1, i + 1)].focus(); else if (e.code === 'Enter' && i >= 0) b[i].click(); else if (e.code === 'Tab') return false;
  e.preventDefault(); return true;
};
window.Chips.close = closePop;
window.Tiles.all = all;
})();
