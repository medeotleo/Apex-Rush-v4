# Auto 3D: la tua cartella

Metti qui i modelli 3D delle auto. Il gioco **non li converte**: li carica così come sono (geometria e texture, anche 4K) e li mostra nella giostra della Home al posto dell'auto a cubetti di quella scuderia.

## Nome del file = scuderia

Il nome del file (senza estensione) può essere uno qualsiasi di quelli della riga; maiuscole, spazi e simboli non contano, e un prefisso `f1_voxel_` viene ignorato (`f1_voxel_ferrari.glb` = `ferrari.glb`):

| Scuderia | Nome del file |
|---|---|
| Aston Martin | `aston` · `aurora` · `astonm` |
| Audi | `audi` · `vortex` |
| Williams | `williams` · `solaris` |
| Alpine | `alpine` · `titan` |
| McLaren | `mclaren` · `cobalt` |
| Mercedes | `mercedes` · `ember` |
| Racing Bulls (sigla RB RACING) | `racingbulls` · `zephyr` |
| Ferrari | `ferrari` · `mistral` |
| Haas | `haas` · `obsidian` |
| Red Bull (sigla RED BULL) | `redbull` · `falcon` |
| Cadillac | `cadillac` · `orion` |

Esempio: `assets/models/mercedes.glb`. Se ci sono più file per la stessa scuderia vince il primo in quest'ordine: `glb`, `gltf`, `fbx`, `obj`. Una scuderia senza file resta com'era (auto a cubetti del gioco).

In questa cartella ci sono già gli 11 GLB delle livree voxel (`mercedes.glb`, `ferrari.glb`…, circa 11,5 MB l'uno): per cambiarne uno basta sostituire il file con lo stesso nome.

## Formati

- **GLB / GLTF**: il migliore. In Blender: File > Export > glTF 2.0, formato *glTF Binary (.glb)*. Lascia spenta la compressione Draco (non è supportata).
- **FBX**: File > Export > FBX, *Path Mode: Copy* e il pulsante accanto acceso (*Embed Textures*), così le texture stanno dentro il file. In alternativa metti le texture nella stessa cartella.
- **OBJ**: serve anche il `.mtl` con lo stesso nome (e le texture) nella stessa cartella.
- **.blend e .max non si possono leggere dal browser**: esportali prima in uno dei formati qui sopra.

## Consigli

- Nel file deve esserci **solo l'auto** (niente pista, pavimento, luci o telecamere).
- Il gioco la **gira da solo** (muso in avanti, tetto in alto), la porta alla stessa lunghezza delle altre auto, la appoggia a terra e la centra. Se la gira male, scrivi accanto al modello un file con lo stesso nome e estensione `.cfg`, per esempio `mercedes.cfg`:
  `{ "nose": "+z", "up": "+y", "scale": 1 }`
  `nose` = l'asse del modello (x, y o z, con + o -) che punta verso il muso; `up` = l'asse che punta in alto; `scale` = ingrandimento extra (1 = normale).
- I materiali PBR (metallo, ruvidità, normal map) funzionano; la luce è quella della giostra.
- Più il modello è pesante, più l'avvio e la giostra sono lenti: le livree qui dentro hanno circa 200 mila triangoli l'una; per le auto del menu bastano anche 100-300 mila triangoli e texture 2K.

## Come si avvia

Dai file locali (`file://`) il browser blocca il caricamento: serve un piccolo server. Dalla cartella del gioco: `python3 -m http.server 8000`, poi apri `http://localhost:8000`. Il server di Python mostra l'elenco della cartella, quindi vale anche la sigla della scuderia (`rbracing`). Con un server che non mostra l'elenco (alcuni hosting) il nome deve essere la key o il nome reale della tabella (`ember.glb`, `mercedes.glb`).
Il gioco importa i modelli uno alla volta, prima quello della scuderia selezionata, mostrando un avviso all'inizio e uno alla fine (o il motivo se un file non va). Con gli 11 GLB qui dentro servono circa 4 secondi.

## Cosa non cambia

- Le auto della **gara** (vista dall'alto) restano le immagini in `assets/cars/<scuderia>.png`.
- La scheda **CUSTOM** continua a lavorare sull'auto a cubetti: un modello importato nella giostra non si può ridipingere da lì.
