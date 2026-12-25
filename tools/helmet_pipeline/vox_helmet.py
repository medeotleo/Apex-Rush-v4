#!/usr/bin/env python3
"""Casco GLB (Antonelli 2026) -> griglia di cubetti PIENA per la scheda CUSTOM di Apex Rush (versione 2).

Uso:  python3 -I vox_helmet.py <casco.glb> <cartella_uscita> [cella_in_unita_modello=0.0002]

Differenze dalla versione 1: il casco e' un solido (niente pelle sottile, niente cavita', niente fessure), il guscio usa ENTRAMBE le mesh del modello
(3 e 4: la 4 riempie i ritagli della 3, che prima diventavano trattini neri), la superficie e i confini fra le zone sono levigati, il fondo segue il bordo.
Assi: x laterale (simmetrico), y avanti, z alto. Zone: 40 TOP 41 SIDE 42 FRONT 43 CHIN 44 BACK 45 TRIM 46 IN 47 PLATE 48 SPOILER 49 POD 50 VENT 51 BOLT 52 WING (aletta del mento).
"""
import sys, json, base64, pickle, os
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy.interpolate import griddata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
GLB = sys.argv[1]; OUT = sys.argv[2]; C = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0002
os.makedirs(OUT, exist_ok=True)

def load_parts(path):
    cache = os.environ.get('HELM_CACHE')                       # facoltativo: le parti gia' lette (il GLB pesa 75 MB)
    if cache and os.path.exists(cache): return pickle.load(open(cache, 'rb'))
    import gl
    j, b = gl.load(path); W, par = gl.world(j); out = []
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        for p in j['meshes'][n['mesh']]['primitives']:
            pos = gl.acc(j, b, p['attributes']['POSITION']); X = (np.c_[pos, np.ones(len(pos))] @ W[i].T)[:, :3]
            F = gl.acc(j, b, p['indices']).reshape(-1, 3).astype(np.int64)
            out.append((i, n.get('name'), j['materials'][p['material']].get('name'), X, F))
    if cache: pickle.dump(out, open(cache, 'wb'), protocol=4)
    return out
PARTS = load_parts(GLB)
TOP, SIDE, FRONT, CHIN, BACK, TRIM, IN, PLATE, SPOILER, POD, VENT, BOLT, WINGC = range(40, 53)
SHELL, SHELL2, RIM, SPOIL, VISOR, GASKET, CHINW, PODN = 3, 4, 15, 14, 13, 10, 5, 16
VENTS = [23, 24]; BOLTS = [0, 1, 6, 2]

