"""Pezzi disegnati una volta e ridipinti alla misura di ogni scena (mai ingranditi): monoposto, gomme, caschi, coppe, persone, box, cieli."""
from paint import *
OGNI = np.ones((H, W), bool)
def hull(*ms):
    z = np.zeros((H, W), np.uint8); p = [np.argwhere(m)[:, ::-1] for m in ms if m.any()]
    if not p: return z.astype(bool)
    p = np.vstack(p).astype(np.int32)
    if len(p) > 2: cv2.fillConvexPoly(z, cv2.convexHull(p), 1)
    return z.astype(bool)
def gomma(o, cx, cy, rx, ry, dx, dy, banda='oro', cerchio='nero', l=0., grande=False, inciso=False):
    """gomma vista di tre quarti: fianco ellittico + battistrada"""
    a = ell(cx, cy, rx, ry); b = ell(cx+dx, cy+dy, rx*.97, ry*.97); h = hull(a, b)
    o.f(h, 'nero', lin(0, cy-ry, .74, 0, cy+ry*.9, .04)+l+(lin(cx+dx-rx, 0, .06, cx+dx+rx, 0, -.10) if dx > 0 else 0))
    o.f(h & ell(cx+dx*.5, cy-ry*.86, abs(dx)*.6+rx*.5, ry*.16), 'nero', .90+l)
    if inciso:
        for q in np.linspace(.15, .9, 5):
            o.f(line([(cx+dx*q-rx*.1, cy-ry*.98), (cx+dx*q+rx*.55, cy-ry*.55), (cx+dx*q+rx*.8, cy)], 1.4, True) & h & ~a, 'nero', .12)
    o.f(a, 'nero', tondo(a, max(2, ry*.2))*.42+.05+l)
    if ry*T[0] > 5:
        an = ell(cx, cy, rx*.82, ry*.82) & ~ell(cx, cy, rx*.72, ry*.72); ang = np.arctan2((YY-(cy*T[0]+T[2])), (XX-(cx*T[0]*T[3]+T[1]))*ry/rx)
        if ry*T[0] > 12: o.f(an & ((np.abs(np.sin(ang)) < .80)), banda, np.where(np.cos(ang) < 0, .80, .62)+l)
        else: o.f(line([(cx-rx*.72, cy-ry*.3), (cx-rx*.72, cy+ry*.3)], 1), banda, .78+l); o.f(line([(cx+rx*.72, cy-ry*.3), (cx+rx*.72, cy+ry*.3)], 1), banda, .62+l)
    c = ell(cx, cy, rx*.60, ry*.60); o.f(c, cerchio, lin(cx-rx*.5, cy-ry*.5, .30, cx+rx*.5, cy+ry*.5, .10)+l)
    if ry*T[0] > 9:
        n = 9 if ry*T[0] > 26 else 5
        for i in range(n):
            t = i*2*np.pi/n+.3; o.f(line([(cx+np.cos(t)*rx*.12, cy+np.sin(t)*ry*.12), (cx+np.cos(t)*rx*.55, cy+np.sin(t)*ry*.55)], max(1.1, rx*.07)) & c, 'nero', (.62 if np.cos(t)+np.sin(t) < .2 else .40)+l)
        o.f(ell(cx, cy, rx*.62, ry*.62) & ~ell(cx, cy, rx*.55, ry*.55), 'bianco', lin(cx-rx, cy-ry, .72, cx+rx*.4, cy+ry*.4, .10)+l)
    o.f(ell(cx, cy, max(.9, rx*.15), max(.9, ry*.13)), 'bianco', .75+l)
LIV = dict(mistral=('rosso', 'bianco', 'nero', 'bianco'), aurora=('verde', 'oro', 'verde', 'oro'), cobalt=('aranc', 'nero', 'aranc', 'nero'), solaris=('blu', 'bianco', 'blu', 'bianco'), ember=('nero', 'ciano', 'bianco', 'ciano'),
           titan=('blu', 'rosa', 'rosa', 'rosa'), zephyr=('bianco', 'blu', 'oro', 'rosso'), obsidian=('bianco', 'rosso', 'nero', 'rosso'), falcon=('navy', 'oro', 'rosso', 'oro'), orion=('nero', 'bianco', 'bianco', 'bianco'), vortex=('argento', 'rosso', 'nero', 'rosso'), grezza=('argento', 'argento', 'nero', 'bianco'))
