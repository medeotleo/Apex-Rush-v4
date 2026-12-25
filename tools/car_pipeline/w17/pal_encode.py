import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.cluster.vq import kmeans2
sys.path.insert(0, '/home/claude/work/w17/py')
W, D, H = 83, 213, 48; CX = 41
AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
grid = np.load('/home/claude/work/w17/out/ember_grid.npy')
d = np.load('/home/claude/work/w17/out/ember_raw_colors.npz'); order, col = d['order'], d['colors'].copy()
seg = grid[order[:,0], order[:,1], order[:,2]]
tree = cKDTree(order + 0.5)
# 1) smoothing leggero (stesso pannello, raggio 1,8 cubetti)
nb = tree.query_ball_point(order + 0.5, 1.8)
nbs = tree.query_ball_point(order + 0.5, 1.2)
sm = np.zeros_like(col)
for i, ids in enumerate(nb):
    ids = np.array([j for j in ids if seg[j] == seg[i]]); dd = np.linalg.norm(order[ids] - order[i], axis=1)
    w = np.exp(-dd ** 2 / 0.9); sm[i] = (col[ids] * w[:, None]).sum(0) / w.sum()
# 2) tavolozza (k-means) + filtro a maggioranza sugli indici
K = 56
np.random.seed(3)
cent, lab = kmeans2(sm.astype(np.float64), K, minit='++', seed=3)
lab = lab.astype(np.int32)
for it in range(1):
    new = lab.copy()
    for i, ids in enumerate(nbs):
        ids = [j for j in ids if seg[j] == seg[i]]
        cnt = np.bincount(lab[ids], minlength=K).astype(np.float32); cnt[lab[i]] += 3.0
        new[i] = cnt.argmax()
    lab = new
# 3) tavolozza ricalcolata sui cubetti assegnati; ritocco di luminosità per il gioco (il nero resta, l'argento e il turchese si alzano)
pal = np.zeros((K, 3)); 
for k in range(K):
    m = lab == k
    pal[k] = col[m].mean(0) if m.any() else cent[k]
L = 0.3 * pal[:, 0] + 0.59 * pal[:, 1] + 0.11 * pal[:, 2]
t = np.clip((L - 40) / 80, 0, 1); g = 1 + 0.36 * (t * t * (3 - 2 * t))
pal2 = pal * g[:, None]; mx = pal2.max(1, keepdims=True); pal2 = np.where(mx > 215, pal2 * 215 / mx, pal2)
pal2 = np.clip(np.maximum(pal2.round(), 26), 0, 255).astype(int)
used = np.bincount(lab, minlength=K); keep = np.nonzero(used)[0]; remap = -np.ones(K, int); remap[keep] = np.arange(len(keep))
lab = remap[lab]; pal2 = pal2[keep]
print('colori in tavolozza', len(pal2)); print([('#%02x%02x%02x' % tuple(c), int(n)) for c, n in zip(pal2, np.bincount(lab))])
# 4) RLE (valore 1 char, lunghezza varint) nell'ordine di Vox.surface
def varint(n):
    s = ''
    while True:
        b = n & 31; n >>= 5
        if n: s += AL[b + 32]
        else: s += AL[b]; break
    return s
out = ''; i = 0; runs = 0
while i < len(lab):
    j = i
    while j < len(lab) and lab[j] == lab[i]: j += 1
    out += AL[lab[i]] + varint(j - i); runs += 1; i = j
print('runs', runs, 'caratteri', len(out))
pal_hex = ''.join('%02x%02x%02x' % tuple(c) for c in pal2)
np.savez('/home/claude/work/w17/out/ember_pal.npz', order=order, lab=lab, pal=pal2)
open('/home/claude/work/w17/out/ember_pix.txt', 'w').write(out); open('/home/claude/work/w17/out/ember_pal.txt', 'w').write(pal_hex)
# verifica: decodifica
dec = []; p = 0
while p < len(out):
    v = AL.index(out[p]); p += 1; n = 0; sh = 0
    while True:
        k = AL.index(out[p]); p += 1; n |= (k & 31) << sh; sh += 5
        if k < 32: break
    dec += [v] * n
print('round-trip', bool(np.array_equal(np.array(dec), lab)))
