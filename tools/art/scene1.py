from kit import *
from volto import volto
def prato_pista(F, y0, y1, y2, sd=3):
    prato(F, [(0, y0), (W, y0-1), (W, H), (0, H)], sd=sd); F.f(poly([(0, y1), (W, y1-6), (W, H), (0, H)]), 'fuga', lin(0, 0, .88, W, 0, .62), .05); asfalto(F, [(0, y2), (W, y2-9), (W, H), (0, H)])
def coriandoli(F, n=90, sd=2, y1=150):
    r = np.random.default_rng(sd)
    for _ in range(n):
        x, y = r.integers(2, W-3), r.integers(2, y1); c = R[r.choice(['rosso', 'oro', 'bianco', 'ciano', 'verde', 'rosa'])][-int(r.integers(2, 4))]; F.c[y:y+int(r.integers(1, 3)), x:x+int(r.integers(1, 4))] = c
def driver():
    """il pilota della foto, col pugno alzato, in pista al tramonto"""
    from foto import driver_foto
    F = Foglio(); cielo(F, 100, 50)
    for sp, i, x, y, l, v in [('carpino', 0, 8, 100, .14, .30), ('robinia', 2, 78, 106, .06, .42), ('eucalipto', 1, 40, 106, .12, .26)]: albero(F, sp, i, x, y, l, vela='#f7d9a2', vk=v)
    tribuna(F, 196, 104, W+2, 108, 46, 74, 7); prato_pista(F, 103, 122, 137); cordolo(F, -6, 133, W, 122, 24, 7)
    for x in (4, 46): ombra(F, [(x, 106), (x+9, 106), (x+88, 137), (x+58, 140)])
    ombra(F, [(190, 168), (W, 148), (W, 188), (226, 214), (190, 214)], .7); coriandoli(F, 60, 3, 140); a = driver_foto(F)
    # aria dorata: raggi larghi dal sole, solo un velo
    for P in ([(0, 0), (40, 0), (210, H), (110, H)], [(70, 0), (92, 0), (288, 190), (288, 216), (250, H)]): F.add(poly(P), '#ffdf98', .11)
    polvere(F, 70); return F
def load():
    """la coppa della foto, da sola su una mensola di legno, luce dalla finestra"""
    from foto import coppa_foto
    F = Foglio(); F.f(OGNI, 'legno', lin(40, 30, .62, W, 120, .20)+noise(4, 40, 40)*.06)
    for y in range(0, H, 18): F.f(line([(0, y), (W, y)], 1), 'legno', lin(0, 0, .42, W, 0, .08)); [F.f(line([(x, y), (x, y+18)], 1), 'legno', lin(0, 0, .42, W, 0, .08)) for x in range((y*7) % 60, W, 74)]
    G = Foglio(); cielo(G, 60, 40); [albero(G, sp, i, x, 96, .1, vela='#f9dca4', vk=.35) for sp, i, x in (('carpino', 0, 18), ('robinia', 2, 62))]; prato(G, [(0, 92), (W, 92), (W, H), (0, H)])
    w = poly([(8, 8), (76, 8), (76, 108), (8, 108)]); F.c[w] = G.c[w]
    for P in ([(8, 8), (76, 8), (76, 108), (8, 108), (8, 8)], [(42, 8), (42, 108)], [(8, 54), (76, 54)]): F.f(line(P, 4), 'bianco', .74); F.f(line([(x+1.6, y+1.6) for x, y in P], 1), 'muro', .3)
    # riquadri di sole sul muro
    for q in ((104, 20), (104, 66), (146, 26), (146, 72)): m = poly([(q[0], q[1]), (q[0]+34, q[1]+6), (q[0]+34, q[1]+46), (q[0], q[1]+40)]); F.add(m, '#ffe09a', .42)
    # mensola: la coppa da sola
    F.f(poly([(0, 142), (W, 142), (W, 151), (0, 151)]), 'legno', lin(0, 0, .97, W, 0, .60)); F.f(poly([(0, 151), (W, 151), (W, 166), (0, 166)]), 'legno', lin(0, 0, .62, W, 0, .30)); F.f(poly([(0, 166), (W, 166), (W, 178), (0, 172)]), 'legno', .06)
    ombra(F, [(118, 147), (174, 145), (236, 148), (222, 150), (136, 151)]); coppa_foto(F, 145, 150, 138); polvere(F, 70); return F
