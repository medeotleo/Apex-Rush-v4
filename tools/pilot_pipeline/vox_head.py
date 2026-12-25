# Converte le 11 teste del pacco "Human Head pack" (GLB: 6 uomini + 5 donne, viso + occhi) in cubetti da 0,8 cm -> headdata.js
# Uso: python3 vox_head.py [Human_Head_pack.glb] [headdata.js]
# Nel pacco: x = laterale, y = avanti, z = GIÙ (la testa è capovolta in z); 10 unità = 1 cubetto (la testa è larga ~20 cm).
import sys, os, base64, json, numpy as np
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import gl
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'Human_Head_pack.glb'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'headdata.js')
R = 2                                       # risoluzione: 1 = cubetti da 0,8 cm, 2 = da 0,4 cm. Le misure dei lineamenti qui sotto sono pensate in cubetti da 0,8 cm e si moltiplicano per R
S = 6.4 / 0.85 / R                          # unità del modello per cubetto: la testa è ingrandita di 1,25 e poi riportata a 0,85 (testa larga ~17 cm: in proporzione al corpo di ~2 m delle figure)
NX, NY, NZ = 50 * R, 60 * R, 75 * R         # griglia di una testa
CXH, CYH, CZH = 25 * R, 32 * R, 48 * R                  # indici di: centro laterale, centro dei bulbi oculari (y), linea degli occhi (z, su)
SKIN, EYEW, IRIS, PUPIL, BROW, LIP, NOSE = 0, 1, 2, 3, 4, 5, 6
rng = np.random.default_rng(11)
j, bn = gl.load(SRC)
heads = {}
for m in j['meshes']:
    p = m['primitives'][0]; heads.setdefault(m['name'].split('_')[0], {})[m['name']] = (gl.acc(j, bn, p['attributes']['POSITION']), gl.acc(j, bn, p['indices']).reshape(-1, 3).astype(int))
def rle(a):
    f = a.transpose(2, 1, 0).reshape(-1); out = bytearray(); i = 0
    while i < len(f):
        v = f[i]; r = 1
        while i + r < len(f) and f[i + r] == v: r += 1
        out.append(int(v)); n = r
        while True:
            c = n & 127; n >>= 7
            if n: out.append(c | 128)
            else: out.append(c); break
        i += r
    return base64.b64encode(bytes(out)).decode()
def surf(Q, F, dens=0.04):
    A, B, C = Q[F[:, 0]], Q[F[:, 1]], Q[F[:, 2]]; area = np.linalg.norm(np.cross(B - A, C - A), axis=1) / 2; cnt = np.maximum(1, np.ceil(area / dens)).astype(int)
    ti = np.repeat(np.arange(len(F)), cnt); r1, r2 = rng.random(len(ti)), rng.random(len(ti)); s = np.sqrt(r1)
    return A[ti] * (1 - s)[:, None] + B[ti] * (s * (1 - r2))[:, None] + C[ti] * (s * r2)[:, None]
def cells(Sx):
    ix = np.floor(Sx[:, 0] + CXH).astype(int); iy = np.floor(Sx[:, 1] + CYH).astype(int); iz = np.floor(Sx[:, 2] + CZH).astype(int)
    ok = (ix >= 0) & (ix < NX) & (iy >= 0) & (iy < NY) & (iz >= 0) & (iz < NZ)
    if (~ok).any(): print('  fuori griglia', int((~ok).sum()))
    return ix[ok], iy[ok], iz[ok]
