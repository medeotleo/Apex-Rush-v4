# Converte le 12 acconciature maschili (GLB) in cubetti da 0,4 cm, nel riferimento della testa del pilota -> hairdata.js
# Uso: python3 vox_hair.py [hairmael.glb] [hairdata.js]
import sys, os, base64, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy import ndimage as ndi
import gl
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'hairmael.glb'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'hairdata.js')
# testa di riferimento del gioco (CharGen.buildPilot con viso a 0): semi-assi in cubetti
R = 2                                              # risoluzione: 1 = cubetti da 0,8 cm, 2 = da 0,4 cm
K = 1.875 * R                                      # cubetti da 0,4 cm (prima 1,5): tutto in cubetti si moltiplica per 3,75
RX0, RY0, RZ0 = 6.8 * K, 8.4 * K, 8.6 * K
# la "calotta" (scalp) nei modelli: 14,38 largo, 16,6 profondo, alto da y=154 a 171,83. Davanti = +z, su = +y
SX, SZ = RX0 / 7.19, RY0 / 8.3; SY = (SX + SZ) / 2
NX, NY, NZ, CX0, CY0, CZ0 = 60 * R, 60 * R, 53 * R, 30 * R, 30 * R, 25 * R
COLX = [-120, -80, -40, 0]; ROWZ = [0.25, 50.25, 100.25]
ORDER = ['hair01', 'hair02', 'hair03', 'hair4', 'hair05', 'hair06', 'hair07', 'hair08', 'hair09', 'hair10', 'hair11', 'hair12']
CAPS = {'hair09': 'hair9cap', 'hair10': 'hair10cap', 'hair12': 'hair12cap'}
j, b = gl.load(SRC)
mesh = {}
for m in j['meshes']:
    p = m['primitives'][0]; mesh[m['name'].split('_')[0]] = (gl.acc(j, b, p['attributes']['POSITION']), gl.acc(j, b, p['indices']).reshape(-1, 3).astype(int))
def tocell(P, k):                                   # vertici (modello) -> coordinate in cubetti rispetto al centro testa: (dx, dy avanti, dz su)
    xc = COLX[k % 4] if k != 9 else -79.41; zc = ROWZ[k // 4]
    return np.stack([(P[:, 0] - xc) * SX, (P[:, 2] - zc) * SZ, (P[:, 1] - 171.83) * SY + RZ0], 1)
def rle(a):                                          # a: (NX,NY,NZ) uint8 con 255 = vuoto -> base64 (valore, lunghezza varint a 7 bit) sull'indice k=(z*NY+y)*NX+x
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
rng = np.random.default_rng(3); res = {}
for k, n in enumerate(ORDER):
    parts = [n] + ([CAPS[n]] if n in CAPS else []); g = np.zeros((NX, NY, NZ), bool)
    for nm in parts:
        P, F = mesh[nm]; Q = tocell(P, k); A, B, C = Q[F[:, 0]], Q[F[:, 1]], Q[F[:, 2]]
        area = np.linalg.norm(np.cross(B - A, C - A), axis=1) / 2; cnt = np.maximum(1, np.ceil(area / 0.05)).astype(int)
        ti = np.repeat(np.arange(len(F)), cnt); r1, r2 = rng.random(len(ti)), rng.random(len(ti)); s = np.sqrt(r1)
        S = A[ti] * (1 - s)[:, None] + B[ti] * (s * (1 - r2))[:, None] + C[ti] * (s * r2)[:, None]
        ix = np.floor(S[:, 0] + CX0).astype(int); iy = np.floor(S[:, 1] + CY0).astype(int); iz = np.floor(S[:, 2] + CZ0).astype(int)
        ok = (ix >= 0) & (ix < NX) & (iy >= 0) & (iy < NY) & (iz >= 0) & (iz < NZ); g[ix[ok], iy[ok], iz[ok]] = True
        if (~ok).any(): print(n, nm, 'fuori griglia', int((~ok).sum()))
    g = ndi.binary_closing(g, structure=ndi.generate_binary_structure(3, 1), iterations=R) | g
    print(n, 'cubetti', int(g.sum()), 'bbox x', np.argwhere(g)[:, 0].min() - CX0, np.argwhere(g)[:, 0].max() - CX0, 'y', np.argwhere(g)[:, 1].min() - CY0, np.argwhere(g)[:, 1].max() - CY0, 'z', np.argwhere(g)[:, 2].min() - CZ0, np.argwhere(g)[:, 2].max() - CZ0)
    ix, iy, iz = np.nonzero(g); a0 = (ix.min() - 1, iy.min() - 1, iz.min() - 1); a1 = (ix.max() + 2, iy.max() + 2, iz.max() + 2)       # solo il riquadro che contiene i capelli
    g = g[a0[0]:a1[0], a0[1]:a1[1], a0[2]:a1[2]]; a = np.full(g.shape, 255, np.uint8); a[g] = 1
    res['h%02d' % (k + 1)] = {'nx': int(g.shape[0]), 'ny': int(g.shape[1]), 'nz': int(g.shape[2]), 'cx': int(CX0 - a0[0]), 'cy': int(CY0 - a0[1]), 'cz': int(CZ0 - a0[2]), 'rz': RZ0, 'rx': RX0, 'ry': RY0, 'data': rle(a)}
open(OUT, 'w').write('/* generato da tools/pilot_pipeline/vox_hair.py: le 12 acconciature maschili in cubetti da 0,4 cm, nel riferimento della testa (centro = testa, y = avanti, z = su) */\nwindow.HAIRD = ' + json.dumps(res, separators=(',', ':')) + ';\n')
print('scritto', OUT, len(open(OUT).read()) // 1024, 'KB')
