Strumenti per rigenerare corpi, acconciature e teste del CUSTOM (non servono per giocare).

Servono Python 3 con numpy e scipy. I file 3D di origine NON sono inclusi (sono tuoi): mettili in questa cartella con questi nomi
(o passa il percorso come primo argomento dello script).

  figs.glb              le due figure con scheletro (maschio + femmina, pose con braccia lungo i fianchi)
  hairmael.glb          le 12 acconciature maschili
  hairfemale.glb        le 12 acconciature femminili
  Human_Head_pack.glb   le 11 teste (Man01-06, Women01-05) con gli occhi come mesh separate

Tutto è a cubetti da 0,4 cm (R = 2 in vox_fig.py, vox_hair.py, vox_hair_f.py, vox_head.py; con R = 1 tornano da 0,8 cm; 48 volte i cubetti da 1,5 cm della prima versione).
Il gioco legge la scala dai dati (pilotdata.js: c): per cambiare risoluzione basta rigenerare i quattro file con lo stesso R e alzare la versione dei dati in custom.js.

Corpi dei piloti  ->  ../../pilotdata.js
  python3 build_pilot.py
  gl.py        legge i GLB;  pose.py  applica lo scheletro (pose reale);  vox_fig.py  trasforma in cubetti (vox_fig.py: R, C, NX/NY/NZ)
  build_pilot.py  chiude e riempie i volumi, specchia la metà migliore, assegna a ogni cubetto la zona della tuta
                  (torace, spalle, maniche, fianchi, gambe, colletto, polsini, guanti, stivali) dai pesi dello scheletro
  La testa della figura serve solo a sapere dove stava: il gioco mette sopra il collo la testa scelta dal pacco teste.

Acconciature  ->  ../../hairdata.js (maschili) e ../../hairfdata.js (femminili)
  python3 vox_hair.py   [hairmael.glb]   [hairdata.js]
  python3 vox_hair_f.py [hairfemale.glb] [hairfdata.js]
  Ogni stile viene campionato in superficie, portato alla scala della testa di riferimento e salvato compresso.
  Il gioco (chargen.js, hairFromData) lo adatta alla testa scelta (larghezza, profondità, cima).

Teste  ->  ../../headdata.js
  python3 vox_head.py [Human_Head_pack.glb] [headdata.js]
  Nel pacco la testa è capovolta in z: lo script la raddrizza, la porta a una scala in proporzione al corpo (S), riempie il volume
  (con tappo sul collo), colora occhi (bianco + iride 2x2), sopracciglia e labbra e salva le misure usate dal gioco (cima, nuca, fronte, larghezza, bocca, collo, mento 'ch', riga degli occhi 'er').
  Il viso del pacco è quasi piatto (il naso sporge ~1,5 cubetti): lo script accorcia la mascella, restringe il moncone del collo all'80%,
  aggiunge il naso (fino a 3 cubetti), l'arcata sopra le sopracciglia e le labbra in rilievo.

Se cambi le dimensioni della griglia (NX, NY, NZ) o la scala del pilota, aggiorna anche CG.PK in chargen.js
(altezza del pilota in cubetti / 104) e alza la versione dei dati salvati in custom.js (defLook / migrate).

NOTA: i quattro file generati (pilotdata.js, hairdata.js, hairfdata.js, headdata.js) ora stanno in data/ e il gioco non li carica (DRIVER e SUIT sono stati tolti da CUSTOM).
Gli script scrivono ancora nella cartella principale del gioco: sposta i file in data/ o, per riattivare il pilota, seguine la procedura nel README.md del progetto («Riattivare DRIVER e SUIT»).
