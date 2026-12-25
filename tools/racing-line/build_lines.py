#!/usr/bin/env python3
"""Linee ideali per il Racing Line Assist: dati dei circuiti reali → scostamento laterale u(s) sulla pista del gioco.

Uso:   python3 -I tools/racing-line/build_lines.py  <cartella TUMFTM/racetrack-database>  [cartella di uscita = assets/lines]

Fonte (dati aperti, LGPL-3.0): TUMFTM/racetrack-database. Per ogni circuito: mezzeria (OpenStreetMap, lisciata), larghezza della pista a destra e
a sinistra (da immagini satellitari) e una linea da corsa calcolata con l'ottimizzazione "minima curvatura" (global_racetrajectory_optimization).
NON è telemetria di un giro vero: è la linea geometricamente ideale (la traiettoria più dolce entro i bordi pista).

Come si arriva alla pista del gioco (le coordinate assolute NON si sovrappongono):
  1. la mezzeria del gioco (tracks.js, già tratta dai tracciati reali) e quella TUM si riducono alla stessa funzione "curvatura lungo la pista":
     la correlazione dà verso di percorrenza e punto di partenza, una similitudine (rotazione/scala/traslazione, con specchiatura se serve) rifinita
     con un ICP dà la corrispondenza grossolana e lo scarto in metri tra le due mezzerie;
  2. una DTW (allineamento elastico) sulla curvatura affina la corrispondenza lungo la pista, così i punti di corda cadono dove cadono nel gioco;
  3. la linea TUM diventa scostamento dalla *sua* mezzeria diviso per la mezza larghezza TUM da quel lato: u ∈ [-1, 1] (+ = destra nel senso di marcia
     del GIOCO, ±1 = bordo pista); u(s), con s = frazione del giro (0 = linea del traguardo), va in assets/lines/<id>.json.
Dove le due geometrie non coincidono (layout cambiato dopo i dati TUM) u vale null: lì il gioco calcola la linea dalla geometria.
Le piste senza dati aperti affidabili hanno un JSON con solo source:"auto".
"""
import json, re, sys, os
import numpy as np
from scipy.ndimage import gaussian_filter1d

U_M = 6.207                        # unità di gioco per metro (come nel gioco)
M = 2048                           # campioni per giro per l'allineamento
RES_MAX = 9.0                      # m: oltre questo scarto tra le due mezzerie il punto è "non corrispondente"
DIR_MAX = 0.35                     # rad (20°): idem per lo scarto di direzione
AUTO_IF = 0.30                     # se più di questa quota del giro non corrisponde, la pista usa solo il calcolo automatico
SRC = 'TUMFTM/racetrack-database (LGPL-3.0): mezzeria OpenStreetMap + larghezze da immagini satellitari + linea a minima curvatura'
NAMES = {1: 'Melbourne', 2: 'Shanghai', 3: 'Suzuka', 4: 'Sakhir', 7: 'Montreal', 9: 'Catalunya', 10: 'Spielberg', 11: 'Silverstone', 12: 'Spa',
         13: 'Budapest', 14: 'Zandvoort', 15: 'Monza', 19: 'Austin', 20: 'MexicoCity', 21: 'SaoPaulo', 24: 'YasMarina'}

def game_tracks(path):
    out = []
    for blk in open(path, encoding='utf8').read().split('\n  {id:')[1:]:
        m = re.match(r'(\d+),gp:"([^"]*)",circuit:"([^"]*)"', blk)
        w = float(re.search(r'\bw:([\d.]+)', blk).group(1))
        pts = np.array([float(v) for v in re.search(r'pts:\[([^\]]*)\]', blk).group(1).split(',')]).reshape(-1, 2) / U_M
        out.append(dict(id=int(m.group(1)), gp=m.group(2), circuit=m.group(3), w=w, pts=pts))
    return out