def new():
    F = Foglio(); box(F, (0, 100), 100); F.f(line([(105, 40), (W, 40)], 3), 'rosso', lin(105, 0, .7, W, 0, .35)); F.f(line([(105, 43), (W, 43)], 1), 'bianco', .5)
    for x in (128, 176, 224):
        F.f(poly([(x, 50), (x+38, 50), (x+38, 76), (x, 76)]), 'nero', .10); r = np.random.default_rng(x); F.f(line([(x+4+i*5, 62+r.integers(-7, 8)) for i in range(7)], 1), ['ciano', 'oro', 'rosso'][x//48 % 3], .72); F.f(line([(x, 50), (x+38, 50)], 1), 'muro', .8)
    scaffale(F, 244, 74, 44, 34); ombra(F, [(70, 140), (120, 152), (250, 158), (286, 146), (250, 120), (150, 112)])
    omino(F, 236, 132, 84, 'rosso', 'rosso', posa='lavora', fx=-1, l=-.06); omino(F, 112, 120, 74, 'rosso', None, .45, posa='su')
    tre(F, 60, 72, .92, 'mistral', pilota=False); omino(F, 42, 178, 112, 'rosso', 'bianco', .7, posa='lavora')
    gomma(F, 262, 176, 12, 21, 15, -1); gomma(F, 250, 196, 13, 23, 16, -1, 'rosso'); fascio(F); polvere(F); return F
def _voltante(F, mani):
    o = Foglio(); f = lambda P, rp, L, s=True, m=None: o.f((blob(P) if s else poly(P)) & (OGNI if m is None else m), rp, L)
    # impugnature
    for q in (-1, 1):
        X = lambda x: 144+q*x; m = blob([(X(60), 34), (X(74), 28), (X(92), 36), (X(100), 60), (X(101), 92), (X(94), 122), (X(80), 146), (X(62), 152), (X(54), 140), (X(66), 124), (X(74), 100), (X(74), 72), (X(66), 52)])
        o.f(m, 'nero', tondo(m, 12)*.86+(.06 if q < 0 else -.08)); o.f(line([(X(99), 56), (X(101), 92), (X(93), 124), (X(78), 147), (X(62), 153)], 1.4, True) & m, 'rosso', .72 if q < 0 else .5)
        o.f(line([(X(66), 60), (X(74), 78), (X(74), 100), (X(66), 124)], 1.4, True), 'rosso', .6); f([(X(84), 34), (X(98), 24), (X(108), 32), (X(100), 46), (X(90), 46)], 'nero', lin(X(84), 24, .8, X(106), 46, .2))
    b = blob([(76, 34), (92, 25), (144, 21), (196, 25), (212, 34), (214, 58), (206, 78), (208, 104), (220, 132), (206, 150), (170, 146), (144, 152), (118, 146), (82, 150), (68, 132), (80, 104), (82, 78), (74, 58)])
    o.f(b, 'nero', lin(74, 24, .66, 214, 150, .14)); tr = (((XX//3).astype(int)+(YY//3).astype(int)) % 2 == 0) & b; o.add(tr, '#6b5a68', .22)
    o.f(line([(78, 33), (92, 26), (144, 22), (194, 26)], 1.4, True), 'nero', .97); o.f(line([(76, 148), (118, 145), (144, 151), (170, 145), (210, 149)], 1.6, True), 'rosso', .66)
    # luci di cambiata e schermo
    f([(104, 28), (184, 28), (184, 37), (104, 37)], 'nero', .06, False)
    for i in range(13): o.f(ell(109+i*5.9, 32.5, 2, 2), ['verde']*5 and ('verde' if i < 5 else 'rosso' if i < 10 else 'blu'), .78)
    f([(103, 40), (185, 40), (182, 84), (106, 84)], 'nero', .05, False); s = poly([(107, 43), (181, 43), (178.5, 80), (109.5, 80)]); o.f(s, ramp('#101a2c #16283c #1f3b50 #32586a'), lin(180, 80, 0, 107, 43, .99))
    for P in ([(139, 50), (150, 50)], [(139, 61), (150, 61)], [(139, 72), (150, 72)], [(139, 50), (139, 72)], [(150, 50), (150, 72)]): o.f(line(P, 2.6), 'oro', .86)
    for x, y, w, c in ((113, 50, 16, 'oro'), (113, 57, 11, 'ciano'), (113, 64, 18, 'bianco'), (160, 50, 14, 'verde'), (160, 57, 10, 'rosso'), (160, 64, 13, 'bianco')): o.f(line([(x, y), (x+w, y)], 1.8), c, .74)
    o.f(line([(113, 75), (134, 75)], 2), 'verde', .7); o.f(line([(156, 75), (174, 75)], 2), 'nero', .5); o.add(poly([(107, 43), (134, 43), (118, 80), (109.5, 80)]) & s, '#ffe6b0', .22)
    # pulsanti
    for x, y, c in ((86, 40, 'oro'), (202, 40, 'rosso'), (92, 56, 'blu'), (196, 56, 'aranc'), (95, 71, 'bianco'), (193, 71, 'bianco'), (93, 90, 'aranc'), (195, 90, 'verde'), (134, 140, 'rosso'), (156, 140, 'nero')):
        o.f(ell(x+1, y+1.4, 6.2, 6.2), 'nero', .02); o.f(ell(x, y, 5.6, 5.6), 'nero', .45); m = ell(x, y, 4, 4); o.f(m, c, tondo(m, 4)*.8+.22)
    f([(126, 86), (162, 86), (164, 95), (144, 98), (124, 95)], 'argento', lin(126, 86, .8, 162, 97, .3))
    for x, y, r, c, a in ((114, 107, 11, 'rosso', -.6), (174, 107, 11, 'oro', .8), (144, 118, 13, None, -.3), (104, 131, 9.5, 'nero', -.7), (184, 131, 9.5, 'verde', -.4)):
        o.f(ell(x+1.4, y+2, r+1.4, r+1.4), 'nero', .02); m = ell(x, y, r, r); an = np.arctan2(YY-y, XX-x)
        if c: o.f(m, c, lin(x-r, y-r, .9, x+r, y+r, .42))
        else:
            for k, cc in enumerate(('verde', 'oro', 'rosso', 'bianco', 'oro', 'blu')): o.f(m & (((an+np.pi)/(2*np.pi)*6).astype(int) == k), cc, .74)
        o.f(ell(x, y, r*.62, r*.62), 'nero', lin(x-r, y-r, .6, x+r, y+r, .05)); o.f(line([(x-np.sin(a)*r*.2, y+np.cos(a)*r*.2), (x+np.sin(a)*r*.86, y-np.cos(a)*r*.86)], 3), 'nero', .3); o.f(line([(x, y), (x+np.sin(a)*r*.78, y-np.cos(a)*r*.78)], 1.6), 'bianco', .92)
    F.su(o)
    if mani:
        for q in (-1, 1):
            X = lambda x: 144+q*x; l = .04 if q < 0 else -.10; g = Foglio()
            m = blob([(X(92), 122), (X(104), 116), (X(128), 140), (X(152), 178), (X(150), 225), (X(112), 225), (X(100), 176), (X(88), 144)]); g.f(m, 'bianco', tondo(m, 16)*.95+l)
            for d in (0, 7): g.f(line([(X(106+d), 122+d), (X(124+d), 158), (X(130+d), 220)], 2.6, True) & m, 'rosso', tondo(m, 16)*.7+.14+l)
            g.f(poly([(X(88), 128), (X(106), 114), (X(114), 124), (X(94), 142)]) & m, 'rosso', .62+l); F.su(g); g = Foglio()
            m = blob([(X(70), 62), (X(84), 54), (X(100), 58), (X(110), 74), (X(112), 98), (X(108), 120), (X(94), 132), (X(82), 124), (X(74), 110), (X(68), 92), (X(66), 74)]); g.f(m, 'nero', tondo(m, 14)*.95+l)
            for y in (74, 87, 100): g.f(line([(X(68), y), (X(82), y-2), (X(98), y+2)], 1.2, True) & m, 'nero', .05)
            g.f(blob([(X(76), 56), (X(66), 50), (X(58), 52), (X(60), 60), (X(72), 68), (X(84), 68)]), 'nero', lin(X(58), 50, .8, X(84), 68, .4)); g.f(line([(X(84), 118), (X(104), 112)], 3), 'rosso', .7+l); F.su(g)
def _sotto_volante(cruscotto):
    F = Foglio(); cielo(F, 60, 40)
    for sp, i, x, y, l in (('carpino', 0, 24, 82, .1), ('robinia', 2, 74, 78, .08), ('carpino', 2, 232, 78, .02), ('eucalipto', 1, 272, 84, .0)): albero(F, sp, i, x, y, l, vela='#f7d9a2', vk=.32)
    prato(F, [(0, 76), (W, 76), (W, H), (0, H)]); asfalto(F, [(100, 76), (170, 76), (W+90, H), (-110, H)]); return F
def settings():
    F = _sotto_volante(1); m = blob([(-20, 226), (10, 170), (70, 146), (144, 140), (218, 146), (280, 170), (310, 226)]); F.f(m, 'rosso', lin(20, 150, .86, 270, 200, .24)); F.f(line([(6, 176), (70, 149), (144, 143), (200, 146)], 2, True) & m, 'rosso', .97); F.f(blob([(60, 226), (90, 176), (144, 168), (198, 176), (228, 226)]), 'nero', .10)
    ombra(F, [(90, 160), (230, 150), (276, 226), (120, 226)], .8); _voltante(F, False); F.add(ell(84, 32, 1.4, 5) | ell(84, 32, 5, 1.4), '#fffbe2', .95); polvere(F); return F
def wheel():
    F = _sotto_volante(1); cordolo(F, 100, 78, -90, 200, 16, 5); F.f(blob([(40, 226), (70, 168), (144, 158), (218, 168), (248, 226)]), 'nero', .12); _voltante(F, True); polvere(F); return F
def tyres():
    """fila di gomme al sole sul lastricato, come nella foto (senza marchi)"""
    F = Foglio(); F.f(OGNI, 'fuga', lin(0, 0, .97, W, 150, .70)); 
    for y in range(-60, 230, 9):
        for i, x in enumerate(range(-120, 400, 22)): xo = x+(11 if (y//9) % 2 else 0); F.mul(line([(xo+y*.5, y), (xo+y*.5+22, y-3.4)], 1), '#e9d2c6'); F.mul(line([(xo+y*.5, y), (xo+y*.5+4, y+9)], 1), '#e9d2c6')
    G = [(252, 20, .62, 'blu', True), (208, 30, .74, 'verde', True), (154, 46, .92, 'rosso', False), (86, 68, 1.12, 'oro', False), (10, 98, 1.34, 'bianco', False)]
    for x, y, k, c, i in G: ombra(F, [(x-34*k, y+26*k), (x-8*k, y+40*k), (x+92*k, y+52*k), (x+70*k, y+26*k), (x+12*k, y+4*k)])
    for x, y, k, c, i in G:
        o = Foglio(); gomma(o, x, y, 22*k, 34*k, -30*k, -8*k, c, inciso=False); 
        o.f(blob([(x-22*k, y+32*k), (x-10*k, y+25*k), (x+12*k, y+27*k), (x+22*k, y+38*k), (x+4*k, y+41*k)]), 'argento', lin(x-20*k, 0, .9, x+20*k, 0, .5)); o.f(poly([(x-4*k, y+31*k), (x+8*k, y+32*k), (x+8*k, y+37*k), (x-4*k, y+36*k)]), c, .72)
        if i:
            h = hull(ell(x, y, 22*k, 34*k), ell(x-30*k, y-8*k, 22*k, 34*k)) & ~ell(x, y, 22*k, 34*k)
            for q in np.linspace(-24, 22, 6): o.f(line([(x-34*k, y+q*k-16*k), (x-22*k, y+q*k-11*k), (x-18*k, y+q*k)], 1.3, True) & h, 'nero', .10)
        F.su(o)
    for x, y in ((180, 128), (238, 106), (260, 118)): 
        for a in range(6): F.add(ell(x+np.cos(a)*9, y+np.sin(a)*4, 3, 1.4, a), '#fff3cf', .7)
    polvere(F, 40); return F
def fuel():
    """fusto di carburante in primo piano, auto nel box dietro"""
    F = Foglio(); box(F, (0, 60), 74); F.f(line([(64, 34), (W, 34)], 3), 'rosso', lin(65, 0, .7, W, 0, .35)); scaffale(F, 70, 46, 46, 34); scaffale(F, 246, 44, 42, 36, l=.35)
    F.f(poly([(0, 176), (W, 128), (W, 140), (0, 190)]), 'rosso', lin(0, 0, .74, W, 0, .5)); ombra(F, [(120, 92), (150, 112), (286, 124), (W, 100), (240, 80)])
    tre(F, 112, 36, .84, 'falcon', pilota=False)
    ombra(F, [(86, 136), (150, 134), (230, 150), (200, 164), (120, 156)]); o = Foglio(); m = blob([(84, 36), (83, 80), (84, 134), (100, 144), (118, 146), (136, 144), (152, 134), (153, 80), (152, 36), (118, 30)]); m |= poly([(84, 38), (152, 38), (152, 134), (84, 134)])
    L = np.interp(XX, [84, 92, 102, 118, 136, 152], [.55, .80, .97, .60, .34, .16]); o.f(m, 'blu', L)
    for y in (66, 98, 124): o.f(line([(84, y), (100, y+7), (118, y+9), (136, y+7), (152, y)], 2.6, True) & m, 'blu', L+.16); o.f(line([(84, y+3), (100, y+10), (118, y+12), (136, y+10), (152, y+3)], 1, True) & m, 'blu', L-.28)
    o.f(ell(118, 37, 35, 9.6), 'rosso', lin(84, 36, .92, 152, 40, .5)); o.f(ell(118, 36.4, 29, 7), 'rosso', lin(90, 40, .38, 146, 34, .74)); o.f(ell(106, 38, 5, 1.8), 'argento', .85); o.f(ell(131, 34.6, 4, 1.5), 'argento', .7)
    o.f(ell(118, 92, 20, 15), 'bianco', lin(98, 80, .97, 138, 104, .5)); o.f(blob([(117, 78), (109, 90), (108, 98), (117, 104), (126, 98), (126, 90)]), 'rosso', lin(108, 80, .84, 127, 104, .4)); o.f(blob([(117, 90), (113, 97), (117, 102), (121, 97)]), 'oro', .85)
    o.f(line([(102, 56), (107, 48), (125, 49), (130, 57), (102, 56)], 1.6), 'argento', .8); F.su(o); fascio(F); polvere(F); return F
