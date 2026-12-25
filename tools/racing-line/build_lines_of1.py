#!/usr/bin/env python3
"""Linee ideali dai GIRI VERI: telemetria OpenF1 (qualifica, i 3 giri più veloci di piloti diversi) → scostamento laterale u(s) sulla pista del gioco.

Uso:   python3 -I tools/racing-line/build_lines_of1.py  <cartella raw>  [cartella di uscita = assets/lines]  [id,id,...]
       <cartella raw>: i file scaricati da fetch_of1.py (<id>_meta.json, <id>_loc0..2.json) — vedi tools/racing-line/fetch_of1.py

Dati: OpenF1 (https://openf1.org, API aperta): posizione x/y dell'auto ~4 volte al secondo (1 unità = 0,1 m) nel giro veloce di ogni pilota.
Per ogni circuito: la qualifica più recente disponibile (2026 dove c'è, altrimenti 2025) e i 3 giri più veloci di piloti diversi.

Dalla traiettoria alla pista del gioco (le coordinate assolute NON si sovrappongono):
  1. la traiettoria (rumorosa, a ~20 m di passo in rettilineo) si liscia con una spline in funzione della distanza e si chiude sul giro (il piccolo
     scarto traguardo-traguardo si assorbe nell'ultimo tratto);
  2. stessa procedura di build_lines.py: correlazione di curvatura + ICP (similitudine, con specchiatura se serve) + DTW su posizione e direzione
     → ogni punto della mezzeria del gioco ha il suo punto sulla traiettoria;
  3. u = distanza (in metri, con segno, + = destra nel senso di marcia) del punto dalla mezzeria / mezza larghezza di pista del gioco.
     I 3 giri si mediano (mediana) campione per campione.
Dove la traiettoria non corrisponde alla mezzeria (layout diverso) u vale null: lì il gioco calcola la linea dalla geometria.
Normalizzazione ("norm":"halfwidth"): u·(w/2) = metri di scostamento reali; hint.js li limita ai bordi con il margine dell'auto.
"""
import json, os, sys
from datetime import datetime
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import make_smoothing_spline
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_lines as B

LAM = 1500.0                      # smoothing spline (m^4): lunghezza d'onda di taglio ≈ 2π·LAM^¼ ≈ 40 m
RAMP_M = 400.0                    # il disallineamento laterale traguardo-traguardo si spalma sugli ultimi metri del giro
BAD_RES = 1.5                     # m: scarto laterale oltre la mezza larghezza + questo = la traiettoria è fuori dall'asfalto del gioco: la mezzeria del gioco
                                  # (tracciato aperto, approssimato) non coincide lì con la pista vera → il punto non si usa (null) e vale il calcolo automatico
DIR_MAX = 0.45                    # rad: scarto di direzione tra traiettoria e mezzeria oltre il quale non corrisponde
AUTO_IF = 0.30                    # oltre questa quota non corrispondente → pista solo "auto"
M = B.M
SRC = 'OpenF1 (api.openf1.org): telemetria di posizione dei 3 giri più veloci della qualifica {year} ({gp}), piloti #{drv}'

def iso(s): return datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()

def lap_curve(raw, tid, j, meta):
    """Traiettoria chiusa e liscia di un giro, in metri: ritorna (array k×2 equidistante, lunghezza)."""
    ent = meta['laps'][j]; loc = json.load(open(f'{raw}/{tid}_loc{j}.json'))
    t = np.array([iso(r['date']) for r in loc]); P = np.array([[r['x'], r['y']] for r in loc], float) * 0.1
    o = np.argsort(t); t, P = t[o], P[o]
    keep = np.concatenate([[True], np.diff(t) > 1e-3]); t, P = t[keep], P[keep]
    keep = np.concatenate([[True], np.hypot(*np.diff(P, axis=0).T) > 0.05]); t, P = t[keep], P[keep]       # fermi (nessuno spostamento): via
    ls = iso(ent['date_start']); le = ls + ent['dur']
    cum = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])                                 # ascissa curvilinea sulla traiettoria grezza
    sa, sb = float(np.interp(ls, t, cum)), float(np.interp(le, t, cum))
    if t[0] > ls + 0.5 or t[-1] < le - 0.5: raise ValueError('finestra incompleta')
    sx = make_smoothing_spline(cum, P[:, 0], lam=LAM); sy = make_smoothing_spline(cum, P[:, 1], lam=LAM)
    s = np.linspace(sa, sb, 6000); Q = np.stack([sx(s), sy(s)], 1)
    # chiusura: parte laterale dello scarto fine-inizio spalmata con una rampa sugli ultimi RAMP_M metri
    g = Q[-1] - Q[0]; t0 = Q[min(20, len(Q) - 1)] - Q[0]; t0 /= np.hypot(*t0); n0 = np.array([-t0[1], t0[0]]); gl = (g @ n0) * n0
    x = (s - sa); w = np.clip((x - (x[-1] - RAMP_M)) / RAMP_M, 0, 1); w = w * w * (3 - 2 * w)
    Q = Q - w[:, None] * gl
    Q = Q[:-1]                                                                                              # l'ultimo punto è il primo del giro successivo
    R, L = B.resample(Q, M)
    return R, L