res = {}; names = {}
for k, (key, d) in enumerate(heads.items()):
    eb = [v for n, v in d.items() if 'Ball' in n or 'ball' in n]; ec = [v for n, v in d.items() if 'Center' in n or 'center' in n]; face = [v for n, v in d.items() if 'Face' in n][0]
    cen = np.array([np.mean([P.mean(0) for P, F in eb], 0) for _ in range(1)])[0]
    ballc = [P.mean(0) for P, F in eb]; xref = np.mean([c[0] for c in ballc]); yref = np.mean([c[1] for c in ballc]); zref = np.mean([c[2] for c in ballc])
    T = lambda P: np.stack([-(P[:, 0] - xref) / S, (P[:, 1] - yref) / S, -(P[:, 2] - zref) / S], 1)    # x invertito e z capovolto: rotazione di 180° attorno a y
    # mascella lunga: nel pacco il mento sta ~18 cubetti sotto gli occhi (in un viso vero sono ~14 se la calotta è 11 sopra gli occhi). Si accorcia il tratto tra la bocca e il mento, il collo segue.
    P, F = face; Qo = T(P) / R; fr = {}                                       # qui si ragiona in cubetti da 0,8 cm
    for q in Qo[np.abs(Qo[:, 0]) < 1.2]: fr[int(np.floor(q[2]))] = max(fr.get(int(np.floor(q[2])), -99), q[1])
    mfr = fr.get(-7, 6.0); zc_ = -9
    while fr.get(zc_ - 1, -99) >= mfr - 1.0: zc_ -= 1
    Z1, ZT = -8.5, -14.0; kk = (Z1 - ZT) / (Z1 - zc_) if zc_ < Z1 - 2 else 1.0
    if kk < 1: Qo[:, 2] = np.where(Qo[:, 2] >= Z1, Qo[:, 2], np.where(Qo[:, 2] >= zc_, Z1 + (Qo[:, 2] - Z1) * kk, ZT + (Qo[:, 2] - zc_)))
    Q = Qo * R
    g = np.zeros((NX, NY, NZ), bool); ix, iy, iz = cells(surf(Q, F)); g[ix, iy, iz] = True
    # tappo sul fondo (il collo è aperto) per poter riempire
    zlo = np.argwhere(g)[:, 2].min(); sl = g[:, :, zlo:zlo + 8 * R].any(axis=2); cap = ndi.binary_fill_holes(ndi.binary_closing(sl, iterations=2 * R) | sl)      # il taglio del collo è inclinato: si usa l'unione di qualche strato
    for z in range(zlo, zlo + 3 * R): g[:, :, z] |= cap
    g = ndi.binary_closing(g, ndi.generate_binary_structure(3, 3), iterations=2 * R) | g; solid = ndi.binary_fill_holes(g)
    if solid.sum() < 1.5 * g.sum(): print('  ATTENZIONE: riempimento incompleto', key, int(g.sum()), int(solid.sum()))
    lab = np.full((NX, NY, NZ), 255, np.uint8); lab[solid] = SKIN
    # collo: sezione 3 cubetti sopra il taglio; sotto il mento il moncone si stringe all'80% (il gioco ci attacca un collo più sottile)
    zlo0 = int(np.argwhere(solid)[:, 2].min()); sl0 = solid[:, :, zlo0 + 3 * R]; nx0 = np.where(sl0.any(1))[0]; ny0 = np.where(sl0.any(0))[0]
    cxn, cyn, rxn, ryn = (nx0.min() + nx0.max() + 1) / 2, (ny0.min() + ny0.max() + 1) / 2, (nx0.max() - nx0.min() + 1) / 2 * 0.8, (ny0.max() - ny0.min() + 1) / 2 * 0.8
    xs_, ys_ = np.meshgrid(np.arange(NX) + 0.5, np.arange(NY) + 0.5, indexing='ij'); inside = ((xs_ - cxn) / rxn) ** 2 + ((ys_ - cyn) / ryn) ** 2 <= 1
    zchin = int(CZH + ZT * R) - 2 * R
    for z in range(0, zchin): lab[:, :, z] = np.where(inside, lab[:, :, z], 255)
    # occhi: bulbo = bianco; "centro" = iride; pupilla = cubetto più vicino al centro
    for (Pb, Fb), (Pc, Fc) in zip(eb, ec):
        Qb = T(Pb); ixb, iyb, izb = cells(surf(Qb, Fb, 0.03)); gb = np.zeros((NX, NY, NZ), bool); gb[ixb, iyb, izb] = True; gb = ndi.binary_fill_holes(ndi.binary_closing(gb, iterations=R) | gb)
        lab[gb] = EYEW
        Qc = T(Pc); cc = Qc.mean(0); ixc, iyc, izc = cells(surf(Qc, Fc, 0.01)); gc = np.zeros((NX, NY, NZ), bool); gc[ixc, iyc, izc] = True
        # solo gli strati davanti: l'iride vera è quella più in avanti
        idx = np.argwhere(gc); front = idx[:, 1].max(); idx = idx[idx[:, 1] >= front - 0]
        for q in idx:
            if lab[q[0], q[1], q[2]] != 255: lab[q[0], q[1], q[2]] = IRIS
        pc = (int(np.floor(cc[0] + CXH)), int(np.floor(cc[2] + CZH)))
        for q in idx:
            if (q[0], q[2]) == pc: lab[q[0], q[1], q[2]] = PUPIL
    # occhi a cubetti: nel pacco l'iride è sottile e quasi tutta coperta dalla palpebra. Si ridisegna: davanti ogni occhio è un rettangolo bianco con 2x2 cubetti di iride al centro;
    # i cubetti sparsi di bianco o iride fuori dal rettangolo tornano pelle. (Il colore dell'iride si sceglie nel gioco.)
    def front_of(x, z):
        ys = np.where(lab[x, :, z] != 255)[0]; return ys.max() if len(ys) else -1
    # il bulbo nel pacco è spesso nascosto dalla palpebra: la posizione degli occhi si prende dal centro dei due bulbi, non dai cubetti visibili
    for x in range(NX):
        for z in range(NZ):
            y = front_of(x, z)
            if y >= 0 and lab[x, y, z] in (EYEW, IRIS, PUPIL): lab[x, y, z] = SKIN
    bcs = sorted([T(Pb).mean(0) for (Pb, Fb) in eb], key=lambda c: c[0])
    zc = int(round(np.mean([c[2] for c in bcs]))) + CZH + R - 1; core = [zc - i for i in range(2 * R)]            # righe dell'occhio: zc è la più alta
    for bc in bcs:
        xa = int(round(bc[0] + CXH)) - 2 * R; icols = list(range(xa + R, xa + 3 * R))
        for x in range(xa, xa + 4 * R):
            for z in core:
                y = front_of(x, z)
                if y >= 0: lab[x, y, z] = IRIS if x in icols else EYEW
    # profilo centrale: punta del naso, attaccatura, bocca
    solidm = lab != 255
    def yfront(x, z):
        ys = np.where(solidm[x, :, z])[0]; return ys.max() if len(ys) else -1
    # sopracciglia: una riga di pelo sopra gli occhi (con una fascia di pelle in mezzo), da 1.3 a 5.6 cubetti dal centro, e sopra un'arcata di pelle, tutte e due in rilievo
    for x in range(NX):
        ax_ = abs(x + 0.5 - CXH)
        if ax_ < 1.3 * R or ax_ > 5.6 * R: continue
        for z in range(zc + R + 1, zc + 3 * R + 1):
            L = BROW if z <= zc + 2 * R else SKIN
            ys = np.where(solidm[x, :, z])[0]
            if len(ys) and lab[x, ys.max(), z] == SKIN:
                for d in range(0, R + 1): lab[x, ys.max() + d, z] = L
    # bocca: gola = minimo locale del profilo tra naso e mento (ricerca sotto la punta del naso)
    ys0 = np.array([yfront(CXH, z) for z in range(NZ)]); zs = np.arange(NZ) - CZH
    zo = zs / R; nose_z = int(np.argmax(np.where((zo < 1) & (zo > -7), ys0, -99)))
    cand = [z for z in range(nose_z - 2 * R, 4 * R, -1) if ys0[z] <= ys0[z - R:z + R + 1].min() and ys0[z] > 0 and (zo[z] < -4.5)]
    mouth_z = cand[0] if cand else CZH - 7 * R
    for x in range(NX):
        ax_ = abs(x + 0.5 - CXH)
        if ax_ > 3.1 * R: continue
        for z in range(mouth_z - R, mouth_z + 2 * R):
            if z < 0: continue
            ys = np.where(solidm[x, :, z])[0]
            if len(ys) and lab[x, ys.max(), z] in (SKIN,): lab[x, ys.max(), z] = LIP
    # il viso del pacco è quasi piatto (naso e mento appena accennati): a cubetti sembrerebbe una maschera. Naso in rilievo (ponte stretto che si allarga, punta e narici),
    # labbra che sporgono di un cubetto
    def front_cell(x, z):
        ys = np.where(lab[x, :, z] != 255)[0]; return ys.max() if len(ys) else -1
    tip_z = mouth_z + 3 * R; top_n = zc - R
    for z in range(top_n, tip_z - 1, -1):
        t = (top_n - z) / max(1, top_n - tip_z)
        cols = list(range(CXH - R, CXH + R)) if t < 0.4 else list(range(CXH - 2 * R, CXH + 2 * R))
        for x in cols:
            p = int(round(R * (1 + 2.2 * t ** 1.1)))
            if (x < CXH - R or x >= CXH + R) and p > R: p -= R
            y0 = front_cell(x, z)
            for d in range(1, p + 1):
                if lab[x, y0 + d, z] == 255: lab[x, y0 + d, z] = NOSE
    for x in range(CXH - 2 * R, CXH + 2 * R):
        for z in range(mouth_z, mouth_z + R):
            y0 = front_cell(x, z)
            for d in range(1, R + 1):
                if lab[x, y0, z] == LIP and lab[x, y0 + 1, z] == 255: lab[x, y0 + 1, z] = LIP; y0 += 1
    mf = yfront(CXH, mouth_z); chin_z = mouth_z - 2 * R
    while chin_z > 8 * R and yfront(CXH, chin_z - 1) >= mf - R: chin_z -= 1
    idx = np.argwhere(lab != 255)
    top = int(idx[:, 2].max()); back = int(idx[:, 1].min()); zlo = int(idx[:, 2].min())
    # larghezza della calotta all'altezza degli occhi (senza orecchie) e fronte a +3 cubetti sopra gli occhi
    row = (lab[:, :, CZH + 4 * R] != 255); xs = np.where(row.any(1))[0]; hw = (xs.max() - xs.min() + 1) / 2
    ysf = np.where((lab[:, :, CZH + 4 * R] != 255).any(0))[0]; front = int(ysf.max())
    ear_row = (lab[:, :, CZH - R] != 255); exs = np.where(ear_row.any(1))[0]
    print(key, 'cubetti', int((lab != 255).sum()), 'top', top - CZH, 'back', back - CYH, 'front(+4)', front - CYH, 'larghezza', hw * 2, 'mento/collo', zlo - CZH, 'bocca z', mouth_z - CZH, 'naso z', nose_z - CZH)
    sl = lab[:, :, zlo + 3 * R] != 255; nxs = np.where(sl.any(1))[0]; nys = np.where(sl.any(0))[0]; nk = [(nxs.min() + nxs.max() + 1) / 2, (nys.min() + nys.max() + 1) / 2, (nxs.max() - nxs.min() + 1) / 2, (nys.max() - nys.min() + 1) / 2]      # sezione del collo (centro x, centro y, raggi) 3 cubetti sopra il taglio
    res[key] = {'bot': zlo, 'nk': [round(float(v), 1) for v in nk], 'nx': NX, 'ny': NY, 'nz': NZ, 'cx': CXH, 'cy': CYH, 'cz': CZH, 'top': top, 'back': back, 'front': front, 'hw': hw, 'mz': int(mouth_z), 'ch': int(chin_z), 'er': int(zc), 'data': rle(lab)}
    np.save('/tmp/head_%s.npy' % key, lab)
open(OUT, 'w').write('/* generato da tools/pilot_pipeline/vox_head.py: 11 teste (Man01-06, Women01-05) a cubetti da 0,4 cm. Indici: cx = centro laterale, cy = centro dei bulbi oculari, cz = linea degli occhi; top/back/front/hw = misure della calotta; mz = riga della bocca, ch = riga del mento, er = riga alta degli occhi */\nwindow.HEADD = ' + json.dumps(res, separators=(',', ':')) + ';\n')
print('scritto', OUT, os.path.getsize(OUT) // 1024, 'KB')
