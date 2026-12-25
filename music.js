/* Musica dei menu: assets/audio/theme.mp3 (MP3 128 kbps, riproducibile ovunque), in loop senza stacco (la coda è già sfumata nell'inizio).
   Suona solo quando il gioco è nel menu (HOME, F1 CHAMPIONSHIP, PROVA LIBERA, BOX e pre-gara) e solo se l'audio e la musica sono attivi: appena parte la qualifica,
   una gara, la gara di prova o il giro libero sfuma e si ferma; tornando al menu riparte da dove era. Il volume passa da un GainNode (su iPhone element.volume non funziona).
   La musica prova a partire da sola appena il gioco si apre (dove il browser lo permette: Chrome/Edge sul computer, app installata); dove l'audio è bloccato fino a un gesto
   (iPhone, Safari, Chrome del telefono) l'elemento parte comunque, muto e già in riproduzione, e si sente al PRIMO contatto di qualunque tipo (tocco, trascinamento, tasto, rotella). */
const Music = (() => {
  const LEVEL = 0.8;                                   // volume a regime (0..1)
  let el = null, gain = null, routed = false, want = false, pauseT = 0, lastTry = 0, tries = 0;
  const KEY = 'apex.music';
  let on = (() => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } })();

  function build() {
    if (el) return;
    el = document.createElement('audio');
    el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', '');
    el.src = window.Boot && Boot.url ? Boot.url('assets/audio/theme.mp3') : 'assets/audio/theme.mp3';       // già scaricata dalla schermata di caricamento (boot.js)
    el.volume = 1;
  }
  function route() {                                   // collega l'elemento al contesto audio del gioco (volume e dissolvenze)
    if (routed || !window.Snd) return;
    try { Snd.init(); } catch (e) {}
    const c = Snd.ctx; if (!c) return;
    try {
      const src = c.createMediaElementSource(el);
      gain = c.createGain(); gain.gain.value = 0;
      src.connect(gain); gain.connect(c.destination);
      routed = true;
    } catch (e) { routed = false; }
  }
  const vol = () => (window.Snd && Snd.vol ? Snd.vol.music : 1);          // volume della musica scelto nelle Impostazioni (0..1)
  function setLevel(v, tc) {
    if (routed && gain) { const t = Snd.ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(v, t, tc); }
    else if (el) el.volume = Math.max(0, Math.min(1, v));
  }
  function play() {
    build(); route();
    if (window.Snd) Snd.resume();
    clearTimeout(pauseT);
    setLevel(LEVEL * vol(), 0.45);
    if (userGesture && el.muted) el.muted = false;                           // era partita muta in attesa del primo gesto: ora si sente
    if (el.paused) {
      lastTry = performance.now(); tries++;
      const p = el.play();
      if (p && p.catch) p.catch(() => { if (!userGesture && el) { el.muted = true; try { const q = el.play(); if (q && q.catch) q.catch(() => {}); } catch (e) {} } });   // bloccata: riprova muta (sempre permesso), così è già in riproduzione quando arriva il gesto
    }
  }
  function stop() {
    if (!el) return;
    setLevel(0, 0.09);
    clearTimeout(pauseT);
    pauseT = setTimeout(() => { if (!want && el && !el.paused) el.pause(); }, 600);
  }
  // chiamata a ogni frame: w = «adesso deve suonare» (menu + audio attivo); le transizioni partono solo al cambio
  function sync(w) {
    w = !!w && on && !document.hidden;
    if (w === want) {
      if (w && el && el.paused && performance.now() - lastTry > 1500 && (userGesture || tries < 3)) play();   // il browser aveva rifiutato: riprova ogni tanto (prima del gesto solo poche volte, per non riempire la console)
      return;
    }
    want = w;
    if (w) play(); else stop();
  }
  let userGesture = false;
  function gesture() { userGesture = true; if (want) play(); }
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'wheel']) document.addEventListener(ev, gesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { want = false; stop(); } });
  return {
    sync,
    refresh() { if (want && el && !el.paused) setLevel(LEVEL * vol(), 0.08); },
    get on() { return on; },
    setOn(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (!on) { want = false; stop(); } },
    get playing() { return !!el && !el.paused; },
    get level() { return routed && gain ? gain.gain.value : el ? el.volume : 0; },
    get el() { return el; }
  };
})();
window.Music = Music;
