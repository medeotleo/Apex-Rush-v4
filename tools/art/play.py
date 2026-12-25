from paint import *
VX, VY = 130, 45            # punto di fuga
HC = 2.05                   # altezza dell'occhio (m)
def auto(F, X, s0, body, acc, wing, helm, ombra=0., soft=None):
    """monoposto vista di fronte, disegnata a mano: X = posizione (m), s0 = pixel per metro all'altezza dell'ala anteriore"""
    f = 567.; z0 = f/s0; o = Foglio(); S = lambda z: f/(z0+z)
    P = lambda x, y, z=0: (VX+(X+x)*S(z), VY+(HC-y)*S(z))
    Q = lambda L, z=None: [P(*p) if len(p) == 3 else P(*p, z) for p in L]
    big = s0 > 26; k = -ombra
    def ruota(x0, x1, z, h=.72):
        a, b = P(x0, h, z), P(x1, 0, z); w = b[0]-a[0]; t = (b[1]-a[1])
        # fianco esterno/interno che si vede perche' l'auto non e' al centro
        m = blob([(a[0]+w*.06, a[1]+t*.06), (a[0]+w*.3, a[1]), (a[0]+w*.7, a[1]), (b[0]-w*.06, a[1]+t*.06), (b[0], a[1]+t*.3), (b[0], a[1]+t*.75), (b[0]-w*.08, b[1]-t*.02), (a[0]+w*.08, b[1]-t*.02), (a[0], a[1]+t*.75), (a[0], a[1]+t*.3)])
        L = np.interp(YY, [a[1], a[1]+t*.2, a[1]+t*.5, b[1]], [.74, .50, .30, .12])+lin(a[0], 0, .10, b[0], 0, -.12)+k
        o.f(m, 'nero', L)
        if big:
            o.f(line([(a[0]+w*.16, a[1]+t*.1), (a[0]+w*.12, a[1]+t*.8)], 1) & m, 'nero', L+.22)
            for q in (.40, .62): o.f(line([(a[0]+w*q, a[1]+t*.16), (a[0]+w*q, a[1]+t*.86)], 1) & m, 'nero', L-.13)
        else: o.f(line([(a[0]+1, a[1]+t*.2), (a[0]+1, a[1]+t*.6)], 1) & m, 'nero', .8+k)
        yf = line([(a[0]+w*.04, a[1]+t*.2), (a[0]+w*.04, a[1]+t*.78)], 1.2 if big else 1) & m
        if big: o.f(yf, 'oro', .72+k)
        return m
    # ala posteriore
    o.f(poly(Q([(-.52, .38), (-.52, .93), (.52, .93), (.52, .38), (.46, .38), (.46, .70), (-.46, .70), (-.46, .38)], 4.6)), 'nero', .35+k)
    o.f(poly(Q([(-.50, .74), (-.50, .92), (.50, .92), (.50, .74)], 4.6)), wing, lin(*P(-.5, .92, 4.6), .86, *P(.5, .74, 4.6), .5)+k)
    o.f(line([P(-.5, .92, 4.6), P(.5, .92, 4.6)], 1), wing, .97+k)
    for x in (-.52, .48): o.f(poly(Q([(x, .4), (x, .96), (x+.05, .96), (x+.05, .4)], 4.6)), 'bianco' if x < 0 else 'nero', .78 if x < 0 else .4)
    ruota(-.96, -.56, 3.9); ruota(.56, .96, 3.9)
    # fondo piatto
    o.f(poly(Q([(-.78, .05, 1.5), (-.74, .13, 3.2), (.74, .13, 3.2), (.78, .05, 1.5)])), 'nero', .28+k)
    # pance
    for q in (-1, 1):
        m = blob(Q([(q*.16, .16, 1.9), (q*.16, .62, 2.1), (q*.40, .66, 2.3), (q*.64, .60, 2.2), (q*.73, .44, 2.0), (q*.70, .22, 1.9), (q*.50, .12, 1.8)])); L = lin(*P(-.75, .7, 2), .92, *P(.75, .1, 1.9), .20)+k
        o.f(m, body, L)
        o.f(blob(Q([(q*.22, .60, 2.1), (q*.42, .645, 2.3), (q*.62, .585, 2.2), (q*.55, .53, 2.1), (q*.30, .53, 2.0)])) & m, body, (.97 if q < 0 else .74)+k)
        o.f(blob(Q([(q*.30, .50), (q*.56, .50), (q*.64, .42), (q*.52, .37), (q*.30, .39)], 1.9)) & m, 'nero', lin(*P(-.6, .5, 2), .05, *P(.6, .4, 2), .2))
        if big: o.f(line(Q([(q*.30, .34), (q*.52, .33), (q*.66, .37)], 1.9), 1) & m, acc, (.85 if q < 0 else .5)+k)
    # presa d'aria e roll bar
    m = blob(Q([(-.17, .55), (-.15, .84), (-.09, .97), (.09, .97), (.15, .84), (.17, .55)], 2.8)); o.f(m, body, lin(*P(-.17, .9, 2.8), .95, *P(.17, .7, 2.8), .3)+k)
    o.f(blob(Q([(-.085, .80), (-.075, .915), (.075, .915), (.085, .80), (0, .77)], 2.75)), 'nero', .08)
    if big: o.f(poly(Q([(-.03, .97), (-.03, 1.03), (.03, 1.03), (.03, .97)], 2.8)), 'oro', .75+k)
    # abitacolo, casco, halo
    o.f(blob(Q([(-.29, .40), (-.27, .60), (-.18, .66), (.18, .66), (.27, .60), (.29, .40)], 1.9)), body, lin(*P(-.3, .6, 1.9), .84, *P(.3, .5, 1.9), .3)+k)
    o.f(blob(Q([(-.20, .52), (-.17, .64), (.17, .64), (.20, .52), (0, .48)], 1.85)), 'nero', .1)
    cx, cy = P(0, .705, 2.0); rr = .15*S(2.0); m = ell(cx, cy, rr, rr*1.1); o.f(m, helm, tondo(m, max(2, rr))*1.05+k); 
    if big: v = blob([(cx-rr*.85, cy-rr*.1), (cx, cy-rr*.35), (cx+rr*.85, cy-rr*.1), (cx+rr*.7, cy+rr*.45), (cx-rr*.7, cy+rr*.45)]); o.f(v, 'nero', lin(cx-rr, cy, .62, cx+rr*.3, cy, .12)); o.f(ell(cx-rr*.42, cy-rr*.02, 1.6, 1), 'oro', .97)
    else: o.f(line([(cx-rr*.7, cy), (cx+rr*.7, cy)], max(1, rr*.5)) & m, 'nero', .2)
    w = max(1., .045*S(1.8)); hp = Q([(-.27, .58, 2.4), (-.25, .76, 2.1), (-.14, .83, 1.75), (0, .845, 1.6), (.14, .83, 1.75), (.25, .76, 2.1), (.27, .58, 2.4)])
    o.f(line(hp, w, True), 'nero', lin(*hp[1], .78, *hp[5], .3)+k); o.f(line([P(0, .84, 1.6), P(0, .60, 1.35)], w), 'nero', .30+k)
    if big: o.f(line([(x, y-w*.45) for x, y in hp[1:4]], 1, True), 'nero', .97)
    # muso
    n0, n1 = 1.6, .02
    m = blob(Q([(-.23, .60, n0), (-.24, .36, n0), (-.13, .15, .3), (0, .11, n1), (.13, .15, .3), (.24, .36, n0), (.23, .60, n0), (0, .64, n0)])); o.f(m, body, lin(*P(-.24, .4, 1), .86, *P(.24, .3, 1), .22)+k)
    m2 = blob(Q([(-.17, .605, n0), (0, .635, n0), (.17, .605, n0), (.10, .33, .5), (.075, .24, .05), (0, .225, n1), (-.075, .24, .05), (-.10, .33, .5)])); o.f(m2, body, lin(*P(-.12, .5, 1), .97, *P(.16, .4, 1), .66)+k)
    o.f(blob(Q([(-.085, .60, 1.5), (.085, .60, 1.5), (.05, .36, .6), (.0, .27, .15), (-.05, .36, .6)])) & m2, acc, lin(*P(-.1, .5, 1), .97, *P(.1, .4, 1), .72)+k)
    if big: o.f(line([P(-.165, .58, 1.5), P(-.075, .26, .1)], 1), 'bianco', .97)
    # sospensioni
    for q in (-1, 1):
        for a, b in (((q*.20, .50, 1.3), (q*.66, .50, .95)), ((q*.18, .36, 1.1), (q*.66, .22, .95)), ((q*.20, .40, 1.3), (q*.66, .30, 1.1))): o.f(line([P(*a), P(*b)], max(1, .03*s0)), 'nero', (.62 if q < 0 else .42)+k)
    ruota(-.95, -.63, .75); ruota(.63, .95, .75)
    # specchietti
    for q in (-1, 1): o.f(ell(*P(q*.44, .69, 1.7), .085*S(1.7), .045*S(1.7)), body, (.9 if q < 0 else .55)+k)
    # ala anteriore
    o.f(poly(Q([(-.93, .05), (-.93, .10), (.93, .10), (.93, .05)], 0)), 'nero', .22+k)
    for q in (-1, 1):
        o.f(blob(Q([(q*.05, .10, 0), (q*.12, .20, .15), (q*.45, .24, .35), (q*.88, .20, .4), (q*.93, .09, 0), (q*.5, .085, -.05)])), wing, lin(*P(-.9, .2, 0), .92, *P(.9, .1, 0), .42)+k)
        if big: o.f(line(Q([(q*.13, .165, .1), (q*.5, .185, .2), (q*.88, .16, .2)]), 1, True), 'nero', .15); o.f(line(Q([(q*.13, .125, .05), (q*.5, .135, .1), (q*.90, .12, .1)]), 1, True), acc, (.9 if q < 0 else .6)+k)
        o.f(poly(Q([(q*.95, .04, -.1), (q*.95, .26, .1), (q*.90, .28, .35), (q*.90, .05, -.1)])), body, (.93 if q < 0 else .35)+k)
    # ombra lunga e viola sull'asfalto (sole a sinistra)
    F.f(poly(Q([(-.95, 0, -.15), (1.0, 0, -.2), (2.7, 0, 1.2), (2.5, 0, 4.2), (.9, 0, 4.4), (-.9, 0, 4.2)])) & F.a, 'asf', .13+noise(3, 3)*.10)
    F.su(o)
    if soft: F.add(o.a, *soft)