R['rosa'] = ramp('#3b1d40 #7a2f63 #c0508f #ee82b8 #ffb1cf #ffdfe2'); R['navy'] = ramp('#12122c #1c1f49 #2b3370 #45519a #7480bd #b7b6cf'); R['argento'] = ramp('#2e2a44 #4c4763 #75708a #a39aa6 #cbc0bf #eee0d0 #fff8e8')
def tre(F, x, y, k, liv='mistral', fx=1, l=0., contorno=None, pilota=True, soft=None, banda='oro'):
    """monoposto a tre quarti da davanti, muso a destra; 210 x 90 unita'. Luce da sinistra in alto"""
    body, acc, wing, helm = LIV[liv] if isinstance(liv, str) else liv; ox = list(T); vista(k, x, y, fx); o = Foglio(); q = -.10 if fx < 0 else 0
    f = lambda P, rp, L, m=None, s=True: o.f((blob(P) if s else poly(P)) & (OGNI if m is None else m), rp, L+l+q)
    # ala posteriore
    f([(12, 8), (54, 3), (62, 7), (22, 12)], wing, .86, s=False); f([(22, 11), (62, 7), (62, 13), (22, 17)], 'nero', .22, s=False); f([(26, 12), (58, 8.8), (58, 11), (26, 14.4)], acc, .66, s=False)
    f([(41, 9), (47, 9), (47, 24), (41, 23)], 'nero', .3, s=False); f([(10, 10), (14, 7.5), (22, 10), (23, 21), (12, 21.5), (10, 18)], wing, lin(10, 8, .92, 23, 20, .62), s=False); f([(54, 2.5), (62, 5.5), (62, 14), (57, 12)], wing, .38, s=False)
    # fondo
    f([(22, 53), (32, 46), (60, 55), (96, 55), (92, 73), (85, 75), (76, 71), (55, 66), (36, 60)], 'nero', lin(30, 50, .42, 80, 72, .20), s=False); f([(22, 53), (36, 59), (56, 65), (76, 70), (76, 71.6), (54, 67), (34, 61)], 'nero', .84, s=False)
    gomma(o, 9.6, 37, 7.3, 14.8, 14.5, -1.6, banda, l=l)
    f([(30, 28), (42, 30), (42, 48), (30, 46)], 'nero', .12, s=False); o.f(line([(28, 30), (43, 34)], 1.6), 'nero', .5+l); o.f(line([(28, 42), (43, 40)], 1.6), 'nero', .5+l)
    # gomma davanti lontana
    gomma(o, 166, 52, 8.2, 14.2, 13, -1.8, banda, l=l-.06)
    for a, b in (((146, 42), (164, 41)), ((150, 50), (166, 56)), ((148, 45), (165, 49))): o.f(line([a, b], 1.6), 'nero', .5+l)
    # ala anteriore (lontana e centrale)
    f([(172, 70), (184, 60), (190, 54), (197, 60), (203, 67), (211, 69), (206, 73), (197, 74), (191, 82), (182, 86.5), (170, 86.5), (158, 82.5), (142, 72), (150, 70), (164, 75)], wing, lin(150, 70, .66, 206, 70, .46), s=False)
    f([(142, 72), (158, 82.5), (170, 86.5), (182, 86.5), (191, 82), (189, 79), (180, 83), (170, 83), (158, 79), (146, 71)], 'nero', .3, s=False); f([(178, 68), (189, 59), (193, 62), (182, 72)], acc, .72, s=False); f([(187, 53), (192, 54), (204, 67), (199, 70), (192, 62)], body, .5, s=False)
    # pancia
    m = blob([(41, 26), (45, 21), (58, 20), (72, 29), (86, 35), (97, 38), (103, 44), (102, 54), (92, 57), (70, 58.5), (56, 55.5), (47, 49.5), (42, 42), (40.5, 34)]); L = lin(60, 24, .92, 72, 60, .26)+tondo(m, 9)*.22-.10
    o.f(m, body, L+l+q); f([(43, 47), (52, 53), (66, 57), (92, 56.5), (92, 52), (68, 53), (54, 49)], body, .20, m); f([(47, 24), (60, 24), (74, 32), (88, 37), (100, 40), (88, 41), (70, 37), (56, 30)], body, .95, m)
    f([(80, 47), (95, 45), (98, 51), (90, 53), (80, 52)], 'nero', .10); 
    if k > .45: f([(48, 34), (62, 37), (76, 42), (76, 46), (60, 42), (48, 39)], acc, lin(48, 0, .86, 80, 0, .62), m)
    # cofano e presa d'aria
    m = blob([(47, 14), (60, 11.5), (74, 8.5), (84, 6.5), (91, 10), (93, 20), (98, 28), (94, 36), (80, 34.5), (68, 30), (58, 24), (47, 22)]); o.f(m, body if acc == 'oro' else acc, lin(60, 9, .96, 78, 36, .52)+l+q)
    f([(58, 13), (74, 10), (82, 8.5), (82, 10.5), (70, 14), (58, 17)], body if acc == 'oro' else acc, .99, m); o.f(ell(90.5, 16.5, 5.6, 5.8), body, .34+l); o.f(ell(91.2, 16.6, 4, 4.4), 'nero', .06)
    o.f(line([(79, 6.5), (93, 5)], 2.4), 'oro', .80+l)
    # scocca e muso
    m = blob([(82, 34), (96, 31), (112, 29.5), (122, 31), (135, 36), (150, 43), (165, 54), (177, 64.5), (186, 75), (185.5, 81), (178, 82), (166, 76), (152, 69), (138, 63.5), (126, 60), (116, 54), (106, 46), (94, 41)])
    o.f(m, body, lin(120, 38, .62, 128, 62, .22)+l+q); t = blob([(100, 33), (118, 32), (130, 35.5), (149, 43.5), (165, 54.5), (178, 66), (186, 76), (182, 78.5), (168, 67.5), (150, 56), (130, 46), (110, 39)])
    o.f(t & m, body, lin(110, 34, .97, 184, 76, .74)+l+q); f([(130, 38), (148, 45), (163, 55.5), (176, 67), (182, 75), (170, 66.5), (154, 55.5), (134, 44)], acc, lin(130, 38, .97, 182, 75, .72), t)
    if k > .5: o.f(line([(120, 33), (134, 37.5), (150, 44), (165, 54.5), (178, 66)], 1.1, True) & m, 'bianco', .98)
    # abitacolo, casco, halo
    f([(90, 29), (98, 24), (112, 24.5), (118, 31), (112, 37), (99, 36)], 'nero', .06)
    if pilota:
        c = ell(102, 27, 6.3, 6.6); o.f(c, helm, tondo(c, 6)*1.0+.08+l)
        if k > .4: f([(101, 25.5), (108, 24.5), (109, 28), (103, 30)], 'nero', lin(101, 25, .75, 108, 29, .15), c)
        o.f(blob([(94, 34), (100, 32), (108, 32.5), (111, 37), (100, 37)]), helm, .5+l)
    o.f(line([(83, 25), (94, 23), (106, 20.8), (114, 20.6), (118.5, 23)], 3, True), 'nero', .40+l); o.f(line([(84, 23.8), (94, 21.8), (106, 19.6), (114, 19.5)], 1, True), 'nero', .95+l); o.f(line([(118, 22.5), (123, 32.5)], 2.4), 'nero', .34+l)
    o.f(line([(121, 32), (135, 28.5)], 1.6), body, .5+l); o.f(ell(137, 26, 3.6, 2.3), body, .72+l); o.f(line([(90, 36), (86, 34)], 1.6), body, .5+l); o.f(ell(87, 32.6, 5.8, 2.4), body, .9+l+q)
    for a, b in (((130, 45), (118, 51)), ((140, 60), (118, 67)), ((136, 52), (120, 58))): o.f(line([a, b], 2), 'nero', .55+l)
    f([(76, 60), (83, 59), (85, 74), (77, 71)], 'nero', .6, s=False)
    # paratia vicina dell'ala, gomma vicina
    f([(129, 65), (138, 69), (149, 84), (145, 88), (135, 87.5), (117, 81), (121, 75), (130, 77)], wing, lin(125, 68, .88, 146, 86, .5), s=False); f([(117, 80), (121, 78), (136, 84.5), (149, 84.5), (145, 88), (135, 88)], 'nero', .26, s=False); f([(131, 69), (137, 71.5), (143, 80), (134, 78)], acc, .72, s=False)
    gomma(o, 102.4, 66, 10, 18.6, 13.4, -1.6, banda, l=l)
    F.su(o, colore=contorno)
    if soft: F.add(o.a, *soft)
    T[:] = ox; return o.a
