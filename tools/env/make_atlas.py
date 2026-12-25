"""Sprite della scena di Monza (non serve per giocare).   python3 make_atlas.py ../../assets/env
Scala unica: S = 1,5 pixel per unità di mondo = 9,31 pixel/metro (1 px = 10,7 cm). Vista a 3/4: l'altezza si disegna verso l'alto con fattore K.
Uscita: atlas.png  (colore; alfa 255 = normale, 240 = si tinge col colore dell'istanza, 225 = foglia che lascia passare la luce)
        atlas_n.png (R,G = normale x,y ; B = altezza dal suolo in unità di mondo) · ground.png (R erba, G ciuffi/fiori, B grana) · atlas.js (rettangoli)
Ogni albero è diviso in tre strati: tronco (0), chioma bassa (1), chioma alta (2)."""
import numpy as np, sys, os, json
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../assets/env'; os.makedirs(OUT, exist_ok=True)
PPM, S, K = 9.31, 1.5, 0.8
hx = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)
OUTL = hx('#2c2133')
# rampe scura→chiara. Le ombre girano verso il verde-blu, le luci verso l'oliva caldo
SPEC = {   # h m, chioma m, forma (z/x), rampa, grandezza dei ciuffi, tronco
 'farnia':   dict(h=(18, 21), d=(10.5, 12.5), blob=(.30, .40), n=26, ramp=['#2f4438', '#43603a', '#5f7d3c', '#80984a', '#a5b25c'], cell=5.2, trunk='#5b4636', tw=.75, base=.34, sq=.92),
 'carpino':  dict(h=(14, 17), d=(7.5, 9), blob=(.28, .36), n=22, ramp=['#304a34', '#46693a', '#648b40', '#86a64c', '#adbf62'], cell=4.4, trunk='#6b6358', tw=.45, base=.26, sq=1.1),
 'robinia':  dict(h=(16, 19), d=(7, 8.5), blob=(.24, .33), n=18, ramp=['#3b5638', '#567640', '#789549', '#9bb05a', '#c0c878'], cell=3.4, trunk='#54443c', tw=.4, base=.42, sq=1.0),
 'rossa':    dict(h=(18, 21), d=(9, 11), blob=(.30, .40), n=22, ramp=['#33452f', '#4b5f38', '#6a7a3d', '#8a9147', '#aaa758'], cell=5.6, trunk='#655a50', tw=.6, base=.36, sq=.98),
 'pino':     dict(h=(17, 20), d=(6, 7), blob=(.26, .34), n=13, ramp=['#23403c', '#335a49', '#4a7654', '#688f60', '#8ba873'], cell=3.0, trunk='#9a6440', tw=.42, base=.55, sq=.62),
 'nocciolo': dict(h=(4.5, 6), d=(4.2, 5.4), blob=(.32, .42), n=14, ramp=['#33503a', '#4c7040', '#6b9048', '#8fab54', '#b6c46c'], cell=4.0, trunk='#5d4a3a', tw=.16, base=.12, sq=.92),
 'biancospino': dict(h=(1.8, 2.8), d=(2.4, 3.4), blob=(.34, .46), n=10, ramp=['#2f4a36', '#46683c', '#658645', '#88a252', '#b0bb68'], cell=3.2, trunk='#4c3e34', tw=.08, base=.05, sq=.75),
 # specie degli altri circuiti
 'palma':      dict(h=(9, 13), d=(5.6, 6.8), kind='palm', ramp=['#33502f', '#4a6b35', '#6b8a3e', '#93a94c', '#c0c266'], trunk='#8a6f55', tw=.36),
 'abete':      dict(h=(20, 24), d=(5.6, 7), blob=(.26, .36), n=30, prof='cone', ramp=['#1f3a38', '#2c4f42', '#3f684a', '#5a8253', '#7d9c60'], cell=3.0, trunk='#5b4436', tw=.4, base=.07, sq=.7),
 'cipresso':   dict(h=(11, 14), d=(2.0, 2.6), blob=(.6, .8), n=16, prof='col', ramp=['#223c34', '#30523c', '#446a42', '#5f834a', '#7f9c55'], cell=2.6, trunk='#5b4436', tw=.2, base=.05, sq=1.5),
 'ombrello':   dict(h=(13, 16), d=(9, 12), blob=(.26, .34), n=22, prof='flat', ramp=['#2b4a36', '#3e643d', '#587f43', '#7c9a4c', '#a3b45c'], cell=3.4, trunk='#8a5f45', tw=.5, base=.66, sq=.55),
 'eucalipto':  dict(h=(17, 21), d=(8, 10), blob=(.22, .32), n=18, ramp=['#41553f', '#5b7050', '#788b5c', '#99a56e', '#bcc088'], cell=3.6, trunk='#c9b8a4', tw=.55, base=.46, sq=.8),
 'acero':      dict(h=(13, 16), d=(8, 10), blob=(.30, .40), n=22, ramp=['#2f4f33', '#457038', '#64933e', '#8bb24a', '#b9cf62'], cell=4.6, trunk='#6a5a4c', tw=.45, base=.28, sq=.98),
 'betulla':    dict(h=(12, 15), d=(4.8, 6), blob=(.26, .36), n=16, ramp=['#3d5a38', '#587941', '#7a984a', '#a0b557', '#c8cf74'], cell=3.0, trunk='#e6e0d6', tw=.24, base=.34, sq=1.15),
 'pioggia':    dict(h=(15, 18), d=(14, 17), blob=(.22, .30), n=30, prof='flat', ramp=['#28482f', '#3b6436', '#55803d', '#789d46', '#9fb855'], cell=4.4, trunk='#5a4a40', tw=.8, base=.48, sq=.6),
 'quercia':    dict(h=(8, 11), d=(9, 12), blob=(.28, .38), n=22, ramp=['#33472f', '#4a5f37', '#677b41', '#88964d', '#aab05f'], cell=4.4, trunk='#554840', tw=.6, base=.26, sq=.72),
 'giallo':     dict(h=(9, 12), d=(7, 9), blob=(.28, .38), n=20, ramp=['#5a6a30', '#8a8a34', '#c2a838', '#e6c548', '#f6e07a'], cell=3.8, trunk='#5d4a3e', tw=.4, base=.34, sq=.8),
 'ciliegio':   dict(h=(6, 8.5), d=(6.5, 8), blob=(.28, .38), n=18, ramp=['#a86a86', '#c98aa2', '#e4abbd', '#f3cbd5', '#fce8ea'], cell=3.6, trunk='#4a3a3c', tw=.4, base=.28, sq=.78),
 'jacaranda':  dict(h=(9, 12), d=(8, 10), blob=(.28, .38), n=20, ramp=['#4e4a78', '#6c62a0', '#8d80c0', '#ad9fd8', '#cfc4ec'], cell=3.8, trunk='#5b4c48', tw=.4, base=.34, sq=.8),
 'macchia':    dict(h=(.8, 1.5), d=(1.6, 2.8), blob=(.34, .46), n=9, ramp=['#6a6a44', '#838054', '#9d9764', '#b7ae78', '#d0c592'], cell=2.6, trunk='#6a5a44', tw=.06, base=.05, sq=.7),
 'oleandro':   dict(h=(1.6, 2.6), d=(2.2, 3.2), blob=(.34, .46), n=10, ramp=['#2f5238', '#47743f', '#6b9446', '#d9688a', '#f3a5b6'], cell=2.8, trunk='#5a4a3e', tw=.08, base=.05, sq=.8),
}
def cells(w, h, size, R):
    """voronoi grossolano: indice della cella e scarto dal centro, per i ciuffi di foglie"""
    gx, gy = int(w/size)+3, int(h/size)+3
    px = (np.arange(gx)[:, None]+R.random((gx, gy))-1)*size; py = (np.arange(gy)[None]+R.random((gx, gy))-1)*size
    P = np.stack([px.ravel(), py.ravel()], 1); Y, X = np.mgrid[0:h, 0:w]
    best = np.full((h, w), 1e9); idx = np.zeros((h, w), int)
    for i, (a, b) in enumerate(P):
        x0, x1, y0, y1 = int(max(0, a-2.2*size)), int(min(w, a+2.2*size)), int(max(0, b-2.2*size)), int(min(h, b+2.2*size))
        if x0 >= x1 or y0 >= y1: continue
        d = (X[y0:y1, x0:x1]-a)**2+((Y[y0:y1, x0:x1]-b)*1.25)**2; m = d < best[y0:y1, x0:x1]
        best[y0:y1, x0:x1][m] = d[m]; idx[y0:y1, x0:x1][m] = i
    return idx, P
