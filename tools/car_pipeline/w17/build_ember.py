import numpy as np, sys
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
sys.path.insert(0, '/home/claude/work/w17/py')
W, D, H = 83, 213, 48; CX = 41
base = np.load('/home/claude/work/w17/base_grid.npy').astype(np.uint8)
w17 = np.load('/home/claude/work/w17/w17_solid2.npy')
cl = np.load('/home/claude/work/w17/w17_cloud.npz'); G, M, names = cl['G'], cl['M'], [str(n) for n in cl['names']]
tree = cKDTree(G)
X, Y, Z = np.meshgrid(np.arange(W), np.arange(D), np.arange(H), indexing='ij')
# --- gomme del W17 (da non importare): punti dei materiali ruota
tyre_mats = [i for i, n in enumerate(names) if any(k in n for k in ('wheel_hub', 'sidewall', 'tread', 'discs'))]
tp = G[np.isin(M, tyre_mats)]; ti = np.floor(tp).astype(int); ok = (ti >= 0).all(1) & (ti[:, 0] < W) & (ti[:, 1] < D) & (ti[:, 2] < H)
tyre = np.zeros((W, D, H), bool); tyre[ti[ok, 0], ti[ok, 1], ti[ok, 2]] = True
tyre = ndi.binary_dilation(tyre, np.ones((3, 3, 3), bool), iterations=2)
# --- zone
ZF = Y >= 179
ZR = (Y <= 24) & (Z >= 13) & (X >= 18) & (X <= 64)
FRONT_SEG = [60, 61, 62]; REAR_SEG = [71, 72, 73]
new = base.copy()
def rep(zone, segs):
    old = zone & np.isin(base, segs)
    # etichette: segmento più vicino fra quelli sostituiti
    d, ix = ndi.distance_transform_edt(~old, return_indices=True)
    lab = base[ix[0], ix[1], ix[2]]
    new[old] = 0
    cand = zone & w17 & ~tyre & (new == 0) & (X <= CX)          # metà sinistra con la colonna centrale, poi specchio
    new[cand] = lab[cand]
    return old.sum(), cand.sum()
print('fronte (vecchi, nuovi)', rep(ZF, FRONT_SEG))
print('retro  (vecchi, nuovi)', rep(ZR, REAR_SEG))
# specchio: tengo la metà sinistra (x<=41) e rifletto; nella zona sostituita ci sono già solo x<=41 dalla parte W17, il resto va specchiato
Lh = new[:CX + 1]; full = np.zeros_like(new); full[:CX + 1] = Lh; full[CX:] = Lh[::-1]
# le parti non sostituite del base sono già simmetriche; verifica
print('base simmetrico?', bool((base[:CX + 1] > 0).tolist() == (base[CX:][::-1] > 0).tolist()))
new = full
print('solidi base', int((base > 0).sum()), ' nuovi', int((new > 0).sum()))
np.save('/home/claude/work/w17/out/ember_pre.npy', new)

# ---------- riporto il totale al numero originale togliendo i cubetti meno sostenuti dalla mesh (stessa zona) ----------
ix = np.floor(G).astype(int); okc = (ix >= 0).all(1) & (ix[:,0] < W) & (ix[:,1] < D) & (ix[:,2] < H)
cnt = np.zeros((W, D, H), np.int32); np.add.at(cnt, (ix[okc,0], ix[okc,1], ix[okc,2]), 1)
def surf(a):
    s = a > 0; p = np.pad(s, 1); ex = np.zeros_like(s)
    for ax in range(3):
        for sh in (-1, 1): ex |= s & ~np.roll(p, sh, ax)[1:-1, 1:-1, 1:-1]
    return ex
TARGET = int((base > 0).sum()); R = int((new > 0).sum()) - TARGET
newvox = (new > 0) & (base == 0)
print('da togliere', R)
for thr in range(0, 9):
    if R <= 0: break
    ex = surf(new)
    cand = np.argwhere(newvox & (new > 0) & ex & (cnt <= thr) & (X <= CX))
    if not len(cand): continue
    order = np.lexsort((cand[:, 1], cand[:, 2], cnt[cand[:,0], cand[:,1], cand[:,2]]))
    for c in cand[order]:
        x, y, z = c; wgt = 1 if x == CX else 2
        if R < wgt: continue
        new[x, y, z] = 0; new[W - 1 - x, y, z] = 0; R -= wgt
        if R <= 0: break
    print('soglia', thr, 'restano', R)
print('solidi finali', int((new > 0).sum()), 'obiettivo', TARGET, ' superficie', int(surf(new).sum()))
np.save('/home/claude/work/w17/out/ember_grid.npy', new)
