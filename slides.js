/* =====================================================================
   slides.js — le piste in gara nella casella PLAY: una dietro l'altra, cambio ogni 2,6 secondi.
   Le immagini sono le stesse foto di gara di Season e Practice (assets/tiles/gp_<id>.webp, fatte da tools/art/gare.js).
   Slides.show(elemento) li mette dentro a quell'elemento · Slides.hide()
   ===================================================================== */
(function () {
'use strict';
const HOLD = 2600, FADE = 450;
// una foto di gara per ogni circuito (assets/tiles/gp_<id>.webp), nell'ordine del calendario, una dietro l'altra
const EV = (window.APEX_TRACKS || []).map((t, i) => ({ f: 'gp_' + t.id, label: t.gp, x: .5, dx: i % 2 ? -1 : 1, dy: 0 }));
let root = null, cap = null, on = false, cur = null, timer = 0, seq = 0, ie = 0;
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

function build() { root = document.getElementById('slides'); cap = document.getElementById('slideCap'); addEventListener('resize', () => { if (on && cur) place(cur); }); document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (on && !document.hidden) timer = setTimeout(next, HOLD); }); }
const pick = () => EV[ie++ % EV.length];
function place(o) {                                                          // l'immagine copre lo schermo con un margine: lo scorrimento non scopre mai i bordi
  const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, d = o.s, SH = Math.max(h, w * 0.75) * 1.07, SW = SH * 4 / 3, len = Math.min(w, h) * 0.05, n = Math.hypot(d.dx, d.dy) || 1;
  const at = q => 'translate3d(' + Math.max(w - SW, Math.min(0, w * 0.5 - d.x * SW - q * d.dx / n * len)).toFixed(1) + 'px,' + Math.max(h - SH, Math.min(0, -SH * 0.012 - q * d.dy / n * len * 0.3)).toFixed(1) + 'px,0)';
  o.el.style.width = SW.toFixed(0) + 'px'; o.el.style.height = SH.toFixed(0) + 'px'; const t = o.an ? o.an.currentTime : 0; if (o.an) o.an.cancel(); o.el.style.transform = at(0);
  if (!still() && o.el.animate) { o.an = o.el.animate([{ transform: at(-1) }, { transform: at(1) }], { duration: HOLD + FADE * 2, direction: 'alternate', iterations: Infinity, easing: 'linear' }); o.an.currentTime = t || 0; }
}
function go(s) {
  clearTimeout(timer); const my = ++seq, im = new Image(); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.src = 'assets/tiles/' + s.f + '.webp';
  const ready = () => {
    if (my !== seq || !on) return; const old = cur; cur = { s, el: im, an: null }; root.appendChild(im); place(cur); void im.offsetWidth; im.classList.add('in');
    if (old) { setTimeout(() => { if (old.an) old.an.cancel(); old.el.remove(); }, FADE + 60); }
    if (cap) { cap.innerHTML = ''; const b = document.createElement('b'); b.textContent = s.label; cap.append(b); cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop'); }
    timer = setTimeout(next, HOLD); new Image().src = 'assets/tiles/' + EV[ie % EV.length].f + '.webp';      // la prossima è già pronta
  };
  im.onload = () => (im.decode ? im.decode().then(ready, ready) : ready()); im.onerror = () => { if (my === seq && on) timer = setTimeout(next, 1500); };
}
function next() { if (!on || document.hidden) return; go(pick()); }
window.Slides = {
  show(box) { if (!root) build(); on = true; root.classList.remove('hidden'); if (root.parentNode !== box) box.prepend(root); if (!cur) next(); else place(cur); },
  hide() { if (!on) return; on = false; seq++; clearTimeout(timer); root.classList.add('hidden'); document.body.appendChild(root); if (cur && cur.an) cur.an.cancel(); [...root.querySelectorAll('img')].forEach(e => e.remove()); cur = null; },
  next, get on() { return on; }, EV
};
})();