def play():
    F = Foglio(); al = np.ones((H, W), bool)
    F.f(al, ramp('#a5a2c6 #b7abc3 #ceb7bb #e6c6b0 #f7d8aa #ffe9b6 #fff6d2'), lin(250, 0, .02, 60, 54, .99)+noise(5, 60, 7)*.07)
    F.add(ell(66, 32, 14, 14), '#fffbe2', 1.)
    for x, y, q in [(150, 12, 17), (170, 8, 24), (192, 13, 15), (128, 26, 11), (142, 23, 15)]: F.f(blob([(x-q, y+2), (x-q*.5, y-q*.22), (x, y-q*.3), (x+q*.6, y-q*.16), (x+q, y+2), (x, y+4)]), ramp('#d9b9b8 #f4cfb0 #ffe8bb #fff8dc'), lin(x+4, y+5, .05, x-6, y-4, .99))
    r = np.random.default_rng(3); S = lambda z: 567./z; P = lambda x, y, z: (VX+x*S(z), VY+(HC-y)*S(z))
    # collina e alberi in fondo
    F.f(blob([(-20, 51), (20, 35), (70, 38), (130, 32), (190, 37), (240, 51), (120, 65)]), ramp('#8d8fa0 #a9a398 #c7b795 #e3cd95'), lin(0, 60, .6, 60, 44, .9)+noise(8, 9, 4)*.4)
    for sp, i, x, y, l, v in [('quercia', 1, 100, 51, .1, .42), ('quercia', 2, 160, 51, .06, .42), ('giallo', 3, 72, 54, .05, .3), ('quercia', 0, 128, 49, .1, .5)]: albero(F, sp, i, x, y, l, vela='#f5d59e', vk=v, salta=2)
    # terreno
    F.f(YY > VY+4, 'erba', lin(0, 70, .82, W, 90, .55)+noise(3, 20, 4)*.34, .10)
    zz = [4, 6, 9, 14, 24, 45, 90, 200]
    strip = lambda a, b: poly([P(a, 0, z) for z in zz]+[P(b, 0, z) for z in zz[::-1]])
    F.f(strip(-7.2, 9), 'fuga', lin(0, 80, .86, W, 120, .66), .05); F.f(strip(-5.4, 6.2), 'asf', lin(0, 90, .82, W, 170, .60), .018)
    g = r.random((H, W)); F.add((g < .05) & (YY > VY+8) & strip(-5.4, 6.2), '#d9bdb4', .28); F.add((g > .955) & (YY > VY+8) & strip(-5.4, 6.2), '#5f5164', .30)
    # gomma lasciata a terra
    for a in (-3.1, -2.1, .05, .95): F.mul(strip(a, a+.35) & (noise(20, 3, 14) > -.22), '#e2d6de')
    # cordoli
    for q, a in ((0, -5.9), (0, 6.2)):
        z = 5.
        n = 0
        while z < 160:
            z2 = z+1.5+z*.02; F.f(poly([P(a, .03, z), P(a+.55, .03, z), P(a+.55, .03, z2), P(a, .03, z2)]), 'rosso' if n % 2 else 'bianco', .72 if a < 0 else .62); z = z2; n += 1
    F.f(strip(-5.35, -5.2), 'bianco', .8); F.f(strip(6.0, 6.15), 'bianco', .7)
    # caselle della griglia
    CAR = [(.35, 11.9), (-2.75, 19.6), (.35, 26.5), (-2.75, 34.5), (.35, 43), (-2.75, 52), (.35, 62)]
    for x, z in CAR:
        for a, b in (((x-1.15, z-.6), (x+1.15, z-.6)), ((x-1.15, z-.6), (x-1.15, z+2)), ((x+1.15, z-.6), (x+1.15, z+2))): F.f(line([P(a[0], 0, a[1]), P(b[0], 0, b[1])], max(1, .10*S(z))), 'bianco', .85)
    # tribuna a destra, in pieno sole
    X0, top = 10.5, 12
    far, near = 150, 9
    F.f(poly([P(X0, 0, far), P(X0, 1.4, far), P(X0+top, 11, far), P(X0+top, 11, near), P(X0, 1.4, near), P(X0, 0, near)]), 'muro', lin(140, 50, .72, W, 20, .60))
    for k in range(top, -1, -1):
        y, x = 1.4+k*.80, X0+k*.95; z = far
        F.f(poly([P(x, y+.55, far), P(x, y-.3, far), P(x, y-.3, 9), P(x, y+.55, 9)]), 'muro', .60); F.f(line([P(x, y+.55, far), P(x, y+.55, 9)], 1), 'bianco', .72)
        while z > 13:
            s = S(z); u, v = P(x, y+.85, z)
            if u > W+14: break
            if r.random() < .94: persona(F, u+r.uniform(-.3, .3), v, min(s*.60, 16), r, r.choice([.84, .84, .7]))
            z -= max(.8, min(s*.60, 16)*1.22*z*z/(x*567.))
    F.f(poly([P(X0, 0, far), P(X0, 1.35, far), P(X0, 1.35, near), P(X0, 0, near)]), 'bianco', lin(150, 60, .92, W, 110, .62)); 
    for z in (13, 17, 23, 32, 46, 70): F.f(poly([P(X0, .25, z), P(X0, 1.1, z), P(X0, 1.1, z*1.18), P(X0, .25, z*1.18)]), ['rosso', 'oro', 'verde', 'blu', 'rosso', 'oro'][[13, 17, 23, 32, 46, 70].index(z)], .62)
    # tetto con la frangia
    for z in (18, 27, 42, 70): a, b = P(X0+.4, 1.2, z), P(X0+.4, 12.4, z); F.f(line([a, b], max(1, .3*S(z))), 'muro', .30); F.f(line([(a[0]-.12*S(z), a[1]), (b[0]-.12*S(z), b[1])], 1), 'bianco', .9)
    F.f(poly([P(X0-1.5, 12.4, far), P(X0+top+2, 14, far), P(X0+top+2, 14, 8), P(X0-1.5, 12.4, 8)]), 'muro', lin(140, 50, .5, W, 0, .22))
    z = far; n = 0
    while z > 12:
        z2 = z*.86; F.f(poly([P(X0-1.5, 12.2, z), P(X0-1.5, 13.5, z), P(X0-1.5, 13.5, z2), P(X0-1.5, 12.2, z2)]), 'rosso' if n % 2 else 'bianco', .74); z = z2; n += 1
    for z, c in ((24, 'rosso'), (34, 'oro'), (50, 'verde'), (75, 'blu')):
        a, b = P(X0-1.5, 13.4, z), P(X0-1.5, 16.2, z); s = S(z); F.f(line([a, b], 1), 'bianco', .85); F.f(blob([b, (b[0]+s*.8, b[1]-s*.15), (b[0]+s*1.7, b[1]+s*.12), (b[0]+s*1.65, b[1]+s*.95), (b[0]+s*.8, b[1]+s*.75), (b[0], b[1]+s*.9)]), c, lin(b[0], 0, .92, b[0]+s*1.8, 0, .5))
    # alberi a sinistra: tra noi e il sole
    F.f(poly([P(-8.6, 0, 200), P(-8.6, 1, 200), P(-8.6, 1, 7), P(-8.6, 0, 7)]), 'bianco', lin(0, 90, .32, 110, 58, .7)); F.f(line([P(-8.6, 1, 200), P(-8.6, 1, 7)], 1), 'bianco', .99)
    for sp, i, x, y, l, v in [('carpino', 1, 78, 60, .02, .22), ('robinia', 2, 48, 66, .0, .10), ('carpino', 0, 12, 78, -.02, .03)]: albero(F, sp, i, x, y, l, vela='#f5d59e', vk=v)
    F.f(poly([P(-8.5, 0, 200), P(-8.5, 1, 200), P(-8.5, 1, 7), P(-8.5, 0, 7)]), 'bianco', lin(0, 90, .34, 110, 58, .7)); F.f(line([P(-8.5, 1, 200), P(-8.5, 1, 7)], 1.4), 'bianco', .99)
    # ombre degli alberi, a macchie, sulla pista
    om = np.zeros((H, W), bool)
    for z, w0, q in ((9.2, 3.4, 0), (15.5, 2.6, 1), (24, 4, 2), (38, 5, 3)):
        for _ in range(44):
            x = r.uniform(-8.4, -.6 if q else -1.4); zz2 = z+r.uniform(-w0, w0)*.55+(x+8)*.10; a = P(x, 0, zz2); s = S(zz2); om |= ell(a[0], a[1], s*r.uniform(.2, .85), s*r.uniform(.04, .13))
    F.mul(om & (YY > VY+6), '#8878a8')
    # semaforo/portale in fondo
    a, b = P(-6.6, 0, 70), P(-6.6, 7.6, 70); c, d = P(7.4, 0, 70), P(7.4, 7.6, 70)
    F.f(line([a, b], 2), 'muro', .3); F.f(line([c, d], 2), 'muro', .5); F.f(poly([b, d, (d[0], d[1]+8), (b[0], b[1]+8)]), 'muro', .25); F.f(line([b, d], 1), 'bianco', .95)
    for q in range(5): F.f(ell(b[0]+(d[0]-b[0])*(.2+q*.15), b[1]+4.5, 1.8, 1.8), 'rosso', .72)
    L = [('blu', 'bianco', 'blu', 'bianco'), ('aranc', 'nero', 'aranc', 'oro'), ('bianco', 'rosso', 'bianco', 'rosso'), ('nero', 'ciano', 'nero', 'oro'), ('aranc', 'nero', 'aranc', 'oro'), ('verde', 'oro', 'verde', 'oro'), ('rosso', 'bianco', 'rosso', 'oro')][::-1]
    for (x, z), l in list(zip(CAR, L))[::-1]: auto(F, x, 567./z, *l, soft=('#f3d2a0', min(.30, max(0, (z-20)*.007))))
    # aria dorata: raggi dal sole e pulviscolo
    for _ in range(60):
        x, y = r.integers(0, W), r.integers(10, 168); F.c[y, x] += (np.array([255, 246, 200])-F.c[y, x])*.75
    return F
if __name__ == '__main__': salva(play(), 'play')