def arclen(P):                      # P chiusa (primo punto non ripetuto): lunghezze cumulate (n+1)
    return np.concatenate([[0], np.cumsum(np.hypot(*(np.roll(P, -1, 0) - P).T))])

def resample(P, n):                 # n punti equidistanti lungo la curva chiusa
    c = arclen(P); L = c[-1]; t = np.arange(n) * L / n; Q = np.vstack([P, P[:1]])
    return np.stack([np.interp(t, c, Q[:, 0]), np.interp(t, c, Q[:, 1])], 1), L

def tangent(P):
    d = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    return d / np.maximum(np.hypot(*d.T), 1e-9)[:, None]

def curvature(P, sig):              # curvatura con segno (1/m), lisciata; + = a destra nel sistema del gioco (y in giù)
    T = np.roll(P, -1, 0) - P; T /= np.maximum(np.hypot(*T.T), 1e-9)[:, None]
    cr = np.roll(T[:, 0], -1) * T[:, 1] * 0 + T[:, 0] * np.roll(T[:, 1], -1) - T[:, 1] * np.roll(T[:, 0], -1)
    dt = np.arctan2(cr, T[:, 0] * np.roll(T[:, 0], -1) + T[:, 1] * np.roll(T[:, 1], -1))
    return gaussian_filter1d(dt / np.hypot(*(np.roll(P, -1, 0) - P).T).mean(), sig, mode='wrap')

def umeyama(X, Y):                  # similitudine (R, s, t) che porta X su Y (senza specchiatura): Y ≈ s R X + t
    mx, my = X.mean(0), Y.mean(0); Xc, Yc = X - mx, Y - my
    U, S, Vt = np.linalg.svd(Yc.T @ Xc / len(X)); D = np.eye(2)
    if np.linalg.det(U) * np.linalg.det(Vt) < 0: D[1, 1] = -1
    R = U @ D @ Vt; s = np.trace(np.diag(S) @ D) / Xc.var(0).sum()
    return R, s, my - s * R @ mx

def nearest_window(Q, P, j0, win):  # per ogni Q[i] il punto di P più vicino tra gli indici j0[i]±win (P chiusa)
    n = len(P); j = np.empty(len(Q), int); d = np.empty(len(Q))
    for i in range(len(Q)):
        idx = (np.arange(-win, win + 1) + j0[i]) % n; dd = np.hypot(*(P[idx] - Q[i]).T); k = dd.argmin(); j[i] = idx[k]; d[i] = dd[k]
    return j, d

def coarse_align(G, T, force=None):
    """Correlazione della curvatura (4 casi: verso, specchiatura) + ICP con/senza specchiatura. G, T: mezzerie a M punti (metri)."""
    kg = curvature(G, 4); FG = np.fft.rfft(kg); best = None
    for rev in (False, True):
        for c in (1, -1):
            if force is not None and (rev, c) != force: continue       # force = (rev, c): caso già deciso (es. voto di maggioranza fra più giri)
            kt = c * curvature(T[::-1] if rev else T, 4)
            r = np.fft.irfft(FG * np.conj(np.fft.rfft(kt)), M); sh = int(r.argmax())
            v = r[sh] / (np.linalg.norm(kg) * np.linalg.norm(kt) + 1e-12)
            if best is None or v > best[0]: best = (v, rev, c, sh)
    corr, rev, c, sh = best
    Tr = T[::-1] if rev else T; res = None
    for mirror in (False, True):
        Tc = Tr * np.array([1, -1]) if mirror else Tr; jj = (np.arange(M) - sh) % M
        for it in range(6):
            R, s, t = umeyama(Tc[jj], G); jj, d = nearest_window(G, (s * (R @ Tc.T)).T + t, jj, 60 if it < 3 else 30)
        e = float(np.sqrt(np.mean(d ** 2)))
        if res is None or e < res['rms']: res = dict(mirror=mirror, jj=jj, rms=e, R=R, s=s, t=t, Tc=Tc)
    return dict(res, corr=float(corr), rev=rev, c=c)

