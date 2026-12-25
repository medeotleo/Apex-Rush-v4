Livree 2026 delle 11 scuderie (non serve per giocare).

  gcc -O3 -shared -fPIC greedy.c -o greedy.so ; python3 build.py <uscita> [scuderia ...]     (numpy, scipy, Pillow)

  paint.py   una funzione per scuderia: colore in base alla posizione sull'auto (z coda-muso, y altezza, ax lato) + scritte (T). Solo disposizione dei colori e nomi sponsor in un carattere generico: nessun logo.
  geo.py     la forma a cubetti di ogni auto (grids.npz) e i pannelli
  build.py   scrive <uscita>/*.glb -> assets/models/ ; carhi/*.js -> assets/carhi/ ; spr/*.png (visione dall'alto usata in pista) -> assets/cars/
