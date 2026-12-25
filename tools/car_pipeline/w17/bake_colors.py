import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.cluster.vq import kmeans2
W, D, H = 83, 213, 48; CX = 41
grid = np.load('/home/claude/work/w17/out/ember_grid.npy')
cl = np.load('/home/claude/work/w17/w17_color.npz'); G, C, A, M = cl['G'], cl['C'], cl['A'], cl['M']; names = [str(n) for n in cl['names']]
SKIP = ('colordriver', 'sw_', 'mercedes_sw', 'rev_lights', 'lcd', 'indicator', 'kers', 'whitelight', 'CLEARLED', 'cinture')
DECAL = ('decals', 'number')
use = np.array([not any(k in n for k in SKIP) for n in names]); isdec = np.array([any(k in n for k in DECAL) for n in names])[M]
keep = use[M]
P = G[keep]; Cc = C[keep].astype(np.float32); Aw = (A[keep] / 255.0).astype(np.float32); Dc = isdec[keep]
print('punti usati', len(P), 'su', len(G))
DECAL_BOOST = 1.7                                   # i loghi a 2,5 cm si perdono: li rendo più forti
tree = cKDTree(P)
solid = grid > 0
pad = np.pad(solid, 1); NB = [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
E = np.zeros(grid.shape + (6,), bool)
for f, (dx, dy, dz) in enumerate(NB):
    E[..., f] = solid & ~pad[1+dx:W+1+dx, 1+dy:D+1+dy, 1+dz:H+1+dz]
surf = E.any(-1)
order = np.argwhere(surf.transpose(2, 1, 0))[:, ::-1]            # (x,y,z) nell'ordine di Vox.surface: z esterno, y, x più veloce
print('cubetti di superficie', len(order))
colors = np.zeros((len(order), 3), np.float32); rad_used = np.zeros(len(order), np.int8)
nrm_all = E[order[:,0], order[:,1], order[:,2]].astype(np.float32) @ np.array(NB, np.float32)
left = order[:, 0] <= CX
for i in np.nonzero(left)[0]:
    c = order[i] + 0.5; n = nrm_all[i]; nn = np.linalg.norm(n); n = n / nn if nn > 0 else np.array([0, 0, 1.0])
    for r, rr in ((1.6, 0), (3.0, 1), (5.0, 2)):
        ids = tree.query_ball_point(c, r)
        if ids: break
    else:
        ids = [tree.query(c)[1]]; rr = 3
    ids = np.array(ids); proj = (P[ids] - c) @ n; sel = ids[proj >= proj.max() - 0.9]
    sb = sel[~Dc[sel]]; sd = sel[Dc[sel]]
    if len(sb) == 0: sb = ids[~Dc[ids]][:8] if (~Dc[ids]).any() else sel
    wb = np.maximum(Aw[sb], 0.02); base_c = (Cc[sb] * wb[:, None]).sum(0) / wb.sum()
    cov = 0.0; dec_c = base_c
    if len(sd):
        wd = Aw[sd]; cov = min(1.0, wd.sum() / max(len(sb), len(sd), 1) * DECAL_BOOST)
        if wd.sum() > 0: dec_c = (Cc[sd] * wd[:, None]).sum(0) / wd.sum()
    colors[i] = base_c * (1 - cov) + dec_c * cov; rad_used[i] = rr
# specchio la metà destra sulla sinistra
idx = {tuple(o): k for k, o in enumerate(order)}
for i in np.nonzero(~left)[0]:
    colors[i] = colors[idx[(W - 1 - order[i, 0], order[i, 1], order[i, 2])]]
print('raggio usato 0/1/2/3:', [int((rad_used == k).sum()) for k in range(4)])
np.savez('/home/claude/work/w17/out/ember_raw_colors.npz', order=order, colors=colors, E=E[order[:,0], order[:,1], order[:,2]])
print('colore medio', colors.mean(0).round(0))
