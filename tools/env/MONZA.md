# Monza: dati usati da env_monza.js

«stimato» = la fonte non dà la misura. Scala 1 u = 0,161 m, 1 m = 9,31 pixel. Fattore di riduzione 1 : 1.

- Lunghezza, larghezza 10-12 m, 7 curve a destra e 4 a sinistra: [monzanet.it, il circuito](https://www.monzanet.it/en/?p=4265)
- Dislivello 12,8 m: [51GT3](https://www.51gt3.com/en/track/autodromo-nazionale-monza)
- Dislivello 20 m: [LapMeta](https://lapmeta.com/en/track/variation/192/track_map)
- Sopraelevata: raggio 320 m, 4.250 m: [monzanet.it, la Sopraelevata](https://www.monzanet.it/en/?p=4255)
- Bordo esterno 10,43 m, pendenza 80%: [Fortune Italia](https://www.fortuneita.com/2026/09/11/a-monza-il-futuro-corre-dal-1922/)
- Elenco e coperture delle tribune: [monzasport.it](https://www.monzasport.it/tribune-autodromo-di-monza/)
- Posizione delle tribune: [grandstandtickets.com](https://www.grandstandtickets.com/venues/autodromo-nazionale-monza)
- Posti di Prima Variante, Interno Parabolica e Garden; palazzina box 240 m: [Il Giorno](https://www.ilgiorno.it/monza-brianza/cronaca/autodromo-lavori-a-tutto-gas-nuove-tribune-gzl82mz6)
- Capienza 118.865: [Wikipedia](https://en.wikipedia.org/wiki/Monza_Circuit)
- Moduli box da 4 × 12,9 m: [monzasport.it, storia](https://win.monzasport.it/storia_autodromo_05.htm)
- Box allungati a 254,3 m, 60 moduli: [Storia dell'autodromo (BenzWorld)](https://www.benzworld.org/threads/the-history-of-the-monza-autodrome.1608014/)
- Corridoio box di 12 m, tre corsie: [monzanet.it, storia](https://www.monzanet.it/en/history/)
- Podio, passerella, torri del 1955, edificio a tre piani: [Lombardia Beni Culturali](https://lombardiabeniculturali.it/architetture/schede-complete/MI100-04725)
- Fino a 22 persone per sosta: [Mercedes-AMG F1](https://www.mercedesamgf1.com/news/box-box-pitstop-explained)
- Corsia veloce di 3,5 m al massimo: [regolamento FIA 2022, riportato](https://motorsports-regulations.com/?p=22537)
- 112 ettari di bosco: querco-carpineti, robinieti, quercia rossa, pineta: [Sherwood](https://www.rivistasherwood.it/t/gestione/aspetti-selvicolturali-e-fitosanitari-dei-soprassuoli-forestali-dell-autodromo-nazionale-di-monza-colpiti-da-eventi-meteorici-eccezionali-considerazioni-preliminari.html)
- Farnia e carpino bianco, robinia, specie esotiche: [parcomonza.org](https://www.parcomonza.org/natura/natura-parco.htm)
- Circa 10.000 alberi caduti a luglio 2023: [Il Giorno](https://www.ilgiorno.it/monza-brianza/cronaca/lautodromo-sara-piu-verde-48f8b9bb)
- Densità: 110.000 alberi su 295 ettari: [Comune di Monza](https://trasparenza.comune.monza.it/export/sites/default/it/DOCUMENTI/monzaservizi/pgt/var_PGT_2012/Documento_Scoping_MONZA_marzo_2014.pdf)
- Gara alle 15:00 del 6 settembre 2026; 20-33 °C previsti: [MotorBox](https://www.motorbox.com/auto/sport/f1/gran-premi/f1-gp-italia-2026-monza-orari-meteo-risultati-circuito-dettagli)

Stime: posti = lunghezza / 0,5 m x file; verifica su Garden 833, Interno Parabolica 2.395, Prima Variante 6.501. Sopraelevata: raggio 320 e sviluppo 4.250 -> rettilinei 1.120 m.
Altezza del sole in scena = 20 + 0,75 x altezza vera (tra 20 e 62 gradi). Sprite: python3 make_atlas.py ../../assets/env

Per un altro circuito: nuovo file env_<nome>.js che registra Env.scenes[id] con build(B, o); in tracks.js si possono dare run (via di fuga) e bar (muro).

v019: tracciato e larghezza rifatti (10-12 m, minimo a 3.057 m dal via), auto a 5,5 × 1,9 m. Vedi tools/tracks/geo/GEOMETRIA.md e CIRCUITI.md.
