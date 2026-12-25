Strumento per rigenerare il casco del CUSTOM (non serve per giocare).

Serve Python 3 con numpy e scipy. Il file 3D di origine NON e' incluso (e' tuo): passa il percorso del GLB come primo argomento
(ANDREA_KIMI_ANTONELLI_2026_HELMET_FIRST_F1_WIN.glb, 25 mesh: guscio, visiera, ali, prese d'aria, viti).

  python3 -I vox_helmet.py <casco.glb> <cartella_uscita> [cella=0.0002]      ->  <cartella_uscita>/helmetdata.js  (copialo nella cartella principale)

La cella e' in unita del modello (il casco e' alto 0,04): 0.0002 da una griglia 188x268x202 (~169 mila cubetti di superficie, ~510 KB). Alla fine la griglia si riduce di 1,4 volte (HELM_RID) a 134x192x145: cubetti ben visibili, grandi come quelli dell'auto. Il gioco legge la misura dai dati.
Il GLB pesa 75 MB: con la variabile HELM_CACHE=/tmp/helm.pkl le parti lette si salvano e le volte dopo partono subito.

Cosa fa (vox_helmet.py, versione 2)
  - Guscio = mesh 3 + mesh 4 (la 4 riempie i ritagli della 3). Casco, visiera e bordo si chiudono e si riempie tutto: un solido senza cavita' ne' fessure.
  - Si svuota solo la zona dietro la lente (fondo scuro, Lining); il fondo e' un piatto nero che segue il bordo.
  - Si usa una meta' sola e si specchia: niente serratura della visiera, risultato simmetrico. Labbro del mento portato al raggio tipico e dietro la lente.
  - Superficie levigata (gauss 1,1), zone assegnate per vicinanza alla parte e poi levigate (gauss 2,4 sulla pelle), isole piccole assorbite.
  - 52 = aletta del mento (Chin wing). La lente resta una griglia liscia 65x11 disegnata da custom.js.
Se cambi casco: la pittura a mano salvata non combacia piu' (vedi growHelmPaint in custom.js).