sh = PARTS[SHELL][3]; Y0 = (sh[:, 1].min() + sh[:, 1].max()) / 2
USED = [SHELL, SHELL2, RIM, SPOIL, VISOR, GASKET, CHINW, PODN] + VENTS + BOLTS
allv = np.concatenate([PARTS[k][3] for k in USED]); M = 6
HW = int(np.ceil(np.abs(allv[:, 1] - Y0).max() / C)) + M
XMAX, ZMAX = allv[:, 0].max(), allv[:, 2].max()
SH = NX, NY, NZ = 2 * HW, int(np.ceil((XMAX - allv[:, 0].min()) / C)) + 2 * M, int(np.ceil((ZMAX - allv[:, 2].min()) / C)) + 2 * M
print('griglia', SH)
def to_grid(P): return np.c_[-(P[:, 1] - Y0) / C + HW, (XMAX - P[:, 0]) / C + M, (ZMAX - P[:, 2]) / C + M]
rng = np.random.default_rng(7)
def sample(k, per=22):
    G = to_grid(PARTS[k][3]); T = G[PARTS[k][4]]; A = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar = np.linalg.norm(A, axis=1) / 2
    n = np.floor(ar * per + rng.random(len(ar)) + 0.3).astype(int); i = np.repeat(np.arange(len(T)), n); u = rng.random((len(i), 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; t = T[i]
    Q = t[:, 0] + u[:, :1] * (t[:, 1] - t[:, 0]) + u[:, 1:] * (t[:, 2] - t[:, 0]); N = A[i] / np.maximum(np.linalg.norm(A[i], axis=1, keepdims=True), 1e-12)
    # solo la meta' x > centro (dall'altra parte c'e' la serratura della visiera): poi si specchia, quindi il risultato e' perfettamente simmetrico
    k_ = Q[:, 0] >= HW - 0.5 if HALF > 0 else Q[:, 0] <= HW + 0.5; Q, N = Q[k_], N[k_]
    Q2 = Q.copy(); Q2[:, 0] = 2 * HW - Q2[:, 0]; N2 = N.copy(); N2[:, 0] *= -1
    return np.r_[Q, Q2], np.r_[N, N2]
HALF = 1
def mark(*Qs):
    g = np.zeros(SH, bool)
    for Q in Qs:
        I = np.floor(Q).astype(int); ok = ((I >= 0) & (I < np.array(SH))).all(1); I = I[ok]; g[I[:, 0], I[:, 1], I[:, 2]] = True
    return g
def ball(r):
    k = int(np.ceil(r)); a, b, c = np.mgrid[-k:k + 1, -k:k + 1, -k:k + 1]; return a * a + b * b + c * c <= r * r + 1e-9
def closing(g, r): return ndi.distance_transform_edt(ndi.distance_transform_edt(~np.pad(g, 8)) <= r)[8:-8, 8:-8, 8:-8] > r
def fill(g):                                                    # tutto cio' che l'aria di fuori non raggiunge
    lab, n = ndi.label(np.pad(~g, 1, constant_values=True)); return ~(lab == lab[0, 0, 0])[1:-1, 1:-1, 1:-1]
S = {k: sample(k) for k in USED}
ctr = np.array([HW, NY * 0.5, NZ * 0.5])
def outward(Q, N): f = ((Q - ctr) * N).sum(1) < 0; N = N.copy(); N[f] *= -1; return N
for k in (SHELL, SHELL2, SPOIL): S[k] = (S[k][0], outward(*S[k]))

# ---- visiera: lente (superficie liscia) e orecchie con il perno
Qv, Nv = S[VISOR]; lat, fwd = Qv[:, 0] - HW, Qv[:, 1]
FC = np.linalg.lstsq(np.c_[2 * fwd, np.ones(len(fwd))], fwd ** 2 + lat ** 2, rcond=None)[0][0]
TH = np.arctan2(np.abs(lat), fwd - FC); THG = 1.12; EAR = TH > THG; Vl = Qv[~EAR]
NA, NR = 64, 10; ang = np.arctan2(Vl[:, 0] - HW, Vl[:, 1] - FC); rad = np.hypot(Vl[:, 0] - HW, Vl[:, 1] - FC); zz = Vl[:, 2]
tree = cKDTree(np.c_[ang * 95, zz]); vis = np.zeros((NA + 1, NR + 1, 3)); thM = THG + 0.015
for i in range(NA + 1):
    a = (i / NA * 2 - 1) * thM; m = np.abs(ang - a) < 0.03; zlo, zhi = np.percentile(zz[m], [1.5, 98.5])
    for j in range(NR + 1):
        z = zhi - (zhi - zlo) * j / NR; _, ii = tree.query([a * 95, z], k=80); vis[i, j] = (HW + np.quantile(rad[ii], .7) * np.sin(a), FC + np.quantile(rad[ii], .7) * np.cos(a), z)
def sm(a, ax, n):
    a = np.moveaxis(a, ax, 0).copy()
    for _ in range(n): a[1:-1] = .25 * a[:-2] + .5 * a[1:-1] + .25 * a[2:]
    return np.moveaxis(a, 0, ax)
vis = sm(sm(vis, 0, 6), 1, 2)

# ---- fondo: superficie tesa fra i punti piu' bassi del bordo, un po' rientrata
rim = mark(S[RIM][0], S[RIM][0] + S[RIM][1] * .6, S[RIM][0] - S[RIM][1] * .6)
fp = closing(rim.any(2)[:, :, None].repeat(3, 2), 4)[:, :, 1]; foot = ndi.binary_fill_holes(fp)
xy = np.argwhere(rim.any(2)); hz = rim.argmax(2)[xy[:, 0], xy[:, 1]]
inn = ndi.distance_transform_edt(foot)
sel = np.argwhere(foot); near = cKDTree(xy); base = np.zeros((NX, NY))
# altezza del bordo in funzione di y (il bordo e' quasi un arco): media levigata, uguale a destra e sinistra
ys = np.arange(NY); prof = np.array([np.percentile(hz[np.abs(xy[:, 1] - y) < 4], 10) if (np.abs(xy[:, 1] - y) < 4).any() else np.nan for y in ys]); ok = ~np.isnan(prof)
prof = ndi.gaussian_filter1d(np.interp(ys, ys[ok], prof[ok]), 6)
Zg = np.arange(NZ)[None, None, :]; plate = foot[:, :, None] & (Zg >= np.round(prof)[None, :, None] + 2) & (Zg < np.round(prof)[None, :, None] + 5)

# ---- solido
body = mark(*[S[k][0] for k in (SHELL, SHELL2, SPOIL, VISOR)], *[S[k][0] - S[k][1] * t for k in (SHELL, SHELL2, SPOIL) for t in (.8, 1.6)])
solid = fill(closing(body | rim | plate, 2.5)); print('solido', solid.sum(), 'aperto?' if solid.sum() < 2e6 * (0.0002 / C) ** 3 else 'chiuso')
# apertura del viso: si svuota dietro la lente, ma resta il guscio (parete di 5 cubetti)
wall = mark(*[S[k][0] - S[k][1] * t for k in (SHELL, SHELL2) for t in np.arange(0, 5.1, .7)])
wall = closing(wall, 1.5)
# linguette e gradini sul bordo basso dell'apertura: per ogni angolo il mento si taglia all'altezza tipica (mediana scorrevole), cosi' il bordo e' una linea pulita
gx, gy = np.meshgrid(np.arange(NX) + .5 - HW, np.arange(NY) + .5 - FC, indexing='ij'); GA = np.arctan2(gx, gy)
Lz = np.interp(np.abs(GA), np.linspace(0, thM, 33), (vis[32:, 0, 2] + vis[32:, -1, 2]) / 2)          # meta' altezza della lente
front = (np.abs(GA) < 1.05) & (np.hypot(gx, gy) > 40); low = wall & front[:, :, None] & (Zg < Lz[:, :, None])
top = np.where(low.any(2), NZ - 1 - low[:, :, ::-1].argmax(2), -1); bins = np.linspace(-1.05, 1.05, 85); bc = (bins[1:] + bins[:-1]) / 2
hi_ = np.array([top[(GA >= a) & (GA < b) & front].max() for a, b in zip(bins[:-1], bins[1:])]).astype(float)
cut = ndi.gaussian_filter1d(ndi.percentile_filter(hi_, 25, size=27, mode='nearest'), 3); print('bordo mento', hi_.astype(int).tolist(), cut.astype(int).tolist())
CUT = np.interp(GA, bc, cut); wall &= ~(front[:, :, None] & (Zg > CUT[:, :, None]) & (Zg < Lz[:, :, None]))
dV = ndi.distance_transform_edt(~mark(Vl)); depth = 0.0034 / C
carve = (dV < depth) & ~wall & ~closing(mark(S[SPOIL][0]), 2)
solid &= ~carve
# labbro del mento: fra una linguetta e l'altra il bordo rientra. Per ogni quota si porta il raggio esterno a quello tipico (percentile scorrevole), sempre dietro la lente
gr_ = np.hypot(gx, gy); zb = np.interp(np.abs(GA), np.linspace(0, thM, 33), vis[32:, -1, 2]); aa = np.abs(np.linspace(-thM, thM, NA + 1)); lr = np.hypot(vis[:, -1, 0] - HW, vis[:, -1, 1] - FC); LR = np.interp(GA, np.linspace(-thM, thM, NA + 1), lr)
z1 = int(cut.max()); z0 = z1 - 14; print('lente fondo z', vis[::8, -1, 2].round(1).tolist(), 'mento', z1)
ib = np.clip(np.digitize(GA, bins) - 1, 0, 83)
for z in range(z0, z1 + 1):
    m = solid[:, :, z] & front; R_ = np.full(84, np.nan); np.fmax.at(R_, ib[m], gr_[m]); R_ = np.interp(bc, bc[~np.isnan(R_)], R_[~np.isnan(R_)])
    R2 = ndi.gaussian_filter1d(ndi.percentile_filter(R_, 70, size=25, mode='nearest'), 3); lim = np.interp(GA, bc, R2)
    if z in (z0, z0 + 7, z1): print(z, R_.astype(int).tolist(), R2.astype(int).tolist())
    lim = np.where(z >= zb - 1, np.minimum(lim, LR - 3.2), lim); band = front & (np.abs(GA) < .98)
    solid[:, :, z] |= band & (gr_ <= lim) & (gr_ > lim - 9)
    if z >= z1 - 8: solid[:, :, z] &= ~(band & (gr_ > lim + .5))
def detail(k, r, th=.5): Q, N = S[k]; g = mark(Q, Q + N * th, Q - N * th); return fill(closing(g, r))
gask = detail(GASKET, 1.2, .6); chinw = detail(CHINW, 2); pod = detail(PODN, 2)
vent = detail(VENTS[0], 6, 1) | detail(VENTS[1], 6, 1)
vent = ndi.gaussian_filter(vent.astype(np.float32), 2) > .33                 # goccia piena dal contorno morbido
bolts = np.zeros(SH, bool)
for k in BOLTS: bolts |= detail(k, 2)
bolts = ndi.gaussian_filter(bolts.astype(np.float32), 1.5) > .3
Ev = np.r_[Qv[EAR], Qv[EAR]]; En = np.r_[Nv[EAR], -Nv[EAR]]
ear = fill(closing(mark(Qv[EAR], Ev + En * .8, Ev + En * 1.5), 6))
lens_side = np.abs(np.arange(NX) + .5 - HW)[:, None, None] > .6 * HW; ear &= lens_side
occ = solid | rim | gask | chinw | pod | vent | bolts | ear
# leviga i gradini del guscio (le parti sottili restano)
keep = rim | chinw | ear | vent | pod | bolts | gask
g = ndi.gaussian_filter(occ.astype(np.float32), 1.1); occ = (g > .5) | (keep & (g > .3))
occ = fill(occ); occ |= occ[::-1]
lab, n = ndi.label(occ); occ = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1

# ---- zone: ogni cubetto di superficie prende la parte piu' vicina, poi i confini si levigano
er = ndi.binary_erosion(occ); skin = occ & ~er; si = np.argwhere(skin); sc = si + .5
def dist(Q): return cKDTree(Q[::3]).query(sc, distance_upper_bound=12)[0]
nz = np.nonzero(solid & (Zg > 0)); 
Bs = np.r_[S[SHELL][0], S[SHELL2][0]]; lo, hi = Bs.min(0), Bs.max(0); fz = (sc[:, 2] - lo[2]) / (hi[2] - lo[2]); fy = (sc[:, 1] - lo[1]) / (hi[1] - lo[1]); fx = np.abs(sc[:, 0] - HW) / (hi[0] - HW)
lbl = np.full(len(si), SIDE); lbl[fy < .30] = BACK; lbl[fz > .745] = TOP; lbl[(fz > .60) & (fz <= .745) & (fy > .55)] = FRONT; lbl[(fz > .47) & (fz <= .60) & (fy > .55) & (fx < .9)] = FRONT; lbl[(fz < .42) & (fy > .55)] = CHIN
dS = dist(Bs); inside = lambda m, r: ndi.binary_dilation(m, ball(r))[skin]
dsp = dist(S[SPOIL][0]); lbl[(dsp < 1.6) & (dsp <= dS + .8)] = SPOILER
lbl[(dsp < 6) & (fy < .12) & (fz > .35)] = SPOILER
lbl[(dS > 3.2) & (dsp > 3)] = IN
# lato interno dell'apertura: tutto cio' che guarda verso la cavita' e non e' pelle esterna
def put(m, r, z): lbl[inside(m, r)] = z
put(gask, .1, TRIM); put(rim, 1, TRIM); put(chinw, .1, WINGC); put(ear, .1, PLATE); put(vent, .1, VENT); put(pod, .1, POD); put(bolts, .1, BOLT)
G2 = ndi.gaussian_filter(occ.astype(np.float32), 2.5); gr = -np.stack(np.gradient(G2), -1)[skin]; gr /= np.linalg.norm(gr, axis=1, keepdims=True) + 1e-9
bz = np.round(prof)[si[:, 1]] + 6; lbl[(gr[:, 2] < -.6) & (sc[:, 2] < bz) & ~rim[skin]] = VENT; BOT = (gr[:, 2] < -.6) & (sc[:, 2] < bz)
def smooth(sig, it, groups):
    global lbl
    for _ in range(it):
        best = np.zeros(len(si)); new = lbl.copy(); a = np.zeros(SH, np.float32)
        for z in groups:
            if not (lbl == z).any(): continue
            a[:] = 0; a[skin] = lbl == z; v = ndi.gaussian_filter(a, sig, truncate=3)[skin]; u = v > best; best[u] = v[u]; new[u] = z
        lbl = new
smooth(2.4, 4, range(40, 53)); lbl[inside(bolts, 1.01)] = BOLT; smooth(1, 1, range(40, 53))
# isole piccole -> zona attorno
part = np.full(SH, 255, np.uint8); part[skin] = lbl
for rnd in range(2):
    for z in range(40, 53):
        l, n = ndi.label(part == z, np.ones((3, 3, 3))); cnt = np.bincount(l.ravel()); small = np.nonzero(cnt < (25 if z == BOLT else 350))[0]
        bad = np.isin(l, small[small > 0])
        if bad.any():
            _, ii = ndi.distance_transform_edt(~(skin & ~bad), return_indices=True); part[bad] = part[tuple(k[bad] for k in ii)]
m_ = part[::-1]; R = np.zeros(SH, bool); R[:HW] = True; part = np.where(R, m_, part)
part[er] = IN
q = np.nonzero(part != 255); b0 = np.array([a.min() for a in q]); b1 = np.array([a.max() + 1 for a in q]); mx = min(b0[0], NX - b1[0]); b0[0], b1[0] = mx, NX - mx
cskin = skin[b0[0]:b1[0], b0[1]:b1[1], b0[2]:b1[2]]; crop = part[b0[0]:b1[0], b0[1]:b1[1], b0[2]:b1[2]]; print('crop', crop.shape, 'superficie', skin.sum(), {int(z): int((part[skin] == z).sum()) for z in np.unique(part[skin])})
# cubetti piu' grossi (RID): si modella fine per avere curve e bordi puliti, poi ogni cubetto finale prende la maggioranza di quelli fini. 1.4 = larghezza del casco come la larghezza dell'auto (~133)
RID = float(os.environ.get('HELM_RID', 1.4)); h2 = int(round(crop.shape[0] / 2 / RID)); n2 = (2 * h2, int(np.ceil(crop.shape[1] / RID)), int(np.ceil(crop.shape[2] / RID)))
cc = [crop.shape[0] / 2 + (np.arange(n2[0]) + .5 - h2) * RID, (np.arange(n2[1]) + .5) * RID, (np.arange(n2[2]) + .5) * RID]
pts = np.meshgrid(*cc, indexing='ij'); so = lambda a: ndi.map_coordinates(ndi.gaussian_filter(a.astype(np.float32), .55), [p - .5 for p in pts], order=1, mode='constant')
o2 = so(crop != 255) > .47; best = np.zeros(n2); p2 = np.full(n2, IN, np.uint8); exf = cskin
for z in range(40, 53):
    v = ndi.map_coordinates(ndi.gaussian_filter(((crop == z) & exf).astype(np.float32), 1.3), [p - .5 for p in pts], order=1, mode='constant'); u = v > best + 1e-4; best[u] = v[u]; p2[u] = z
crop = np.where(o2, p2, 255).astype(np.uint8); vis = (vis - b0) / RID + b0; C *= RID; print('finale', crop.shape)
flat = np.ascontiguousarray(crop.transpose(2, 1, 0)).ravel(); st = np.r_[0, np.nonzero(np.diff(flat))[0] + 1]; ln = np.diff(np.r_[st, len(flat)]); out = bytearray()
for v, l in zip(flat[st], ln):
    out.append(int(v)); l = int(l)
    while True:
        b = l & 127; l >>= 7; out.append(b | 128 if l else b)
        if not l: break
data = {'v': 2, 'nx': crop.shape[0], 'ny': crop.shape[1], 'nz': crop.shape[2], 'c': C, 'd': base64.b64encode(bytes(out)).decode(), 'vis': {'na': NA, 'nr': NR, 'p': np.round((vis - b0) * 10).astype(int).reshape(-1).tolist(), 'th': float(thM)}}
open(os.path.join(OUT, 'helmetdata.js'), 'w').write('/* casco Antonelli 2026, cubetti da %.2f mm-modello: generato da tools/helmet_pipeline/vox_helmet.py — non modificare a mano */\nwindow.HELMD=' % (C * 1000) + json.dumps(data, separators=(',', ':')) + ';\n')
np.save(os.path.join(OUT, 'helmet_crop.npy'), crop); print('KB', os.path.getsize(os.path.join(OUT, 'helmetdata.js')) // 1024)
