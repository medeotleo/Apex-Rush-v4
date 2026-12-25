"""Pennello per la pixel art dei menu: 288x216, un pixel = un pixel della gara (circa 3,3 px di telefono).
Ogni forma e' un contorno disegnato a mano (spline), riempito con una scala di toni a gradini. Niente 3D."""
import numpy as np, cairocffi as cairo, cv2, json, os
from PIL import Image
W, H = 288, 216
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def hx(c): c = c.lstrip('#'); return [int(c[i:i+2], 16) for i in (0, 2, 4)]
def ramp(s): return np.array([hx(c) for c in s.split()], np.float32)
R = dict(
  asf=ramp('#2b273a #3b3548 #51475a #6b5c6b #867079 #9d858a #b89d9c #d3b7ac'),
  fuga=ramp('#3d374e #574f66 #7d6c7d #ab9297 #d0b1ad #edccc3 #fde4d0'),
  erba=ramp('#262b2c #3a3f30 #56603a #7e8743 #a9ab4c #d0c55f #f1e271 #fff79a'),
  fog=ramp('#1f2530 #2c3634 #41523a #5f733c #879546 #b3b655 #dcd36c #fdf09a'),
  fogv=ramp('#1c2632 #263a38 #36573c #4f7a3e #76a046 #a7c257 #d9dd74 #fbf3a4'),
  oro=ramp('#33263a #5a3b3d #8a5a3c #bd8140 #e5ad4e #fbd674 #fff1b0'),
  rosso=ramp('#2c1530 #521b38 #8a2138 #c02a36 #e83f3c #ff6a52 #ff9d74 #ffd9ae'),
  bianco=ramp('#3a3552 #5d5673 #8a7f95 #b9a9b0 #e2cfc6 #faeadb #fffaf0'),
  nero=ramp('#15121f #211c2c #2f2839 #433a4a #61525c #8b7470 #c3a48c'),
  verde=ramp('#10212c #123a3c #155a4c #1f7f61 #42a878 #86d093 #d6f2b4'),
  aranc=ramp('#33182e #682a32 #a8432c #e06a28 #ff9238 #ffbe60 #ffe7a6'),
  blu=ramp('#161734 #1e2659 #27418e #3565c4 #5a93e6 #95c4f2 #e0f0ee'),
  legno=ramp('#2a1b2c #47293a #6d3f3e #98603f #c58a4e #e9b96c #ffe3a2'),
  muro=ramp('#3a3350 #4f4664 #645870 #857689 #ab979f #d3bab2 #f6dcc6'),
  pelle=ramp('#43233a #6b3645 #97524c #bf7657 #df9d6e #f6c48d #ffe2b2 #fff3d2'),
  cap=ramp('#1b1220 #2b1a27 #43282d #653e34 #8f5d3e #bf8a4f #edc27a'),
  ciano=ramp('#14313c #1d5a66 #2f8f92 #6fcfc0 #d2fbe6'),
)
OUT = np.array(hx('#1a1526'), np.float32)
def spline(P, closed=True, n=10):
    P = np.array(P, float); m = len(P); out = []
    for i in range(m if closed else m - 1):
        g = (lambda k: P[k % m]) if closed else (lambda k: P[min(max(k, 0), m - 1)])
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return np.array(out)
T = [1., 0., 0., 1.]     # scala e spostamento del disegno in corso (vista)
def vista(k=1., x=0., y=0., fx=1.): T[:] = [k, x, y, fx]     # fx = -1: disegno specchiato
def _surf(fn):
    s = cairo.ImageSurface(cairo.FORMAT_A8, W, H); c = cairo.Context(s); c.translate(T[1], T[2]); c.scale(T[0]*T[3], T[0]); fn(c); s.flush()
    return (np.frombuffer(s.get_data(), np.uint8).reshape(H, s.get_stride())[:, :W] > 118)
def poly(P, smooth=False):
    Q = spline(P) if smooth else P
    def f(c):
        for i, (x, y) in enumerate(Q): (c.line_to if i else c.move_to)(x, y)
        c.close_path(); c.fill()
    return _surf(f)
def blob(P): return poly(P, True)
def ell(cx, cy, rx, ry, a=0):
    def f(c): c.translate(cx, cy); c.rotate(a); c.scale(max(rx, .01), max(ry, .01)); c.arc(0, 0, 1, 0, 7); c.fill()
    return _surf(f)
