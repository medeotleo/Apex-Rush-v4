Auto di CUSTOM (assets/carhi/<scuderia>.js): i cubetti da 1,5 cm dei GLB di assets/models/.

1) python3 hires.py        legge assets/models/<nome>.glb (le facce del GLB sono rettangoli di cubetti da 1,5 cm: ogni faccia
                           esposta indica il cubetto che sta dietro; le ruote, mesh lisce, sono campionate e riempite)
                           e scrive hr_<scuderia>.npz nella cartella corrente (celle del guscio + ruote).
2) python3 hires_build.py  legge hr_*.npz: riempie l'interno, simmetrizza, assegna i 20 pannelli (60..79) prendendoli dal
                           modello di serie carmodel.js (cella più vicina), aggiunge il casco e scrive assets/carhi/<chiave>.js
                           (window.CARHI.<chiave> = {W:133,D:355,H:80,vs:0.015,half:67,n,data}: stessa codifica RLE di carmodel.js).
Serve: numpy, scipy, trimesh. Nome GLB -> chiave del gioco: mercedes=ember, redbull=falcon, williams=solaris, aston=aurora,
alpine=titan, haas=obsidian, racingbulls=zephyr, audi=vortex, cadillac=orion, mclaren=cobalt, ferrari=mistral.
Se cambi i dati, alza HI_VER in custom.js: le livree salvate con la versione vecchia non combaciano più e vengono scartate.
Coordinate: cella hi-res (x,lunghezza,altezza) -> cella del modello di serie = (0,6x+1,9 ; 0,6y+0,9 ; 0,6z+0,3), usata da CarGen.bakeFor
per campionare la livrea baked della Mercedes (HI2OLD in cargen.js).