def align(G, T, force=None):
    """Come in build_lines.py: ICP + DTW. Ritorna dict con Tc (traiettoria resa nel verso/specchio giusto), jm (indici frazionari), R,s,t, rev, mirror, corr."""
    al = B.coarse_align(G, T, force); Tc = al['Tc']
    thG = np.arctan2(*B.tangent(G).T[::-1]); jf = al['jj'].astype(float)
    for _ in range(2):
        Tt_ = (al['s'] * (al['R'] @ Tc.T)).T + al['t']; Rt_ = (al['R'] @ B.tangent(Tc).T).T; thT = np.arctan2(Rt_[:, 1], Rt_[:, 0])
        jf = B.dtw(G, Tt_, thG, thT, np.round(jf).astype(int), sd=6.0, sth=0.08)
        jm = jf % M; j0 = np.floor(jm).astype(int); fr = (jm - j0)[:, None]
        Tcj = Tc[j0] * (1 - fr) + Tc[(j0 + 1) % M] * fr
        al['R'], al['s'], al['t'] = B.umeyama(Tcj, G)
    al['jm'] = jf % M
    return al

def offsets(G, Tc, al):
    """Scostamento laterale (m, + = destra del gioco) e scarto di direzione della traiettoria dalla mezzeria G, e punti della traiettoria nel riferimento del gioco."""
    jm = al['jm']; j0 = np.floor(jm).astype(int); fr = (jm - j0)[:, None]
    Tcj = Tc[j0] * (1 - fr) + Tc[(j0 + 1) % M] * fr
    Gt = (al['s'] * (al['R'] @ Tcj.T)).T + al['t']
    Tg = B.tangent(G); Ng = np.stack([-Tg[:, 1], Tg[:, 0]], 1)
    off = ((Gt - G) * Ng).sum(1)
    Rt_ = (al['R'] @ B.tangent(Tc).T).T; thT = np.arctan2(Rt_[:, 1], Rt_[:, 0])
    thTi = np.arctan2(np.interp(jm, np.arange(M + 1), np.concatenate([Rt_[:, 1], Rt_[:1, 1]])), np.interp(jm, np.arange(M + 1), np.concatenate([Rt_[:, 0], Rt_[:1, 0]])))
    thG = np.arctan2(Tg[:, 1], Tg[:, 0]); dth = np.abs((thTi - thG + np.pi) % (2 * np.pi) - np.pi)
    return off, dth, Gt