def dietro(F, x, y, k, liv='mistral', fx=1, l=0., soft=None, banda='oro'):
    """monoposto a tre quarti da dietro, muso a destra; 210 x 100 unita'"""
    body, acc, wing, helm = LIV[liv] if isinstance(liv, str) else liv; ox = list(T); vista(k, x, y, fx); o = Foglio()
    f = lambda P, rp, L, m=None, s=True: o.f((blob(P) if s else poly(P)) & (OGNI if m is None else m), rp, L+l)
    f([(193, 36), (199, 38), (203, 45), (209, 46), (197, 51)], wing, .6, s=False)
    f([(136, 28), (160, 29.5), (176, 33), (172, 42), (150, 47), (142, 42)], body, lin(150, 28, .92, 150, 46, .4), s=False)
    for a, b in (((156, 33), (174, 38)), ((152, 38), (174, 42)), ((150, 45), (174, 48))): o.f(line([a, b], 1.8), 'nero', .5+l)
    gomma(o, 186.5, 45.5, 7.2, 14.6, -11.5, -1, banda, l=l)
    o.f(line([(150, 23), (151, 30)], 1.6), body, .6+l); o.f(ell(150, 22.5, 3, 2), body, .8+l)
    # gomma dietro lontana, diffusore
    gomma(o, 14, 66, 9, 17, -1, 0, banda, l=l-.12); f([(10, 66), (60, 62), (64, 84), (30, 88), (24, 84)], 'nero', lin(20, 64, .22, 60, 88, .05), s=False)
    for q in (30, 38, 46, 54): o.f(line([(q, 70), (q-1, 86)], 1.4), 'nero', .42+l)
    f([(95, 75), (125, 71), (146, 64), (165, 56), (173, 50), (173, 62), (150, 69), (130, 79), (100, 89), (94, 88)], 'nero', lin(130, 64, .56, 120, 86, .2), s=False)
    m = blob([(58, 68), (64, 53), (88, 45), (120, 43.5), (140, 40), (147, 46), (148.5, 55), (142, 64), (125, 70), (98, 75), (84, 74)]); o.f(m, body, lin(100, 44, .92, 112, 74, .24)+l); f([(66, 53), (90, 46.5), (120, 45.5), (142, 42.5), (140, 47), (116, 50), (88, 52), (68, 57)], body, .97, m)
    if k > .4: f([(100, 58), (122, 54), (140, 49), (141, 53), (122, 59), (101, 63)], acc, .72, m)
    m = blob([(64, 53), (70, 41), (85, 27), (100, 20.5), (109, 21), (113, 29), (130, 33), (146, 35), (145, 41), (120, 45), (90, 46.5)]); o.f(m, body if acc == 'oro' else acc, lin(90, 24, .97, 100, 46, .56)+l)
    o.f(line([(95, 18), (109, 17.5)], 2.4), 'oro', .8+l)
    f([(110, 28), (120, 22), (130, 23), (135, 28), (128, 33), (116, 34)], 'nero', .08); c = ell(118, 28.5, 6.2, 5.8); o.f(c, helm, tondo(c, 6)+.05+l)
    o.f(line([(108, 24), (118, 20.6), (128, 21.5), (134, 26), (131, 31)], 2.8, True), 'nero', .36+l); o.f(line([(109, 22.8), (118, 19.4), (127, 20.2)], 1, True), 'nero', .92+l)
    # ala posteriore, luce rossa
    f([(43, 60), (48, 54), (56, 51), (66, 48.5), (67, 63), (58, 72), (45, 70)], wing, lin(44, 52, .74, 66, 70, .42), s=False); f([(8, 41), (24, 45), (52, 53), (52, 59), (22, 52), (8, 47)], wing, lin(10, 40, .92, 50, 58, .62), s=False); f([(12, 43.5), (46, 53), (46, 55.5), (12, 46.5)], acc, .75, s=False)
    f([(3, 47), (8, 41.5), (24, 39), (26, 62), (20, 71), (8, 70), (5, 60)], wing, lin(3, 42, .86, 26, 68, .40), s=False); o.f(poly([(33, 62), (38, 62.5), (38, 70), (33, 69.5)]), 'rosso', .72)
    gomma(o, 85, 80, 10.6, 18.8, -16.5, -.5, banda, l=l)
    F.su(o)
    if soft: F.add(o.a, *soft)
    T[:] = ox; return o.a
