import numpy as np, trimesh, sys
VS = 0.025; W, D, H = 83, 213, 48; SC = 0.985
sc = trimesh.load('/home/claude/work/w17/src/source/f1_2026_w17.glb', force='scene')
parts = sc.dump(concatenate=False)
names = [getattr(p.visual.material, 'name', '?') for p in parts]
allv = np.vstack([p.vertices for p in parts]); zmin = allv[:,2].min(); ymin = allv[:,1].min()
off_len = (D - (allv[:,2].max() - zmin) * SC / VS) / 2
def to_grid(P): return np.stack([P[:,0]*SC/VS + W/2, (P[:,2]-zmin)*SC/VS + off_len, (P[:,1]-ymin)*SC/VS], 1)
G_all, C_all, A_all, M_all = [], [], [], []
for pi, p in enumerate(parts):
    n = int(max(200, p.area / (0.0105 ** 2)))
    pts, fi = trimesh.sample.sample_surface(p, n, seed=pi + 1)            # stessi semi del voxelizzatore
    bary = trimesh.triangles.points_to_barycentric(p.triangles[fi], pts)
    G = to_grid(pts)
    mat = p.visual.material; img = getattr(mat, 'baseColorTexture', None)
    if getattr(p.visual, 'uv', None) is not None and img is not None:
        uv = np.einsum('ij,ijk->ik', bary, p.visual.uv[p.faces[fi]])
        a = np.asarray(img.convert('RGBA')); h, w = a.shape[:2]
        u = np.mod(uv[:, 0], 1.0); v = np.mod(1.0 - uv[:, 1], 1.0)          # trimesh: origine UV in basso; immagine: in alto
        px = np.clip((u * w).astype(int), 0, w - 1); py = np.clip((v * h).astype(int), 0, h - 1)
        rgba = a[py, px].astype(np.float32)
    else:
        f = getattr(mat, 'baseColorFactor', None); rgba = np.tile(np.array(f if f is not None else [128,128,128,255], np.float32), (len(pts), 1))
    ix = np.floor(G).astype(int); ok = (ix[:,0]>=0)&(ix[:,0]<W)&(ix[:,1]>=0)&(ix[:,1]<D)&(ix[:,2]>=0)&(ix[:,2]<H)
    G_all.append(G[ok].astype(np.float32)); C_all.append(rgba[ok, :3].astype(np.uint8)); A_all.append(rgba[ok, 3].astype(np.uint8)); M_all.append(np.full(ok.sum(), pi, np.int16))
    print(pi, names[pi][:26].ljust(26), 'colore medio', rgba[ok, :3].mean(0).round(0).tolist(), 'alfa medio', round(float(rgba[ok, 3].mean()), 0))
np.savez('/home/claude/work/w17/w17_color.npz', G=np.vstack(G_all), C=np.vstack(C_all), A=np.concatenate(A_all), M=np.concatenate(M_all), names=np.array(names))
print('ok', sum(len(g) for g in G_all))