def line(P, w=1, smooth=False, w2=None):
    Q = np.array(spline(P, False) if smooth else P, float)
    if w2 is not None:
        m = np.zeros((H, W), bool); n = len(Q)
        for i in range(n-1): m |= line([Q[i], Q[i+1]], w+(w2-w)*i/max(1, n-2))
        return m
    def f(c):
        c.set_line_width(max(w, 1.05/T[0]) if w >= .9 else w); c.set_line_cap(1); c.set_line_join(1)
        for i, (x, y) in enumerate(Q): (c.line_to if i else c.move_to)(x, y)
        c.stroke()
    return _surf(f)
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32) + .5
def lin(x0, y0, v0, x1, y1, v1):
    kx = T[0]*T[3]; x0, y0, x1, y1 = x0*kx+T[1], y0*T[0]+T[2], x1*kx+T[1], y1*T[0]+T[2]
    dx, dy = x1-x0, y1-y0; t = np.clip(((XX-x0)*dx+(YY-y0)*dy)/(dx*dx+dy*dy), 0, 1); return v0+(v1-v0)*t
def rad(cx, cy, rx, ry, v0, v1):
    cx, cy, rx, ry = cx*T[0]*T[3]+T[1], cy*T[0]+T[2], rx*T[0], ry*T[0]; return v0+(v1-v0)*np.clip(np.hypot((XX-cx)/rx, (YY-cy)/ry), 0, 1)
def noise(seed, s, sy=None):
    r = np.random.default_rng(seed); sy = sy or s
    return cv2.resize(r.random((int(H/sy)+3, int(W/s)+3), np.float32), (W, H), interpolation=cv2.INTER_CUBIC)-.5
SUN = np.array([-.62, -.62, .48])
def tondo(mask, w, sun=SUN):
    """luce su una forma gonfia: chiara verso il sole (alto a sinistra), scura dal lato opposto"""
    w = w*T[0]; d = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5); t = np.clip(d/w, 0, 1); h = np.sqrt(1-(1-t)**2)*w
    h = cv2.GaussianBlur(h, (0, 0), max(.8, w*.18)); gy, gx = np.gradient(h); n = np.sqrt(gx*gx+gy*gy+1)
    return np.clip(.5+.5*(-(gx*sun[0]+gy*sun[1])*-1*-1+sun[2]*.6)/n, 0, 1)
class Foglio:
    def __init__(s): s.c = np.zeros((H, W, 3), np.float32); s.a = np.zeros((H, W), bool)
    def f(s, mask, rp, L=.6, k=0, seed=1):
        """riempi: L 0..1 sulla scala di toni; k = grana che sporca il confine tra i gradini"""
        r = R[rp] if isinstance(rp, str) else rp; L = np.broadcast_to(np.asarray(L, np.float32), (H, W))
        if k: L = L+noise(seed, 2)*k
        i = np.clip((L*len(r)).astype(int), 0, len(r)-1); s.c[mask] = r[i][mask]; s.a |= mask; return mask
    def col(s, mask, c): s.c[mask] = hx(c); s.a |= mask; return mask
    def mul(s, mask, c, k=1):
        m = np.array(hx(c), np.float32)/255; s.c[mask] *= (1-k)+k*m; return mask
    def add(s, mask, c, k):
        s.c[mask] += (np.array(hx(c), np.float32)-s.c[mask])*(k[mask][:, None] if isinstance(k, np.ndarray) else k)
    def su(s, o, contorno=True, colore=None):
        if contorno:
            e = cv2.dilate(o.a.astype(np.uint8), np.array([[0,1,0],[1,1,1],[0,1,0]], np.uint8)).astype(bool) & ~o.a
            s.c[e] = OUT if colore is None else hx(colore); s.a |= e
        s.c[o.a] = o.c[o.a]; s.a |= o.a
    def img(s): return Image.fromarray(np.clip(s.c, 0, 255).astype(np.uint8))
