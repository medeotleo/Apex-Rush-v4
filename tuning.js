/* =====================================================================
   TUNING — tutti i valori regolabili di comandi, sterzo, scia, aria sporca e gomme, in un punto solo.
   Origine di ogni valore:  [FONTE] letto in una fonte   [CALCOLATO] ricavato da una fonte con un conto   [TEST] scelto provando il gioco
   ===================================================================== */
window.APEX_TUNING = {

  /* ---------- ZONE DI TOCCO INVISIBILI (frazioni dello schermo in orizzontale) ----------
     [CALCOLATO] misurate sullo screenshot: gioco da x 177 a 2379 e da y 235 a 1179. In verticale seguono i pulsanti. */
  touch: {
    steerRight: 0.351,        // verde: dal bordo sinistro a (950-177)/2202, a tutta altezza
    brakeLeft: 0.753,         // rosso: da (1835-177)/2202 fino a metà dello spazio tra BRAKE e GAS
    brakeTop: 0.545,          // rosso: da (750-235)/944 fino in fondo
    gasTop: 0.516,            // arancione: da (722-235)/944 fino in fondo, fino al bordo destro
    gap: 3                    // px minimi lasciati liberi accanto a TS, BOX e mappa
  },

  /* ---------- STERZO A SLIDER ----------  sterzata = centro·x + (1 - centro)·x^esponente, con x = corsa oltre la zona morta */
  steering: {
    deadZone: 0.05,           // [TEST] parte centrale della corsa che non sterza
    centreSlow: 0.10,         // [TEST] risposta diretta al centro nelle curve lente (1 = lineare)
    centreFast: 0.05,         // [TEST] risposta diretta al centro ad alta velocità
    powSlow: 2.2,             // [TEST] esponente nelle curve lente
    powFast: 3.0,             // [TEST] esponente ad alta velocità: più alto = centro più duro
    kmhSlow: 80,              // [TEST] sotto questa velocità valgono i valori "Slow"
    kmhFast: 280              // [TEST] sopra questa velocità valgono i valori "Fast"; in mezzo si passa gradualmente
  },

  /* ---------- SCIA ----------  distanza in METRI tra il muso di chi segue e la coda di chi precede */
  slipstream: {
    // [metri, quota di resistenza dell'aria tolta a chi segue]
    dragCut: [
      [0, 0.40],              // [TEST] sotto il punto più vicino studiato si tiene lo stesso valore
      [1.34, 0.40],           // [FONTE] Guerrero e Castilla 2020: caso più vicino, 0,25 lunghezze
      [5.35, 0.23],           // [FONTE] Canopy/Michelin: una lunghezza
      [10.7, 0.142],          // [FONTE] Guerrero e Castilla 2020: due lunghezze
      [27, 0.116],            // [CALCOLATO] arXiv 2405.11032: 0,32 s di distacco a 300 km/h = 27 m
      [104, 0.023],           // [CALCOLATO] +2,5 km/h a 1,25 s (telemetria 2024-25): 1-(320/322,5)^3
      [146, 0.019],           // [CALCOLATO] +2,0 km/h a 1,75 s
      [208, 0.009],           // [CALCOLATO] +1,0 km/h a 2,5 s
      [250, 0]                // [CALCOLATO] effetto finito oltre i 3 s a 300 km/h
    ],
    // [spostamento laterale in larghezze d'auto, quota di effetto che resta]
    dragSide: [
      [0, 1],
      [0.25, 0.55],           // [CALCOLATO] Newbon 2017: recupera circa 0,10 dei 0,22 persi
      [0.75, 0.20],           // [TEST] la fonte dice solo che a 0,75 larghezze il vantaggio c'è ancora
      [1.25, 0]               // [TEST] fuori dalla scia
    ],
    widenFrom: 5.35,          // [TEST] oltre questa distanza (m) la scia si allarga con la radice cubica della distanza
    smooth: 0.15              // [TEST] secondi: l'effetto entra ed esce gradualmente
  },

  /* ---------- ARIA SPORCA IN CURVA ----------  carico aerodinamico perso da chi segue */
  dirtyAir: {
    downforceCut: [
      [0, 0.30],              // [CALCOLATO] retta tra i due punti FIA prolungata fino a contatto
      [10, 0.20],             // [FONTE] FIA, vetture 2026 (via The Race): resta l'80% a circa 10 m
      [20, 0.10],             // [FONTE] FIA, vetture 2026 (via The Race): resta il 90% a circa 20 m
      [40, 0]                 // [TEST] la FIA ha studiato fino a 40 m ma i numeri non sono pubblici
    ],
    side: [
      [0, 1],
      [0.25, 0.5],            // [FONTE] Newbon 2017: perdita dimezzata a un quarto di larghezza
      [0.5, 0]                // [FONTE] Newbon 2017: carico recuperato oltre mezza larghezza
    ]
  },

  /* ---------- GOMME ---------- */
  tyres: {
    // ms persi per ogni giro di età (giro da 90 s), per severità della pista.
    // Media: [CALCOLATO] quartili del degrado stimato dall'Università Tecnica di Monaco sulle gare 2017-2019 (25% / mediana / 75%).
    // Morbida e dura: [CALCOLATO] stessi rapporti tra mescole che c'erano nel gioco (1,5 e 0,625), perché nei dati le mescole non si distinguono con chiarezza
    deg: { S: { bassa: 35, media: 68, alta: 120 }, M: { bassa: 23, media: 45, alta: 80 }, H: { bassa: 14, media: 28, alta: 50 } },
    feel: 1.1,                // [TEST] da tempo perso ad aderenza: tarato perché i secondi persi in pista siano quelli della tabella qui sopra (prima 2,8)
    grainMax: 0.035,          // [CALCOLATO] prima 0,09: ridotto quanto feel (1,1/2,8)
    blistMax: 0.086,          // [CALCOLATO] prima 0,22: ridotto quanto feel
    coldAt32: 0.06,           // [CALCOLATO] prima 0,12: tarato su 1,0 s persi nel giro con gomme fredde (parametro t_add_coldtires, Università di Monaco)
    gripWarn: 0.972,          // [CALCOLATO] avvisi sul grip: stesse proporzioni di prima sulla nuova scala
    gripBad: 0.937
  }
};
