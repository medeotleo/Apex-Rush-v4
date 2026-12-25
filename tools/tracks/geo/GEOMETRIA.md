# Geometria delle 24 piste

- Scala: 1 m = 6,207 unità, uguale in orizzontale, in verticale e tra i circuiti. Nessuna curva accorciata o raddrizzata.
- Mezzeria e larghezza: TUMFTM/racetrack-database (LGPL-3.0; OpenStreetMap + larghezza dalle immagini satellitari, un valore ogni 5 m).
- Mezzeria dei circuiti nuovi o cambiati: bacinger/f1-circuits (MIT).
- `ws` in tracks.js = distanza tra le righe bianche in metri, un valore ogni 3-4 m. Cordoli, vie di fuga, ghiaia e corsia box sono a parte.

| Gruppo | Circuiti | Mezzeria | Larghezza |
|---|---|---|---|
| A | 2, 3, 4, 7, 10, 11, 12, 13, 15, 19, 20, 21 | TUM, allineata alla mappa GeoJSON | misurata |
| B | 1, 9, 14, 24 | GeoJSON (tracciato attuale) | misurata da TUM; i tratti rifatti sono stimati (2-11 % del giro) |
| C | 5, 6, 8, 16, 17, 18, 22, 23 | GeoJSON | **stimata**: profilo a mano in build2.py (`W`), ancorato ai valori pubblicati |

Ancore del gruppo C: Baku 7,6 m al castello e fino a 13 m; Madrid 12 m, 12,5 m in curva 1, 13 m all'uscita della 3; Gedda minimo 11 m; Miami circa 12,3 m. Per Monaco, Singapore, Las Vegas e Lusail non ho trovato valori affidabili lungo il giro.

Monza (15): le larghezze satellitari sono riportate nei 10-12 m dichiarati dall'autodromo. Traguardo spostato: Monaco (+2.445 m rispetto al file di partenza) e Silverstone (+3.190 m: Hamilton Straight, non più il vecchio rettilineo).

Ordine degli script: build2.py (usa cmp.py e peaks.py; servono i due archivi in tum/ e bac/) → lines.py (racing line) → overlay.py (mappe di controllo) · corners.py elenca le curve in metri.

Licenze: i dati derivati da TUMFTM restano sotto LGPL-3.0 (https://github.com/TUMFTM/racetrack-database); f1-circuits è MIT.