def ombra(F, P, k=1.): F.mul(poly(P), '#7a6c9c', k)
MANCA = {}
_VIS = ramp('#1a1630 #2a2342 #3d3355 #54476c #74628a #9a86a4')
def casco(F, cx, cy, r, a='bianco', b='rosso', c='oro', l=0., yaw=-.55, tpl=None, contorno=None):
    """il casco di CUSTOM (modello GLB, foto in tools/art/caschi) riportato nei pixel e nelle scale di toni della gara; r = mezza altezza in pixel"""
    T9 = ('center', 'arrow', 'diag', 'chevron', 'wave', 'cap', 'twin', 'hoops'); tpl = tpl or ('center' if (a, b) == ('bianco', 'rosso') else T9[sum(map(ord, a+b+c)) % 8]); n = f'{a}_{b}_{c}_{tpl}_{int(yaw*100)}'; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'caschi', n+'.png')
    if not os.path.exists(p):
        h = lambda q: '#%02x%02x%02x' % tuple(int(v) for v in R[q][min(len(R[q])-2, 4)]); MANCA[n] = dict(n=n, tpl=tpl, cols=[h(a), h(b), h(c)], yaw=yaw); return np.zeros((H, W), bool)
    im = Image.open(p); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()); k = 2.06*r/im.height; w, h = max(2, round(im.width*k)), max(2, round(im.height*k)); s = np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32); m = s[..., 3] > 128
    lum = s[..., :3]*(1+l*1.4); P = np.vstack([R[a], R[b], R[c], R['nero'][:4], _VIS, R['argento'][2:5]]); q = P[np.argmin(((lum[:, :, None]-P[None, None])**2*[.9, 1.2, .8]).sum(-1), -1)]
    # riflesso del sole sulla visiera
    v = (s[..., 2] > s[..., 1]*1.12) & (s[..., 2] > s[..., 0]*1.02) & m
    if 'blu' in (a, b, c) or 'navy' in (a, b, c): yy0 = np.arange(h)/h; v &= ((yy0 > .30) & (yy0 < .62))[:, None]
    if v.sum() > 12:
        ys, xs = np.nonzero(v); x0, x1, y0, y1 = np.percentile(xs, 3), np.percentile(xs, 97), np.percentile(ys, 3), np.percentile(ys, 97); yy, xx = np.mgrid[0:h, 0:w]; t = (xx-x0)/(x1-x0+1e-6)+(yy-y0)/(y1-y0+1e-6)*.30
        q[v & (t > .10) & (t < .30)] = hx('#ffe6a8'); q[v & (t >= .30) & (t < .37)] = hx('#e9a878'); q[v & (t > .44) & (t < .49)] = hx('#c08a78')
    o = Foglio(); X, Y = round(cx-w/2), round(cy-h/2); x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X+w), min(H, Y+h)
    if x1 > x0 and y1 > y0: g = m[y0-Y:y1-Y, x0-X:x1-X]; o.a[y0:y1, x0:x1] = g; o.c[y0:y1, x0:x1][g] = q[y0-Y:y1-Y, x0-X:x1-X][g]
    F.su(o, colore=contorno); return o.a