# --- sprite della gara -------------------------------------------------------
_t = open(ROOT+'/assets/env/atlas.js').read(); ATL = json.loads(_t[_t.index('{'):_t.rindex('}')+1])
_im = np.asarray(Image.open(ROOT+'/assets/env/atlas.png').convert('RGBA'))
def albero(F, sp, i, x, y, luce=0., rp=None, vela=None, vk=0, salta=1):
    """un albero della gara (stesso sprite, stessi pixel), illuminato dal sole basso a sinistra"""
    o = Foglio(); q = ATL['tree'][sp][i % 4]; al = np.zeros((H, W), bool); lum = np.zeros((H, W), np.float32); tr = np.zeros((H, W), bool)
    for n, (sx, sy, w, h, ox, oy) in enumerate(q['l']):
        s = _im[sy:sy+h, sx:sx+w][::salta, ::salta]; X, Y = int(round(x+ox/salta)), int(round(y+oy/salta)); h, w = s.shape[:2]
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X+w), min(H, Y+h)
        if x1 <= x0 or y1 <= y0: continue
        p = s[y0-Y:y1-Y, x0-X:x1-X]; m = p[..., 3] > 110; g = (p[..., :3]*[.3, .6, .1]).sum(2)/255
        lum[y0:y1, x0:x1][m] = g[m]; al[y0:y1, x0:x1] |= m
        if n == 0: tr[y0:y1, x0:x1] |= m
        else: tr[y0:y1, x0:x1] &= ~m
        o.c[y0:y1, x0:x1][m] = p[..., :3][m]
    ch = al & ~tr
    if ch.any():
        v = lum[ch]; lo, hi = np.percentile(v, 5), np.percentile(v, 96); g = np.clip((lum-lo)/(hi-lo+1e-6), 0, 1)
        o.f(ch, 'fog' if rp is None else rp, g*.52+tondo(ch, 22/salta)*.62-.16+luce)
    if tr.any(): o.f(tr, 'legno', np.clip(lum*1.6, 0, .6)+luce)
    if vela: o.add(o.a, vela, vk)
    s = F; s.c[o.a] = o.c[o.a]; s.a |= o.a; return ch
def persona(F, x, y, s, r, luce=.7, maglia=None):
    """uno spettatore: x, y = spalle; s = larghezza delle spalle in pixel"""
    maglie = ['oro', 'aranc', 'rosso', 'bianco', 'verde', 'blu', 'oro', 'aranc', 'bianco', 'nero']; m = maglia or maglie[r.integers(len(maglie))]
    pel = r.choice([.35, .5, .62, .74, .8]); h = s*.62; o = Foglio()
    if s < 5:
        X, Y = int(round(x)), int(round(y)); w = 4 if s > 4.2 else 3 if s > 2.8 else 2 if s > 1.6 else 1
        def px(x0, y0, x1, y1, rp, L):
            x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
            if x1 > x0 and y1 > y0: q = R[rp]; F.c[y0:y1, x0:x1] = q[int(np.clip(L, 0, .99)*len(q))]
        cu = r.random() < .4; cc = r.choice([.15, .3, .5, .8])
        px(X, Y, X+w, Y+w, m, luce-.12); px(X, Y, X+max(1, w//2), Y+max(1, w-1), m, luce+.14)
        if w == 1: px(X, Y-1, X+1, Y, 'pelle', pel*luce+.2); return
        hx0, hx1 = (X+1, X+w-1) if w > 3 else (X, X+max(1, w-1))
        px(hx0, Y-2, hx1, Y, 'pelle', pel*luce+.22); px(hx0, Y-3, hx1, Y-1-(w < 3), m if cu else 'cap', luce if cu else cc)
        if w > 3: px(hx1, Y-2, hx1+1, Y, 'cap', .1)
        if r.random() < .12 and w > 2: px(X-1, Y-3, X, Y+1, 'pelle', pel*luce+.2)
        return
    b = blob([(x-s*.5, y+s*1.1), (x-s*.52, y+s*.2), (x-s*.25, y-s*.05), (x+s*.25, y-s*.05), (x+s*.52, y+s*.2), (x+s*.5, y+s*1.1)]); o.f(b, m, tondo(b, s*.4)*.7+luce*.4)
    if r.random() < .3:
        q = r.choice([-1, 1]); a = line([(x+q*s*.42, y+s*.2), (x+q*s*.62, y-s*.5), (x+q*s*.45, y-s*1.05)], s*.2); o.f(a, 'pelle', pel*luce+.2)
    t = ell(x, y-s*.36, s*.27, s*.33); o.f(t, 'pelle', tondo(t, s*.3)*.35+pel*luce)
    c = ell(x, y-s*.60, s*.30, s*.19) ; o.f(c, m if r.random() < .45 else 'cap', luce*.9 if r.random() < .5 else .35)
    F.su(o, colore='#3a2540')
def salva(F, name, k=3): 
    im = F.img(); im.save(f'/tmp/px/{name}.png'); im.resize((W*k, H*k), 0).save(f'/tmp/px/{name}_big.png')
