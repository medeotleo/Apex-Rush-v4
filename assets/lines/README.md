# Racing Line Assist: dati delle linee ideali

Un file per pista, `<id>.json` (id = numero della pista in `tracks.js`, 1..24). Li legge `hint.js` quando la pista viene caricata.

## Formato

```json
{ "id": 15, "source": "OpenF1 (...)", "session_key": 11357, "n": 1159, "norm": "halfwidth", "u": [-0.657, ...] }
```

- `u[k]` è lo scostamento dalla mezzeria nel punto `k/n` del giro (0 = traguardo), diviso per la mezza larghezza della pista del gioco (`w/2`): `-1` bordo sinistro, `0` mezzeria, `+1` bordo destro (destra = nel senso di marcia). I punti sono a circa 5 m uno dall'altro. Con `"norm":"halfwidth"` (tutti i file attuali) `u·(w/2)` sono metri veri; `hint.js` li limita ai bordi lasciando il margine dell'auto (`EDGE_MARGIN_M`). Senza `norm` (formato vecchio) `u` si moltiplica per il limite già ridotto.
- `null` in `u` = in quel tratto i dati non combaciano con l'asfalto del gioco: lì `hint.js` calcola la linea in automatico, agganciata ai punti reali vicini.
- `"source": "auto"` (senza `u`) = nessun dato affidabile: tutta la pista usa il calcolo automatico.

## Da dove vengono: giri veloci veri (OpenF1)

I dati sono la **posizione x/y dell'auto (circa 4 volte al secondo) nei 3 giri più veloci di piloti diversi della qualifica** di ogni circuito, da [OpenF1](https://openf1.org) (API aperta, `api.openf1.org`): la qualifica 2026 dove si è corsa, altrimenti 2025 (Bahrain e Jeddah, annullate nel 2026). Il file di ogni pista riporta anno, `session_key`, piloti e tempi dei giri.

Come si passa da una traiettoria alla pista del gioco (`tools/racing-line/build_lines_of1.py`): la traiettoria si liscia con una spline e si chiude sul giro; poi, come per i dati TUM, correlazione di curvatura + ICP (similitudine, con specchiatura se serve) + DTW su posizione e direzione la agganciano punto per punto alla mezzeria del gioco (le coordinate assolute non si sovrappongono); `u` è la distanza con segno dalla mezzeria / `w/2`. I tre giri si mediano (mediana); i piloti concordano mediamente entro 0,1-0,2 m.

| id | Pista | Fonte | Giro più veloce | Giro reale usato |
|---|---|---|---|---|
| 1 | Melbourne | OpenF1, qualifica 2026 | 1:18.518 | 86% |
| 2 | Shanghai | OpenF1, qualifica 2026 | 1:32.064 | 97% |
| 3 | Suzuka | OpenF1, qualifica 2026 | 1:28.778 | 99% |
| 4 | Sakhir | OpenF1, qualifica 2025 | 1:29.841 | 96% |
| 5 | Jeddah | OpenF1, qualifica 2025 | 1:27.294 | 90% |
| 6 | Miami | OpenF1, qualifica 2026 | 1:27.798 | 73% |
| 7 | Montreal | OpenF1, qualifica 2026 | 1:12.578 | 97% |
| 8 | Monaco | OpenF1, qualifica 2026 | 1:12.051 | 88% |
| 9 | Barcelona | OpenF1, qualifica 2026 | 1:14.679 | 94% |
| 10 | Spielberg | OpenF1, qualifica 2026 | 1:06.113 | 100% |
| 11 | Silverstone | OpenF1, qualifica 2026 | 1:28.111 | 87% |
| 12 | Spa-Francorchamps | OpenF1, qualifica 2026 | 1:44.361 | 100% |
| 13 | Budapest | OpenF1, qualifica 2026 | 1:17.207 | 96% |
| 14 | Zandvoort | OpenF1, qualifica 2026 | 1:11.163 | 99% |
| 15 | Monza | OpenF1, qualifica 2026 | 1:21.786 | 100% |
| 16 | Madrid | OpenF1, qualifica 2026 | 1:31.824 | 93% |
| 17 | Baku | OpenF1, qualifica 2026 | 1:42.526 | 85% |
| 18 | Singapore | OpenF1, qualifica 2026 | 1:31.373 | 70% |
| 19 | Austin | OpenF1, qualifica 2026 | 1:34.035 | 97% |
| 20 | Mexico City | OpenF1, qualifica 2026 | 1:16.514 | 100% |
| 21 | São Paulo | OpenF1, qualifica 2026 | 1:26.745 | 98% |
| 22 | Las Vegas | calcolo automatico | – | 0% |
| 23 | Lusail | OpenF1, qualifica 2026 | 1:21.695 | 82% |
| 24 | Yas Marina | OpenF1, qualifica 2026 | 1:23.956 | 94% |

«Giro reale usato» = quota del giro in cui la traiettoria vera sta sull'asfalto del gioco; nel resto (`null`) vale il calcolo automatico. La mezzeria del gioco è un tracciato aperto approssimato, non una mappa ufficiale: dove si discosta di qualche metro dalla pista vera (tipico sui rettilinei dei cittadini: Miami, Singapore, Lusail, Baku, Silverstone, Melbourne) la traiettoria uscirebbe dall'asfalto e quel tratto non si usa. A Las Vegas la geometria del gioco è troppo diversa dai dati (scarto > 14 m) e la pista usa solo il calcolo automatico.

Il confronto con la linea a minima curvatura di [TUMFTM/racetrack-database](https://github.com/TUMFTM/racetrack-database) (LGPL-3.0), usata nella versione precedente per 16 piste e rimasta come controllo con `tools/racing-line/build_lines.py`, dà la stessa forma generale (stesso lato in ogni curva) ma piloti veri e ottimo geometrico differiscono: ad esempio nelle curve lente i piloti "apexano" più tardi. I valori per pista (correlazione di curvatura, scarto dalla mezzeria, dispersione tra i 3 giri, quota `null`) sono in `tools/racing-line/report_of1.json`.

## Rigenerare o correggere

```bash
# 1) scarica i giri veloci (serve poter raggiungere api.openf1.org; ~15 minuti: l'API gratuita ammette poche richieste al minuto)
python3 -I tools/racing-line/fetch_of1.py raw_openf1
# 2) allinea alle piste del gioco e scrive assets/lines/<id>.json
python3 -I tools/racing-line/build_lines_of1.py raw_openf1 assets/lines
```

Per cambiare sessione (anno, qualifica o gara) modifica la tabella `TR` in `fetch_of1.py`. Per correggere una pista a mano, modifica `assets/lines/<id>.json` (stesso formato). Dopo ogni modifica alza `VERSION` in `sw.js`, altrimenti la versione offline continua a usare i file vecchi.