def coppa(F, cx, base, h, l=0., tipo=0, contorno=None):
    """coppa d'argento alta e svasata con anelli d'oro; base = y del piede"""
    ox = list(T); k = h/100.; vista(k, cx, base-h); o = Foglio()
    if tipo == 0:
        m = blob([(-26, 4), (-24, 12), (-19, 30), (-15, 52), (-12, 74), (-11, 82), (11, 82), (12, 74), (15, 52), (19, 30), (24, 12), (26, 4)]); L = np.interp(XX, [cx-26*k, cx-17*k, cx-11*k, cx-3*k, cx+6*k, cx+14*k, cx+20*k, cx+26*k], [.42, .72, .99, .70, .34, .16, .30, .46])
        o.f(m, 'argento', L+l); o.f(ell(0, 5, 27, 5), 'oro', lin(-27, 0, .95, 27, 0, .45)+l); o.f(ell(0, 5, 23.5, 3.4), 'argento', lin(-22, 0, .10, 22, 0, .62))
        for y, w in ((20, 21.6), (30, 19), (40, 17), (50, 15.4), (60, 13.8), (70, 12.6)): o.f(line([(-w, y-1), (-w*.4, y+1.6), (w*.4, y+1.6), (w, y-1)], 2.2, True) & m, 'oro', L*.75+.2+l)
        o.f(ell(-7, 35, 4.4, 4.4), 'rosso', .62+l); o.f(ell(-8, 34, 1.6, 1.6), 'bianco', .97)
        b = blob([(-11, 80), (-10, 86), (-17, 91), (-27, 95), (-26, 100), (0, 102), (26, 100), (27, 95), (17, 91), (10, 86), (11, 80)]); o.f(b, 'argento', lin(-26, 0, .95, 24, 0, .2)+l); o.f(line([(-11, 82), (0, 83.5), (11, 82)], 3, True), 'oro', lin(-11, 0, .92, 11, 0, .4)); o.f(line([(-26, 97), (0, 99.5), (26, 97)], 1.6, True), 'oro', .7)
    else:
        for q in (-1, 1): o.f(line([(q*17, 12), (q*30, 14), (q*30, 32), (q*13, 46)], 4, True), 'oro', (.86 if q < 0 else .45)+l)
        m = blob([(-20, 5), (-20, 22), (-15, 42), (-5, 54), (-4, 72), (4, 72), (5, 54), (15, 42), (20, 22), (20, 5)]); o.f(m, 'oro', np.interp(XX, [cx-20*k, cx-10*k, cx, cx+10*k, cx+20*k], [.55, .97, .74, .40, .22])+l); o.f(ell(0, 5, 20, 4), 'oro', .9+l); o.f(ell(0, 5, 17, 2.6), 'oro', .25)
        o.f(poly([(-14, 72), (14, 72), (17, 86), (-17, 86)]), 'oro', lin(-15, 0, .8, 15, 0, .3)+l); o.f(poly([(-20, 86), (20, 86), (21, 101), (-21, 101)]), 'legno', lin(-20, 0, .6, 20, 0, .2)+l)
    F.su(o, colore=contorno); T[:] = ox; return o.a
def cielo(F, orizz=60, sole=60, rp='#a9a3c4 #c0afc0 #d9bdb8 #efcdac #fbdfac #ffeebb #fff7d6', sd=5):
    F.f(OGNI, ramp(rp), lin(W-20 if sole < W/2 else 20, 0, .06, sole, orizz, .99)+noise(sd, 60, 7)*.07)
def nuvole(F, L, rp='#d9b9b8 #f4cfb0 #ffe8bb #fff8dc'):
    for x, y, q in L:
        m = ell(x, y, q, q*.22) | ell(x-q*.3, y-q*.16, q*.42, q*.24) | ell(x+q*.25, y-q*.22, q*.5, q*.32); m &= YY < y+q*.12; F.f(m, ramp(rp), lin(x+q*.3, y+q*.2, .05, x-q*.4, y-q*.4, .99))
def prato(F, P, a=.84, b=.56, sd=3): F.f(poly(P), 'erba', lin(0, 0, a, W, 0, b)+noise(sd, 22, 5)*.36, .10)
def asfalto(F, P, a=.84, b=.58, sd=2):
    m = poly(P); F.f(m, 'asf', lin(0, 0, a, W, 0, b), .018); g = np.random.default_rng(sd).random((H, W)); F.add((g < .05) & m, '#d9bdb4', .28); F.add((g > .955) & m, '#5f5164', .30); return m
def polvere(F, n=50, sd=4, y1=165):
    r = np.random.default_rng(sd)
    for _ in range(n): x, y = r.integers(0, W), r.integers(8, y1); F.c[y, x] += (np.array([255, 246, 200])-F.c[y, x])*.75