def build(raw, tid, g, out, tum_dir=None):
    meta = json.load(open(f'{raw}/{tid}_meta.json'))
    G, Lg = B.resample(g['pts'], M); half = g['w'] / 2
    curves = []
    for j in range(len(meta['laps'])):
        try: curves.append((j,) + lap_curve(raw, tid, j, meta))
        except Exception as e: print(f'   giro {j}: {e}')
    if not curves: return None
    votes = {}                                           # verso/specchiatura: voto dei giri pesato con la correlazione (un giro isolato può sbagliare)
    for j, T, Lt in curves:
        a = B.coarse_align(G, T); votes[(a['rev'], a['c'])] = votes.get((a['rev'], a['c']), 0) + a['corr']
    force = max(votes, key=votes.get)
    offs, dths, info = [], [], []
    for j, T, Lt in curves:
        al = align(G, T, force); off, dth, Gt = offsets(G, al['Tc'], al)
        d = np.hypot(*(Gt - G).T)
        offs.append(off); dths.append(dth); info.append(dict(drv=meta['laps'][j]['driver'], dur=meta['laps'][j]['dur'], Lt=round(Lt, 1), corr=round(al['corr'], 3),
                                                             rev=bool(al['rev']), mirror=bool(al['mirror']), rms=round(float(np.sqrt(np.mean(d ** 2))), 2)))
    if not offs: return None
    rms = np.array([i['rms'] for i in info]); ok = rms <= np.maximum(rms.min() + 2.5, 1.5 * np.median(rms))   # un giro che non si allinea (rms enorme) si scarta
    offs = [o for o, k in zip(offs, ok) if k]; dths = [d for d, k in zip(dths, ok) if k]; info = [i for i, k in zip(info, ok) if k]
    offs = np.array(offs); dth = np.max(np.array(dths), 0)
    med = np.median(offs, 0)
    spread = np.median(np.abs(offs - med), 0)                                            # dispersione tra i giri (m), per il rapporto
    bad = gaussian_filter1d(((np.abs(med) > half + BAD_RES) | (dth > DIR_MAX)).astype(float), 6, mode='wrap') > 0.05
    u = gaussian_filter1d(np.clip(med / half, -1.15, 1.15), 3, mode='wrap')
    n = int(round(Lg / 5.0)); x = np.arange(n) / n * M
    uo = np.interp(x, np.arange(M + 1), np.concatenate([u, u[:1]])); bo = np.interp(x, np.arange(M + 1), np.concatenate([bad, bad[:1]]).astype(float)) > 0.5
    rep = dict(id=tid, gp=g['gp'], circuit=g['circuit'], year=meta['year'], session_key=meta['session_key'], laps=info, len_game=round(Lg, 1),
               bad_frac=round(float(bo.mean()), 4), spread_med_m=round(float(np.median(spread)), 2), spread_p90_m=round(float(np.percentile(spread, 90)), 2),
               umean=round(float(np.mean(med / half)), 3), out_of_track_frac=round(float(np.mean(np.abs(med) > half)), 4))
    if bad.mean() > AUTO_IF or float(np.median([i['rms'] for i in info])) > 9.0:
        rep['source'] = 'scartato'; return rep, None, med
    arr = [None if b else round(float(v), 3) for v, b in zip(uo, bo)]
    drv = ','.join(str(i['drv']) for i in info)
    js = dict(id=tid, gp=g['gp'], circuit=g['circuit'], source=SRC.format(year=meta['year'], gp=meta['circuit'], drv=drv), session_key=meta['session_key'],
              method='posizione x/y OpenF1 dei 3 giri più veloci (spline di smoothing), allineata alla mezzeria del gioco con correlazione di curvatura + ICP + DTW; mediana dei 3 giri',
              lap_times=[round(i['dur'], 3) for i in info], len_m=round(Lg, 1), n=n, norm='halfwidth',
              note='u[k] a s = k/n del giro (0 = traguardo): scostamento dalla mezzeria / mezza larghezza di pista (w/2), + = destra nel senso di marcia, ±1 = bordo. null = layout diverso dai dati: lì vale il calcolo automatico.',
              u=arr)
    return rep, js, med

def main():
    raw = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'assets/lines'
    only = [int(a) for a in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
    os.makedirs(out, exist_ok=True)
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here)); report = []
    for g in B.game_tracks(os.path.join(root, 'tracks.js')):
        tid = g['id']
        if only and tid not in only: continue
        if not os.path.exists(f'{raw}/{tid}_meta.json'): print(f'{tid:2d} {g["circuit"][:30]:30s} nessun dato'); continue
        r = build(raw, tid, g, out)
        if r is None: print(f'{tid:2d} nessun giro utilizzabile'); continue
        rep, js, med = r
        report.append(rep)
        print(f'{tid:2d} {g["circuit"][:28]:28s} {rep["year"]} corr={[i["corr"] for i in rep["laps"]]} rms={[i["rms"] for i in rep["laps"]]} '
              f'disp={rep["spread_med_m"]}/{rep["spread_p90_m"]}m null={rep["bad_frac"] * 100:.1f}% fuori={rep["out_of_track_frac"] * 100:.1f}% u̅={rep["umean"]} {"" if js else "SCARTATO"}')
        if js: json.dump(js, open(f'{out}/{tid}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(report, open(os.path.join(out, '_report_of1.json'), 'w'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    main()
