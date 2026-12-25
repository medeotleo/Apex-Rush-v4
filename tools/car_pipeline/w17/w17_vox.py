import numpy as np, trimesh, pickle, sys
from scipy import ndimage as ndi
VS = 0.025; W, D, H = 83, 213, 48
SC = float(sys.argv[1]) if len(sys.argv) > 1 else 0.985       # riduzione uniforme per far stare i 5,39 m del W17 nei 213 cubetti (5,325 m)
sc = trimesh.load('/home/claude/work/w17/src/source/f1_2026_w17.glb', force='scene')
parts = sc.dump(concatenate=False)
names = [getattr(p.visual.material, 'name', '?') for p in parts]
allv = np.vstack([p.vertices for p in parts])
zmin, zmax = allv[:,2].min(), allv[:,2].max(); ymin = allv[:,1].min()
Lc = (zmax - zmin) * SC / VS                                  # lunghezza in cubetti
off_len = (D - Lc) / 2                                        # centro la lunghezza nella griglia
print('lunghezza in cubetti', round(Lc, 1), 'margine', round(off_len, 2))
def to_grid(P):          # world (x, y alto, z lung) -> grid (gx larghezza, gy lunghezza, gz altezza), in unità di cubetto (continue)
    gx = P[:,0] * SC / VS + W / 2
    gy = (P[:,2] - zmin) * SC / VS + off_len
    gz = (P[:,1] - ymin) * SC / VS
    return np.stack([gx, gy, gz], 1)
rng = np.random.default_rng(1)
occ = np.zeros((W, D, H), bool); matcount = {}
cloud = []    # (gx,gy,gz, mat_index, face_idx, part_idx, u, v)
tot = 0
for pi, p in enumerate(parts):
    area = p.area; n = int(max(200, area / (VS * SC * 0.35) ** 2 * 0 + area / (0.0105 ** 2)))   # densità ~ 1 punto ogni 1 cm^2
    pts, fi = trimesh.sample.sample_surface(p, n, seed=pi + 1)
    bary = trimesh.triangles.points_to_barycentric(p.triangles[fi], pts)
    uv = p.visual.uv if getattr(p.visual, 'uv', None) is not None else None
    if uv is not None:
        tri_uv = uv[p.faces[fi]]; puv = np.einsum('ij,ijk->ik', bary, tri_uv)
    else: puv = np.zeros((len(pts), 2))
    G = to_grid(pts); tot += len(G)
    ix = np.floor(G).astype(int); ok = (ix[:,0]>=0)&(ix[:,0]<W)&(ix[:,1]>=0)&(ix[:,1]<D)&(ix[:,2]>=0)&(ix[:,2]<H)
    occ[ix[ok,0], ix[ok,1], ix[ok,2]] = True
    cloud.append((G[ok].astype(np.float32), np.full(ok.sum(), pi, np.int16), puv[ok].astype(np.float32)))
    print(pi, names[pi][:26].ljust(26), 'area %.2f m2'%area, 'punti', n, 'fuori griglia', int((~ok).sum()))
print('punti totali', tot, ' voxel di guscio', int(occ.sum()))
# riempimento cavità: flood dall'esterno (6-connesso), come nella pipeline originale
pad = np.pad(~occ, 1, constant_values=True)
lab, nl = ndi.label(pad); outside = (lab == lab[0,0,0])[1:-1,1:-1,1:-1]
solid = ~outside
print('pieni dopo riempimento', int(solid.sum()))
np.save('/home/claude/work/w17/w17_shell.npy', occ); np.save('/home/claude/work/w17/w17_solid.npy', solid)
G = np.vstack([c[0] for c in cloud]); M = np.concatenate([c[1] for c in cloud]); UV = np.vstack([c[2] for c in cloud])
np.savez('/home/claude/work/w17/w17_cloud.npz', G=G, M=M, UV=UV, names=np.array(names))
print('cloud', G.shape)