def tribuna(F, x0, y0, x1, y1, h0, h1, file=7, sd=11, bandiere=('rosso', 'oro', 'verde'), s=4.4):
    """tribuna vista di fronte che si allontana: base da (x0,y0) a (x1,y1), altezze h0, h1"""
    r = np.random.default_rng(sd); u = lambda x: (x-x0)/(x1-x0); yb = lambda x: y0+(y1-y0)*u(x); hh = lambda x: h0+(h1-h0)*u(x); a, b = min(x0, x1), max(x0, x1)
    F.f(poly([(x0, y0), (x0, y0-h0), (x1, y1-h1), (x1, y1)]), 'muro', lin(a, 0, .62, b, 0, .42))
    for k in range(file):
        t = .10+k*.80/file; F.f(line([(x0, y0-h0*t+1), (x1, y1-h1*t+1)], 1), 'muro', .74)
        for x in np.arange(a+1+(k % 2)*2, b, s+.3):
            if r.random() < .93: persona(F, x, yb(x)-hh(x)*t-4+(0 if s > 3 else 1), s, r, .74 if r.random() < .8 else .5)
    F.f(poly([(x0-4*np.sign(x1-x0), y0-h0-2), (x1, y1-h1-4), (x1, y1-h1+7), (x0-4*np.sign(x1-x0), y0-h0+4)]), 'bianco', lin(a, 0, .84, b, 0, .55)); F.f(poly([(x0, y0-h0+4), (x1, y1-h1+7), (x1, y1-h1+11), (x0, y0-h0+7)]), 'muro', .06)
    for t in (.08, .45, .82): x = x0+(x1-x0)*t; F.f(line([(x, yb(x)-hh(x)), (x, yb(x))], 2), 'muro', .15); F.f(line([(x-1, yb(x)-hh(x)), (x-1, yb(x))], 1), 'muro', .85)
    for t, c in zip((.2, .5, .8), bandiere): x = x0+(x1-x0)*t; bandiera(F, x, yb(x)-hh(x)-3, 14, c)
    F.f(poly([(x0, y0-5), (x1, y1-6), (x1, y1+2), (x0, y0+2)]), 'bianco', lin(a, 0, .86, b, 0, .58))
def bandiera(F, x, y, h, c):
    F.f(line([(x, y), (x, y-h)], 1), 'bianco', .85); F.f(blob([(x+1, y-h), (x+h*.4, y-h*1.12), (x+h*.8, y-h*.95), (x+h*.8, y-h*.55), (x+h*.4, y-h*.68), (x+1, y-h*.55)]), c, lin(x, 0, .88, x+h*.8, 0, .5))
def cordolo(F, x0, y0, x1, y1, n=22, h=6, c='rosso', a=.74, b=.58):
    for i in range(n):
        p = lambda t: (x0+(x1-x0)*t, y0+(y1-y0)*t); (u0, v0), (u1, v1) = p(i/n), p((i+1)/n); F.f(poly([(u0, v0), (u1, v1), (u1+h*.6, v1+h), (u0+h*.6, v0+h)]), c if i % 2 else 'bianco', lin(0, 0, a, W, 0, b))
def omino(F, x, y, h, tuta='rosso', cap='rosso', pelle=.6, fx=1, posa='su', l=0., capelli=None, cuffie=False, contorno=None):
    """persona intera o busto; y = piedi; h = altezza in pixel; luce da sinistra. posa: su, lavora, alza, braccia"""
    ox = list(T); k = h/100.; vista(k, x, y-h, fx); o = Foglio(); q = l
    g = lambda P, rp, L, m=None: o.f(blob(P) & (OGNI if m is None else m), rp, L+q)
    for s, dx in ((-1, 0), (1, 0)): m = blob([(s*2-1, 52), (s*9, 52), (s*9.5, 75), (s*8.5, 97), (s*3, 97), (s*2, 75)]); o.f(m, tuta, tondo(m, 5)*.7+q-(.12 if s > 0 else 0)); o.f(blob([(s*3-1, 95), (s*10, 95), (s*11+3, 100), (s*3-2, 100)]), 'nero', .4+q)
    m = blob([(-12, 22), (-5, 18.5), (5, 18.5), (12, 22), (11.5, 40), (10, 56), (-10, 56), (-11.5, 40)]); o.f(m, tuta, tondo(m, 9)*.95+q); o.f(line([(-10, 51), (10, 51)], 2.4) & m, 'nero', .3+q); o.f(poly([(-12, 30), (12, 30), (12, 33.5), (-12, 33.5)]) & m, 'bianco', lin(-12, 0, .88, 12, 0, .5)+q)
    B = dict(su=([(-11, 24), (-14.5, 38), (-13, 52)], [(11, 24), (14.5, 38), (13, 52)]), lavora=([(-10, 24), (-6, 38), (8, 42)], [(11, 24), (15, 36), (20, 42)]), alza=([(-11, 24), (-18, 12), (-15, -4)], [(11, 24), (15, 38), (13, 52)]), braccia=([(-11, 24), (-19, 12), (-17, -4)], [(11, 24), (19, 12), (17, -4)]), radio=([(-11, 24), (-14.5, 38), (-13, 52)], [(11, 24), (17, 30), (9, 14)]))[posa]
    for s, P in zip((0, 1), B): m = line(P, 6.4, True); o.f(m, tuta, tondo(m, 3.4)*.9+.02+q-(.10 if s else 0)); o.f(ell(P[-1][0], P[-1][1], 3.3, 3.3), 'pelle', pelle+q+.05)
    g([(-4, 14), (4, 14), (5, 21), (-5, 21)], 'pelle', pelle-.22); t = ell(0, 9, 6.6, 8.2); o.f(t, 'pelle', tondo(t, 7)*.5+pelle*.55+q)
    if k > .42:
        for s in (-1.2, 4.0): o.f(line([(s-1, 8.4), (s+1, 8.4)], 1.6), 'cap', .05)
        o.f(line([(0, 13.2), (3.6, 13)], 1), 'pelle', .2)
    if cap: g([(-7.4, 7), (-7, 1.5), (0, -1.6), (7, 1.5), (7.6, 5.4), (12, 6.6), (7, 7.2)], cap, lin(-7, 0, .85, 8, 6, .42))
    else: g([(-7.4, 9), (-7.4, 2), (-1, -2), (6, 0), (7.4, 6), (2, 3.6), (-4, 5), (-5.6, 10)], 'cap', capelli or .4)
    if cuffie: o.f(line([(-3, 8), (-3, -1), (2, -2.4)], 2, True), 'nero', .3); o.f(ell(-3.4, 9.4, 3, 4), 'nero', .5+q)
    F.su(o, colore=contorno); T[:] = ox; return o.a
