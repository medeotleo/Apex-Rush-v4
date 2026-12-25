# Converte le 12 acconciature femminili (GLB) in cubetti da 0,4 cm, nel riferimento della testa del pilota -> hairfdata.js
# Uso: python3 vox_hair_f.py [hairfemale.glb] [hairfdata.js]
import sys, os, base64, json, numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gl
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'hairfemale.glb'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'hairfdata.js')
R = 2                                                 # risoluzione: 1 = cubetti da 0,8 cm, 2 = da 0,4 cm
K = 1.875 * R                                         # cubetti da 0,4 cm (prima 1,5): tutto in cubetti si moltiplica per 3,75
RX0, RY0, RZ0 = 6.8 * K, 8.4 * K, 8.6 * K            # testa di riferimento del gioco (viso a 0), in cubetti
SCALP_W, SCALP_D, THICK = 14.38, 16.6, 3.9            # calotta dei modelli (come nelle acconciature maschili) e spessore medio dei capelli sopra la testa
SX, SZ = RX0 / (SCALP_W / 2), RY0 / (SCALP_D / 2); SY = 0.88 * (SX + SZ) / 2
NX, NY, NZ, CX0, CY0, CZ0 = 90 * R, 90 * R, 158 * R, 45 * R, 45 * R, 128 * R
# ordine nel file: 5 mesh "hairNN" + 7 "hair13_lambert2" (ordinati per posizione x, poi la coda a z=-30)
ORDER = [0, 1, 2, 3, 4, 7, 8, 9, 11, 5, 6, 10]
HEAD_DY = {i: (0, 0, 1.9 * R) for i in (7, 8, 9, 11, 5, 6, 10)}   # frange dritte: si alzano di 1 cubetto per lasciare liberi gli occhi
j, b = gl.load(SRC); rng = np.random.default_rng(5)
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
def samples(P, F, dens):
    A, B, C = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; area = np.linalg.norm(np.cross(B - A, C - A), axis=1) / 2; cnt = np.maximum(1, np.ceil(area / dens)).astype(int)
    ti = np.repeat(np.arange(len(F)), cnt); r1, r2 = rng.random(len(ti)), rng.random(len(ti)); s = np.sqrt(r1)
    return A[ti] * (1 - s)[:, None] + B[ti] * (s * (1 - r2))[:, None] + C[ti] * (s * r2)[:, None]
res = {}
for n, mi in enumerate(ORDER):
    m = j['meshes'][mi]; p = m['primitives'][0]; P = gl.acc(j, b, p['attributes']['POSITION']); F = gl.acc(j, b, p['indices']).reshape(-1, 3).astype(int)
    top = np.percentile(P[:, 1], 99.7); S0 = samples(P, F, 0.4); dome = S0[S0[:, 1] >= top - 4]
    xc = (dome[:, 0].min() + dome[:, 0].max()) / 2; zc = (-29.75 if mi == 10 else 0.25); yt = top - THICK        # la testa sta a z=0,25 (a z=-29,75 per la coda); il frontale spinge in avanti il centro della cupola, quindi non lo si usa
    ddx, ddy, ddz = HEAD_DY.get(mi, (0, 0, 0))
    Q = np.stack([(P[:, 0] - xc) * SX + ddx, (P[:, 2] - zc) * SZ + ddy, (P[:, 1] - yt) * SY + RZ0 + ddz], 1)
    A, B, C = Q[F[:, 0]], Q[F[:, 1]], Q[F[:, 2]]; area = np.linalg.norm(np.cross(B - A, C - A), axis=1) / 2; cnt = np.maximum(1, np.ceil(area / 0.05)).astype(int)
    ti = np.repeat(np.arange(len(F)), cnt); r1, r2 = rng.random(len(ti)), rng.random(len(ti)); s = np.sqrt(r1)
    S = A[ti] * (1 - s)[:, None] + B[ti] * (s * (1 - r2))[:, None] + C[ti] * (s * r2)[:, None]
    ix = np.floor(S[:, 0] + CX0).astype(int); iy = np.floor(S[:, 1] + CY0).astype(int); iz = np.floor(S[:, 2] + CZ0).astype(int)
    ok = (ix >= 0) & (ix < NX) & (iy >= 0) & (iy < NY) & (iz >= 0) & (iz < NZ); g = np.zeros((NX, NY, NZ), bool); g[ix[ok], iy[ok], iz[ok]] = True
    if (~ok).any(): print('stile', n + 1, 'fuori griglia', int((~ok).sum()))
    g = ndi.binary_closing(g, structure=ndi.generate_binary_structure(3, 1), iterations=R) | g
    idx = np.argwhere(g); print('w%02d' % (n + 1), m['name'][:22], 'cubetti', int(g.sum()), 'x', idx[:, 0].min() - CX0, idx[:, 0].max() - CX0, 'y', idx[:, 1].min() - CY0, idx[:, 1].max() - CY0, 'z', idx[:, 2].min() - CZ0, idx[:, 2].max() - CZ0, '(xc %.1f zc %.1f top %.1f)' % (xc, zc, top))
    ix, iy, iz = np.nonzero(g); a0 = (ix.min() - 1, iy.min() - 1, iz.min() - 1); a1 = (ix.max() + 2, iy.max() + 2, iz.max() + 2)       # solo il riquadro che contiene i capelli
    g = g[a0[0]:a1[0], a0[1]:a1[1], a0[2]:a1[2]]; a = np.full(g.shape, 255, np.uint8); a[g] = 1
    res['w%02d' % (n + 1)] = {'nx': int(g.shape[0]), 'ny': int(g.shape[1]), 'nz': int(g.shape[2]), 'cx': int(CX0 - a0[0]), 'cy': int(CY0 - a0[1]), 'cz': int(CZ0 - a0[2]), 'rz': RZ0, 'rx': RX0, 'ry': RY0, 'data': rle(a)}
    open(OUT, 'w').write('/* generato da tools/pilot_pipeline/vox_hair_f.py: le 12 acconciature femminili in cubetti da 0,4 cm, nel riferimento della testa (centro = testa, y = avanti, z = su) */\nwindow.HAIRD = Object.assign(window.HAIRD || {}, ' + json.dumps(res, separators=(',', ':')) + ');\n')
print('scritto', OUT, os.path.getsize(OUT) // 1024, 'KB')