def dtw(G, Gt, thG, thT, center, B=24, lam=0.3, sd=3.0, sth=0.05):
    """Allineamento elastico (monotono, passo 0..2 campioni) dei punti G[i] (M) sui punti TUM già trasformati Gt[j] entro ±B campioni dal centro c(i)
    (corrispondenza grossolana dell'ICP, srotolata). Costo = scarto di posizione (m, sd) + scarto di direzione (rad, sth): la direzione fissa la posizione
    lungo la pista dove la sola distanza è ambigua (in curva spostarsi di s lungo la mezzeria cambia la direzione di s/R). Ritorna j(i) frazionario."""
    n = len(G); c = np.round(np.unwrap(center.astype(float), period=n)).astype(int)
    nb = 2 * B + 1; INF = 1e18; D = np.full((n, nb), INF); P = np.zeros((n, nb), np.int16); dl = np.arange(-B, B + 1)
    def cost(i):
        j = (c[i] + dl) % n; dth = (thT[j] - thG[i] + np.pi) % (2 * np.pi) - np.pi
        return ((Gt[j] - G[i]) ** 2).sum(1) / sd ** 2 + dth ** 2 / sth ** 2
    D[0] = cost(0)
    for i in range(1, n):
        base = c[i] - c[i - 1]; ci = cost(i); best = np.full(nb, INF); arg = np.zeros(nb, np.int16)
        for step in (0, 1, 2):                                      # j(i) - j(i-1) = base + (δ - δ') = step  →  δ' = δ + base - step
            src = dl + base - step; ok = (src >= -B) & (src <= B); idx = np.clip(src + B, 0, nb - 1)
            cand = np.full(nb, INF); cand[ok] = D[i - 1][idx[ok]] + (0 if step == 1 else lam)
            m = cand < best; best[m] = cand[m]; arg[m] = idx[m]
        D[i] = best + ci; P[i] = arg
    k = int(D[-1].argmin()); path = np.zeros(n, int)
    for i in range(n - 1, -1, -1): path[i] = k; k = P[i][k]
    return gaussian_filter1d((c + dl[path]).astype(float), 4, mode='nearest')    # frazionario, srotolato (non modulo)