def box(F, porta=(0, 96), pav=128, sd=2, fuori=True, muri='muro', tetto=True):
    """garage: portone aperto da porta[0] a porta[1] sulla pista al sole, fasci di luce e ombre lunghe sul pavimento"""
    a, b = porta; F.f(OGNI, muri, lin(a, 20, .40, W if a < W/2 else 0, 60, .14)+noise(sd, 30, 30)*.05)
    if fuori:
        d = poly([(a, 14), (b, 20), (b, pav-6), (a, pav+4)]); G = Foglio(); cielo(G, 70, (a+b)/2); 
        for sp, i, x, l in (('carpino', 0, a+14, .1), ('robinia', 2, a+46, .1), ('carpino', 2, b-6, .05)): albero(G, sp, i, x, 84, l, vela='#f9dca4', vk=.40)
        prato(G, [(0, 84), (W, 84), (W, H), (0, H)]); G.f(poly([(0, 94), (W, 92), (W, H), (0, H)]), 'fuga', .86); asfalto(G, [(0, 101), (W, 98), (W, H), (0, H)], .92, .8); cordolo(G, -6, 98, W, 95, 30, 4); F.c[d] = G.c[d]
        F.f(poly([(b-1, 18), (b+5, 18), (b+5, pav-5), (b-1, pav-6)]), 'muro', lin(b, 0, .95, b+5, 0, .4)); F.f(poly([(a, 9), (b+5, 15), (b+5, 21), (a, 15)]), 'rosso', lin(a, 0, .7, b, 0, .5))
    if tetto:
        for x in (120, 176, 236): F.f(poly([(x, 0), (x+34, 0), (x+24, 5), (x-6, 5)]), 'bianco', .62)
    F.f(YY > pav, 'fuga', lin(0, pav, .46, W, H, .28)+noise(sd+3, 40, 4)*.05)
    for x in range(-200, 500, 44): F.mul(line([(144+(x-144)*.42, pav), (x, H)], 1) & (YY > pav), '#b7a9c4')
    for y in (pav+9, pav+24, pav+50): F.mul(line([(0, y), (W, y)], 1), '#b7a9c4')
    if fuori:
        s = 1 if a < W/2 else -1; m = poly([(a, pav+2), (b, pav-5), (b+s*70, H), (a-s*10 if s < 0 else a, H)]) & (YY > pav-5); F.f(m, 'fuga', lin(a, 0, .97, b+s*60, H, .74))
        c = cv2.GaussianBlur(poly([(b-4, 20), (b, pav), (b+s*120, H), (b+s*190, H), (b+s*30, 20)]).astype(np.float32), (0, 0), 5); F._fascio = c
def fascio(F, k=.16):
    if hasattr(F, '_fascio'): m = np.floor(F._fascio*4)/4*k; F.c += (np.array([255, 226, 160])-F.c)*m[..., None]
def scaffale(F, x, y, w, h, c='nero', cass=4, l=.45):
    F.f(poly([(x, y), (x+w, y), (x+w, y+h), (x, y+h)]), c, lin(x, 0, l+.2, x+w, 0, l-.12)); F.f(line([(x, y), (x+w, y)], 2), 'bianco', .7)
    for i in range(1, cass): yy = y+h*i/cass; F.f(line([(x+1, yy), (x+w-1, yy)], 1), c, l-.32); 
    for i in range(cass): F.f(line([(x+w*.35, y+h*(i+.4)/cass), (x+w*.65, y+h*(i+.4)/cass)], 1), 'bianco', .66)