def palm(sp, seed):
    c = SPEC[sp]; R = np.random.default_rng(seed); H = R.uniform(*c['h'])*PPM; r = R.uniform(*c['d'])*PPM/2; W = int(2*r)+10; up = int(K*H+r*.9)+8; dn = int(r*.5)+6; h = up+dn; ox, oy = W/2, up; out = []
    ramp = [hx(q) for q in c['ramp']]; lean = R.uniform(-.10, .10); topx = ox+lean*H*K
    mk = lambda: (np.zeros((h, W, 3)), np.zeros((h, W)), np.zeros((h, W, 3)), np.zeros((h, W)))
    rgb, al, N, Z = mk(); tw = c['tw']*PPM; col = hx(c['trunk'])
    for yy in range(int(K*H)+1):
        z = yy/K; u0 = z/H; half = tw/2*(1.25-.45*u0); cx = ox+lean*K*H*u0*u0; row = oy-yy
        for x in range(int(np.floor(cx-half)), int(np.ceil(cx+half))+1):
            u = (x+.5-cx)/max(.6, half)
            if abs(u) > 1.05 or not 0 <= x < W: continue
            rgb[row, x] = np.clip(col*((.78 if (yy//2) % 2 else 1.08)-.25*abs(u)), 0, 255); al[row, x] = 255; N[row, x] = (np.clip(u, -.9, .9), .5, .3); Z[row, x] = z
    out.append((rgb, al, N, Z)); n = 15
    for part in (0, 1):
        rgb, al, N, Z = mk(); B = np.full((h, W), -1e9)
        for i in range(n):
            a = i*2*np.pi/n+R.uniform(-.15, .15); inner = i % 2 == part
            if not inner: continue
            L = r*(R.uniform(.86, 1.0) if part == 0 else R.uniform(.62, .82)); rise = .34 if part else .16
            for t in np.linspace(0, 1, int(L*2.2)):
                z = H+L*(rise*np.sin(np.pi*min(1, t*1.15))-.42*t*t); px_, py_ = topx+np.cos(a)*L*t, oy+np.sin(a)*L*t*.95-K*z; wd = 2.6*np.sin(np.pi*min(1, .12+t*.86))+.5
                for q in np.arange(-wd, wd+.5, .7):
                    x, y = int(px_-np.sin(a)*q), int(py_+np.cos(a)*q*.9+abs(q)*.45)
                    if 0 <= x < W and 0 <= y < h and z-abs(q)*.4 > B[y, x]:
                        B[y, x] = z-abs(q)*.4; v = 1.2+part*1.1+(1-abs(q)/(wd+.1))*1.3-(t*1.0)+(.5 if int(t*L) % 3 == 0 else -.2); rgb[y, x] = ramp[int(np.clip(round(v), 0, 4))]; al[y, x] = 225; N[y, x] = (np.cos(a)*(.3+t*.6)-np.sin(a)*q*.12, np.sin(a)*(.3+t*.6)+np.cos(a)*q*.12, .8); Z[y, x] = max(1, z)
        M = al > 0; e = M & ~(np.roll(M, 1, 0) & np.roll(M, -1, 0) & np.roll(M, 1, 1) & np.roll(M, -1, 1)); rgb[e] = rgb[e]*.62+OUTL*.12; N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-6; out.append((rgb, al, N, Z))
    return out, (ox, oy), H, r, W, h
def tree(sp, seed):
    if SPEC[sp].get('kind') == 'palm': return palm(sp, seed)
    c = SPEC[sp]; R = np.random.default_rng(seed); H = R.uniform(*c['h'])*PPM; D = R.uniform(*c['d'])*PPM; r = D/2
    zb = H*c['base']; ch = H-zb; W = int(D*1.16)+8; up = int(K*H+r*.55)+8; dn = int(r*.62)+8; h = up+dn; ox, oy = W/2, up
    bl = []
    for i in range(c['n']):
        t = (i+.5)/c['n']; a = i*2.39996+R.uniform(-.4, .4); zz = t; prof = np.sin(np.pi*min(1, .16+.80*zz))**.6 if sp != 'pino' else (.55+.45*np.sin(np.pi*zz)); pf = c.get('prof'); prof = (1.02-zz)**.9*.98+.04 if pf == 'cone' else .5+.5*np.sin(np.pi*min(1, .2+zz*.8)) if pf == 'col' else 1. if pf == 'flat' else prof
        br = r*R.uniform(*c['blob'])*(1 if zz < .85 else .9)*(1.25-.75*zz if pf == 'cone' else 1); rad = max(0, r*prof-br)*np.sqrt(R.uniform(.02, 1) if pf == 'flat' else R.uniform(.45, 1))
        bl.append((ox+np.cos(a)*rad, np.sin(a)*rad*.92, zb+br*.6+zz*(ch-br*1.5), br, br*c['sq']))
    Y, X = np.mgrid[0:h, 0:W].astype(float); idx, P = cells(W, h, c['cell'], R); cr = R.random(len(P))
    # ogni pixel prende forma e luce dal centro del suo ciuffo → bordi e toni a grappoli, non sfumati
    QX, QY = P[idx, 0]*.75+X*.25, P[idx, 1]*.75+Y*.25
    out = []; zmid = zb+ch*.52
    for part in (0, 1):
        T = np.full((h, W), -1e9); N = np.zeros((h, W, 3)); tone = np.zeros((h, W))
        for bx, by, bz, br, bh in bl:
            if (bz >= zmid) != (part == 1): continue
            e = br/bh; ax, ay = QX-bx, QY-oy-by; # punto = (x, y0+K t, t); ellissoide con asse z bh
            A = K*K+e*e; B = 2*(ay*K-bz*e*e); C = ax*ax+ay*ay+bz*bz*e*e-br*br; dd = B*B-4*A*C; ok = dd > 0
            t = np.where(ok, (-B+np.sqrt(np.maximum(dd, 0)))/(2*A), -1e9); m = ok & (t > T)
            T[m] = t[m]; n = np.stack([ax, ay+K*t, (t-bz)*e], -1)/br; N[m] = n[m]; tone[m] = ((t-bz)/bh)[m]
        M = T > -1e8; N /= np.maximum(1e-6, np.linalg.norm(N, axis=-1, keepdims=True))
        j = (cr[idx]-.5); N[..., 0] += j*.55; N[..., 1] += (cr[(idx*7+3) % len(P)]-.5)*.55; N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-6
        ao = np.clip((T-zb)/ch, 0, 1); v = 1.0+ao*1.5+tone*1.05+j*1.5
        dy = (Y-P[idx, 1])/c['cell']; v += np.where(dy > .42, -.8, 0)+np.where(dy < -.34, .45, 0)      # sotto ogni ciuffo un filo scuro, sopra un filo chiaro
        lev = np.clip(np.round(v), 0, 4).astype(int); ramp = np.array([hx(q) for q in c['ramp']]); rgb = ramp[lev]
        # buchi tra le foglie sul bordo, contorno scuro
        def er(m): return m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
        edge = M & ~er(M); hole = M & ~er(er(er(M))) & (cr[(idx*13+5) % len(P)] > .86); M = M & ~hole; edge = M & ~er(M)
        rgb = np.where(edge[..., None], ramp[0]*.62+OUTL*.38, rgb)
        al = np.where(M, 225, 0); out.append((rgb, al, N, np.maximum(T, 1)))
        if part == 0: Mlow = M
    # tronco con radici e luce laterale nella normale
    rgb = np.zeros((h, W, 3)); al = np.zeros((h, W)); N = np.zeros((h, W, 3)); N[..., 2] = 1; Z = np.zeros((h, W)); tw = c['tw']*PPM; col = hx(c['trunk'])
    lean = R.uniform(-.05, .05)
    for yy in range(int(K*(zb+ch*.5))+3):
        z = yy/K; half = tw/2*(1+1.0*np.exp(-z/(.28*PPM)))*(1-.35*z/H); cx = ox+lean*z; row = oy-yy
        if not 0 <= row < h: continue
        for x in range(int(np.floor(cx-half)), int(np.ceil(cx+half))+1):
            u = (x+.5-cx)/max(.6, half)
            if abs(u) > 1.05 or not 0 <= x < W: continue
            tnx = np.clip(u, -.95, .95); q = .86+.24*((x*3+yy//3) % 3 == 0)-.22*((x+yy//4) % 4 == 0); rgb[row, x] = np.clip(col*q*(1.12-.25*abs(u)), 0, 255) if abs(u) < .8 or half < 1.6 else col*.45+OUTL*.3
            al[row, x] = 255; N[row, x] = (tnx, np.sqrt(1-tnx*tnx), .1); Z[row, x] = z
    return [(rgb, al, N, Z)]+out, (ox, oy), H, r, W, h
# ------------------------------------------------------------------ persone
def px(lines, pal, z0=0, up=True):
    h, w = len(lines), len(lines[0]); rgb = np.zeros((h, w, 3)); al = np.zeros((h, w)); N = np.zeros((h, w, 3)); Z = np.zeros((h, w))
    for y, l in enumerate(lines):
        for x, ch in enumerate(l):
            if ch == '.': continue
            c, a = pal[ch]; rgb[y, x] = hx(c); al[y, x] = a; f = (x-(w-1)/2)/w; N[y, x] = (f*1.3, .75, .45); Z[y, x] = (h-1-y)/K
    N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-6; return rgb, al, N, Z
O = ('#2c2133', 255)
def persona(skin, hair, pose, face, cap=False):
    p = {'o': O, 's': (skin, 255), 'h': (hair, 255), 't': ('#ffffff', 240), 'u': ('#b9b4c8', 240), 'j': ('#4a5270', 255), 'k': ('#353a55', 255), 'n': ('#3a2f3c', 255), 'c': ('#ffffff', 240)}
    top = 'c' if cap else 'h'; f = face == 'S'; H1 = '..'+top*3+'..'; H2 = '.'+top*5+'.'
    H3 = ('.h'+('osos'[0:0])+('sss' if f else 'hhh')+'h.'); H3 = '.osnso.' if f else '.ohhho.'
    head = [H1, H2, H3.replace('n', 's'), '..sss..' if f else '..hhh..']
    if pose == 0: b = ['.ottto.', 'ottttto', 'otttuuo', 'osuuuso', '.ojjjo.', '.ojojo.']           # seduto
    elif pose == 1: b = ['.ottto.', 'ottttto', 'otttuto', 'osttuso', '.ottuo.', '.ojjjo.', '.ojojo.', '.ojojo.', '.okoko.', '.nn.nn.']
    else:
        head = ['s.'+top*3+'.s', 'st'[0]+top*5+'s', 'o'+H3[1:6].replace('n', 's')+'o', 'ts'+('sss' if f else 'hhh')[:3]+'st']; b = ['ottttto', '.ottto.', '.ottuo.', '.ottuo.', '.ojjjo.', '.ojojo.', '.ojojo.', '.okoko.', '.nn.nn.']
    return px(head+b, p)
def tuta(pose, face):                                              # meccanico o commissario: tuta e casco tinti
    p = {'o': O, 't': ('#ffffff', 240), 'u': ('#b9b4c8', 240), 'w': ('#f4f1ea', 255), 'v': ('#1b2233', 255), 'g': ('#23252f', 255), 'n': ('#2a2530', 255)}
    head = {'S': ['.owwwo.', 'owwwwwo', 'owvvvwo', '.ovvvo.'], 'N': ['.owwwo.', 'owwwwwo', 'owwwwwo', '.owwwo.'], 'E': ['.owwwo.', 'owwwwwo', 'owwvvvo', '.owvvo.']}[face]
    if pose == 0: b = ['ottttto', 'ottttto', 'otttuto', 'ogttugo', '.ottuo.', '.ottuo.', '.otouo.', '.otouo.', '.otouo.', '.nn.nn.']
    elif pose == 1: b = ['ottttto', 'ottttgg' if face == 'E' else 'gtttttg', 'otttuuo', '.ottuuo', '.nnonn.']     # accovacciato alla ruota
    else: b = ['ottttto', 'ottttto', 'gttttug', 'g.ttu.g', '.ottuo.', '.otouo.', '.otouo.', 'ot...uo', 'nn...nn']                 # in corsa / spinge
    return px(head+b, p)
def flat(rgb, al, z=0):
    h, w = al.shape; N = np.zeros((h, w, 3)); N[..., 2] = 1; return rgb, al, N, np.full((h, w), z)
# ------------------------------------------------------------------ impacchettamento
items = []; meta = {'S': S, 'K': K, 'tree': {}, 'man': {}, 'crowd': [], 'misc': {}}
for si, sp in enumerate(SPEC):
    meta['tree'][sp] = []
    for v in range(4):
        L, (ox, oy), H, r, W, h = tree(sp, 100*si+v+7); rec = {'ox': round(ox, 1), 'oy': oy, 'h': round(H/S, 1), 'r': round(r/S, 1), 'l': []}
        for a in L:
            if not (a[1] > 0).any(): a[1][int(oy)-1, int(ox)] = 225; a[0][int(oy)-1, int(ox)] = hx(SPEC[sp]['ramp'][0])
            ys, xs = np.where(a[1] > 0); y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1; q = [0]*6; rec['l'].append(q)
            items.append((tuple(z[y0:y1, x0:x1] for z in a), q, x0-ox, y0-oy))
        meta['tree'][sp].append(rec)
rng = np.random.default_rng(3); SK = ['#efc49c', '#d7a07a', '#a9714e', '#6d4634']; HR = ['#3a2a2c', '#5e4030', '#8a6238', '#2b2530', '#a88c5a', '#77716f']
for v in range(12):
    row = []; sk, hr, cap = SK[rng.integers(4)], HR[rng.integers(6)], rng.random() < .4
    for face in 'SN':
        for pose in range(3):
            a = persona(sk, hr, pose, face, cap); q = [0]*6; row.append(q); items.append((a, q, -a[1].shape[1]/2, -a[1].shape[0]))
    meta['crowd'].append(row)
for face in 'SNE':
    meta['man'][face] = []
    for pose in range(3): a = tuta(pose, face); q = [0]*6; meta['man'][face].append(q); items.append((a, q, -a[1].shape[1]/2, -a[1].shape[0]))
items.sort(key=lambda t: -t[0][1].shape[0]); AW = 2048; x = y = rowh = 0; pos = []
for a, q, ox, oy in items:
    h, w = a[1].shape
    if x+w+1 > AW: x = 0; y += rowh+1; rowh = 0
    pos.append((x, y)); rowh = max(rowh, h); x += w+1
AH = y+rowh+1; AH = (AH+63)//64*64; assert AH <= 4096, AH; A = np.zeros((AH, AW, 4), np.uint8); B = np.zeros((AH, AW, 3), np.uint8); B[..., :2] = 128
for (a, q, ox, oy), (x, y) in zip(items, pos):
    rgb, al, N, Z = a; h, w = al.shape; A[y:y+h, x:x+w, :3] = np.clip(rgb, 0, 255); A[y:y+h, x:x+w, 3] = al
    B[y:y+h, x:x+w, 0] = np.clip(np.round((N[..., 0]*.5+.5)*15)*17, 0, 255); B[y:y+h, x:x+w, 1] = np.clip(np.round((N[..., 1]*.5+.5)*15)*17, 0, 255); B[y:y+h, x:x+w, 2] = np.clip(Z/S/2*2 if Z.max() < 0 else Z/S, 0, 255)
    q[:] = [int(x), int(y), int(w), int(h), round(float(ox), 1), round(float(oy), 1)]
A[A[..., 3] == 0] = 0
Image.fromarray(A).save(OUT+'/atlas.png'); Image.fromarray(B).save(OUT+'/atlas_n.png'); meta['w'], meta['hh'] = AW, AH
# ------------------------------------------------------------------ terreno 512×512 ripetibile (1 px = 1 px d'arte)
G = np.zeros((512, 512, 3), np.uint8); R = np.random.default_rng(11)
def rep(ch, y, x, v): G[y % 512, x % 512, ch] = v
def vn(f):
    g = R.random((f, f)); i = np.arange(512)*f/512; a = np.floor(i).astype(int); t = i-a; t = t*t*(3-2*t); b = (a+1) % f
    return (g[np.ix_(a, a)]*np.outer(1-t, 1-t)+g[np.ix_(b, a)]*np.outer(t, 1-t)+g[np.ix_(a, b)]*np.outer(1-t, t)+g[np.ix_(b, b)]*np.outer(t, t))
G[..., 0] = np.clip((vn(8)*.55+vn(24)*.3+vn(64)*.15)*255, 0, 255)                                  # macchie irregolari
for _ in range(5200):                                                                              # ciuffi d'erba: trattini scuri e chiari
    y, x = R.integers(512, size=2); v = 40 if R.random() < .55 else 70
    for d, (dy, dx) in enumerate([(0, 0), (-1, 0), (-1, 1), (0, 2), (-2, 1)][:R.integers(2, 6)]): rep(1, y+dy, x+dx, v)
cl = R.integers(512, size=(34, 2))
for _ in range(620):                                                                               # fiori a gruppi: 5 pixel con centro
    if R.random() < .8: c = cl[R.integers(len(cl))]; y, x = (c+R.normal(0, 17, 2)).astype(int)
    else: y, x = R.integers(512, size=2)
    k = [120, 140, 160, 180, 200][R.integers(5)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): rep(1, y+dy, x+dx, k)
    rep(1, y, x, 230); rep(1, y+2, x, 100); 
G[..., 2] = np.clip(128+R.normal(0, 42, (512, 512)), 0, 255)                                        # grana per asfalto e ghiaia
for _ in range(700): y, x = R.integers(512, size=2); s = R.integers(1, 3); rep(2, y, x, 235); rep(2, y, x+s-1, 235)
Image.fromarray(G).save(OUT+'/ground.png'); json.dump(meta, open('/tmp/atlas.json', 'w'))
open(OUT+'/atlas.js', 'w').write('/* generato da tools/env/make_atlas.py */\nwindow.ENV_ATLAS='+json.dumps(meta, separators=(',', ':'))+';\n'); print(AW, AH, len(items))