def main():
    tum, out = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'assets/lines')
    os.makedirs(out, exist_ok=True)
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here)); report = []
    for g in game_tracks(os.path.join(root, 'tracks.js')):
        tid = g['id']; meta = dict(id=tid, gp=g['gp'], circuit=g['circuit'])
        if tid not in NAMES:
            json.dump(dict(meta, source='auto', note="Nessun dato aperto affidabile per questo circuito: il gioco calcola la linea dalla geometria (larga in ingresso, vicino all'interno alla corda, larga in uscita). Per usare una linea tua aggiungi qui n e u come negli altri file."),
                      open(f'{out}/{tid}.json', 'w'), indent=1, ensure_ascii=False)
            report.append(dict(meta, source='auto')); print(f'{tid:2d} {g["circuit"][:34]:34s} auto'); continue
        nm = NAMES[tid]
        C = np.loadtxt(f'{tum}/tracks/{nm}.csv', delimiter=',', comments='#'); Rl = np.loadtxt(f'{tum}/racelines/{nm}.csv', delimiter=',', comments='#')
        if np.hypot(*(C[0, :2] - C[-1, :2])) < 1.0: C = C[:-1]
        if np.hypot(*(Rl[0] - Rl[-1])) < 1.0: Rl = Rl[:-1]
        Gm, Lg = resample(g['pts'], M); Tm, Lt = resample(C[:, :2], M)
        al = coarse_align(Gm, Tm); Tc = al['Tc']
        # DTW su posizione + direzione, poi si rifà la similitudine con la corrispondenza fine (2 giri)
        thG = np.arctan2(*tangent(Gm).T[::-1]); jf = al['jj'].astype(float)
        for _ in range(2):
            Tt_ = (al['s'] * (al['R'] @ Tc.T)).T + al['t']; Rt_ = (al['R'] @ tangent(Tc).T).T; thT = np.arctan2(Rt_[:, 1], Rt_[:, 0])
            jf = dtw(Gm, Tt_, thG, thT, np.round(jf).astype(int))
            jm = jf % M; j0 = np.floor(jm).astype(int); fr = (jm - j0)[:, None]
            Tcj = Tc[j0] * (1 - fr) + Tc[(j0 + 1) % M] * fr
            al['R'], al['s'], al['t'] = umeyama(Tcj, Gm)
        jm = jf % M; j0 = np.floor(jm).astype(int); fr = (jm - j0)[:, None]; Tcj = Tc[j0] * (1 - fr) + Tc[(j0 + 1) % M] * fr
        Gt = (al['s'] * (al['R'] @ Tcj.T)).T + al['t']                                   # punto TUM (specchiato se serve) corrispondente, nel riferimento del gioco
        d = np.hypot(*(Gt - Gm).T)                                                       # scarto tra le due mezzerie (m)
        # parametro TUM originale (metri sul percorso TUM, nel suo verso) per ogni punto: Tc è T o T rovesciato
        kT = (M - jm) % M if al['rev'] else jm
        tg = kT * (Lt / M)
        # linea da corsa TUM → scostamento con segno (+ = destra TUM) dalla mezzeria TUM densa (passo 1 m)
        nd = int(round(Lt)); Td, _ = resample(C[:, :2], nd); Tt = tangent(Td); Nr = np.stack([Tt[:, 1], -Tt[:, 0]], 1)   # normale destra (y in su)
        cc = arclen(C[:, :2]); sd = np.arange(nd) * cc[-1] / nd
        wR = np.interp(sd, cc, np.concatenate([C[:, 2], C[:1, 2]])); wL = np.interp(sd, cc, np.concatenate([C[:, 3], C[:1, 3]]))
        tj, off = [], []; k0 = int(np.hypot(*(Td - Rl[0]).T).argmin())
        for p in Rl:
            idx = (np.arange(-12, 80) + k0) % nd; k = idx[np.hypot(*(Td[idx] - p).T).argmin()]; k0 = k
            tj.append(k); off.append(float((p - Td[k]) @ Nr[k]))
        tj = np.unwrap(np.array(tj, float), period=nd); off = np.array(off); o = np.argsort(tj); tj, off = tj[o], off[o]
        offg = np.interp(tg % nd, np.concatenate([tj - nd, tj, tj + nd]), np.concatenate([off, off, off]))
        wRg = np.interp(tg % nd, sd, wR, period=nd); wLg = np.interp(tg % nd, sd, wL, period=nd)
        uT = np.where(offg >= 0, offg / np.maximum(wRg, 0.5), offg / np.maximum(wLg, 0.5))
        # lato: se la specchiatura (o il verso) cambia destra e sinistra, u cambia segno. Si decide dalla geometria: la linea ricostruita sul gioco
        # deve coincidere con la linea TUM portata nel riferimento del gioco
        Tg = tangent(Gm); Ng = np.stack([-Tg[:, 1], Tg[:, 0]], 1)                        # normale destra del gioco: (-sin, cos)
        Rt = Rl * np.array([1, -1]) if al['mirror'] else Rl
        Rg = (al['s'] * (al['R'] @ Rt.T)).T + al['t']
        def err(sg):
            u = sg * uT; pos = Gm + Ng * np.where(u >= 0, u * (wRg if sg > 0 else wLg), u * (wLg if sg > 0 else wRg))[:, None]
            return float(np.median([np.hypot(*(Rg - q).T).min() for q in pos[::8]]))
        e1, e2 = err(1), err(-1); sg = 1 if e1 <= e2 else -1
        u = np.clip(sg * uT, -1, 1)
        Rt_ = (al['R'] @ tangent(Tc).T).T; thT = np.arctan2(Rt_[:, 1], Rt_[:, 0])[np.round(jm).astype(int) % M]
        dth = np.abs((thT - thG + np.pi) % (2 * np.pi) - np.pi)
        bad = gaussian_filter1d(((d > RES_MAX) | (dth > DIR_MAX)).astype(float), 6, mode='wrap') > 0.05   # layout cambiato: non corrisponde
        u = gaussian_filter1d(u, 3, mode='wrap')                                         # ~8 m: toglie la scalettatura
        n = int(round(Lg / 5.0)); x = np.arange(n) / n * M
        uo = np.interp(x, np.arange(M + 1), np.concatenate([u, u[:1]])); bo = np.interp(x, np.arange(M + 1), np.concatenate([bad, bad[:1]]).astype(float)) > 0.5
        arr = [None if b else round(float(v), 3) for v, b in zip(uo, bo)]
        if bad.mean() > AUTO_IF:
            json.dump(dict(meta, source='auto', note=f'I dati TUM ({nm}) sono di un layout diverso da quello del gioco ({bad.mean() * 100:.0f}% del giro non corrisponde): il gioco calcola la linea dalla geometria.'),
                      open(f'{out}/{tid}.json', 'w'), indent=1, ensure_ascii=False)
            report.append(dict(meta, source='auto (layout TUM diverso)', tum=nm, bad_frac=round(float(bad.mean()), 3), len_game=round(Lg, 1), len_tum=round(Lt, 1)))
            print(f'{tid:2d} {g["circuit"][:30]:30s} {nm:11s} layout diverso ({bad.mean() * 100:.0f}% non corrisponde) → auto'); continue
        json.dump(dict(meta, source=SRC, files=f'tracks/{nm}.csv + racelines/{nm}.csv', method='linea a minima curvatura, allineata alla pista del gioco con correlazione di curvatura + ICP + DTW',
                       len_m=round(Lg, 1), n=n, note='u[k] a s = k/n del giro (0 = traguardo): scostamento dalla mezzeria / mezza larghezza di pista, + = destra nel senso di marcia, ±1 = bordo. null = layout diverso dai dati: lì vale il calcolo automatico.',
                       u=arr), open(f'{out}/{tid}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
        # qualità dell'allineamento lungo la pista: scarto di fase tra le curvature (m)
        kg = curvature(Gm, 4); kc = curvature(Tc, 4); kt = np.interp(jm, np.arange(M + 1), np.concatenate([kc, kc[:1]]))
        report.append(dict(meta, source='tum', tum=nm, rev=bool(al['rev']), mirror=bool(al['mirror']), corr=round(al['corr'], 3), rms_m=round(float(np.sqrt(np.mean(d ** 2))), 2),
                           p95_m=round(float(np.percentile(d, 95)), 2), len_game=round(Lg, 1), len_tum=round(Lt, 1), bad_frac=round(float(bo.mean()), 4),
                           umax=round(float(np.abs(uo[~bo]).max()), 3), sign=sg, side_err_m=round(min(e1, e2), 2),
                           kcorr=round(float(np.dot(kg, kt) / (np.linalg.norm(kg) * np.linalg.norm(kt))), 3)))
        r = report[-1]
        print(f'{tid:2d} {g["circuit"][:30]:30s} {nm:11s} rev={int(al["rev"])} mir={int(al["mirror"])} corr={r["corr"]:.2f} kcorr={r["kcorr"]:.3f} rms={r["rms_m"]:.1f}m p95={r["p95_m"]:.1f}m '
              f'L {Lg:.0f}/{Lt:.0f} null={r["bad_frac"]*100:.1f}% sign={sg} umax={r["umax"]}')
    json.dump(report, open(os.path.join(here, 'report.json'), 'w'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    main()