class Strada:
    """pista che si allontana e curva: lat = -1..1 da un bordo all'altro, s = 0 (orizzonte) .. 1 (vicino)"""
    def __init__(o, hy, vx, nx, nw, c=0., p=2.2): o.hy, o.vx, o.nx, o.nw, o.c, o.p = hy, vx, nx, nw, c, p
    def __call__(o, lat, s): return (o.vx+(o.nx-o.vx)*s+o.c*max(0., 1-s)**o.p*s*4+lat*o.nw*s, o.hy+(H-o.hy)*s)
    def striscia(o, a, b, s0=.004, s1=1.15):
        S = np.concatenate([np.geomspace(s0, .2, 14), np.linspace(.22, s1, 22)]); return poly([o(a, s) for s in S]+[o(b, s) for s in S[::-1]])
    def disegna(o, F, a=.84, b=.60, terra='erba', cord='rosso', cordb='bianco', fuga=.28, lati=(1, 1), linea=True, sd=3, scuro=0.):
        if terra: F.f(YY > o.hy, terra, lin(0, 0, .86-scuro, W, 0, .58-scuro)+noise(sd, 20, 4)*.34, .10)
        F.f(o.striscia(-1-fuga, 1+fuga), 'fuga', lin(0, 0, .90-scuro, W, 0, .64-scuro), .04); m = o.striscia(-1, 1); F.f(m, 'asf', lin(0, 0, a-scuro, W, 0, b-scuro), .018)
        g = np.random.default_rng(sd).random((H, W)); F.add((g < .05) & m, '#d9bdb4', .28); F.add((g > .955) & m, '#5f5164', .30)
        for t in (-.42, .30): F.mul(o.striscia(t-.10, t+.10) & (noise(sd+9, 3, 14) > -.2), '#e0d3dc')
        z = 1.; n = 0
        while z < 60:
            s1, s0 = 1.12/z, 1.12/(z+.22+z*.05)
            for q, on in zip((-1, 1), lati):
                if on: F.f(poly([o(q*1.0, s0), o(q*1.0, s1), o(q*1.075, s1), o(q*1.075, s0)]), cord if n % 2 else cordb, (.74 if q < 0 else .62)-scuro)
            z += .22+z*.05; n += 1
        if linea:
            for q in (-1, 1): F.f(o.striscia(q*.985-.012, q*.985+.012), 'bianco', .8-scuro)
        return o
    f = 1.
    def muro(o, F, lat, h, c='bianco', a=.9, b=.6, s0=.01, s1=1.1, scritte=None, z0=1.):
        lat = np.sign(lat)*(1+(abs(lat)-1)*o.f); S = np.geomspace(s0, s1, 40); P = [o(lat, s) for s in S]; F.f(poly(P+[(x, y-h*s) for (x, y), s in list(zip(P, S))[::-1]]), c, lin(0, 0, a, W, 0, b)); F.f(line([(x, y-h*s) for (x, y), s in zip(P, S)], 1), 'bianco', .97)
        if scritte:
            for i, cc in enumerate(scritte):
                q0, q1 = .9*.72**i, .9*.72**i*.84; F.f(poly([(o(lat, q0)[0], o(lat, q0)[1]-h*q0*.2), (o(lat, q1)[0], o(lat, q1)[1]-h*q1*.2), (o(lat, q1)[0], o(lat, q1)[1]-h*q1*.78), (o(lat, q0)[0], o(lat, q0)[1]-h*q0*.78)]), cc, .64)
def abeti(F, L):
    """abeti a punta: (x, y del piede, altezza, luce, foschia)"""
    for x, y, h, l, v in L:
        o = Foglio(); w = h*.24; r = np.random.default_rng(int(x*7+h)); o.f(line([(x, y), (x, y-h*.2)], max(1, h*.05)), 'legno', .3+l); n = max(4, int(h/9))
        for i in range(n):
            t = i/n; y0 = y-h*(.10+t*.80); ww = w*(1-t)**.9+1; dy = h*(.30-.10*t); P = [(x-ww, y0+r.uniform(-1, 1))]+[(x-ww+2*ww*j/6, y0+(1.6 if j % 2 else -.6)*max(1, h*.02)) for j in range(1, 6)]+[(x+ww, y0+r.uniform(-1, 1)), (x+ww*.12, y0-dy), (x-ww*.12, y0-dy)]
            m = poly(P); o.f(m, 'fogv', lin(x-ww, y0-dy*.6, .80, x+ww*.8, y0, .10)+noise(int(x), 3)*.16+l)
        F.su(o, colore='#1d2a34' if v < .3 else '#6f7a78')
        if v: F.add(o.a, '#f3dcae', v)
def macchie(F, m, n=40, sd=1, c='#8878a8', y0=60):
    r = np.random.default_rng(sd); om = np.zeros((H, W), bool)
    for _ in range(n):
        y = r.uniform(y0, H); k = (y-y0+12)/(H-y0); om |= ell(r.uniform(-10, W*.62), y, r.uniform(8, 34)*k, r.uniform(1.4, 5)*k)
    F.mul(om & m, c)
def alberi(F, L, vela='#f7d9a2', rp=None):
    for sp, i, x, y, l, v in L: albero(F, sp, i, x, y, l, vela=vela, vk=v, rp=rp)
