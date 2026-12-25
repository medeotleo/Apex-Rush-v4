from kit import *
from volto import volto
from scene1 import coriandoli, prato_pista, _sotto_volante
def SH(F, x, y, k, fx=1):
    P = [(20, 50), (40, 64), (92, 80), (150, 91), (236, 86), (228, 66), (190, 50)] if fx > 0 else [(10, 50), (190, 88), (120, 92), (60, 88), (-6, 82), (-10, 66)]
    ombra(F, [(x+a*k, y+b*k) for a, b in P])
def practice():
    F = Foglio(); cielo(F, 52, 60); nuvole(F, [(170, 16, 26), (212, 26, 16)])
    F.f(blob([(-20, 62), (30, 40), (90, 46), (150, 36), (220, 42), (310, 52), (300, 80), (0, 80)]), ramp('#8d9a86 #a5a878 #c5bd7a #e6d68c'), lin(0, 60, .9, W, 40, .4)+noise(8, 14, 5)*.5)
    S = Strada(58, 74, 350, 410, -10).disegna(F, fuga=.13); alberi(F, [('robinia', 2, 238, 74, 0, .28), ('carpino', 1, 122, 66, .06, .36), ('carpino', 0, 268, 86, -.04, .12), ('carpino', 2, 22, 78, .06, .16)])
    F.f(poly([(178, 60), (178, 46), (192, 44), (206, 47), (206, 60)]), 'bianco', lin(178, 0, .92, 206, 0, .5)); F.f(poly([(174, 47), (184, 36), (200, 36), (210, 48), (192, 45)]), 'rosso', lin(174, 0, .8, 210, 0, .4)); [F.f(poly([(x, 51), (x+4, 51), (x+4, 55), (x, 55)]), 'oro', .5) for x in (182, 190, 198)]
    macchie(F, S.striscia(-1.3, 1.3), 34, 2); SH(F, 74, 60, .72); tre(F, 74, 60, .72, 'mistral'); polvere(F); return F
def podio():
    """i tre piloti della foto sul podio rosso, con tribune, coppa e coriandoli"""
    from foto import podio_foto, coppa_foto
    F = Foglio(); cielo(F, 90, 60); nuvole(F, [(52, 18, 28), (240, 14, 32)]); alberi(F, [('carpino', 1, 104, 112, .1, .42), ('robinia', 2, 186, 112, .04, .42)])
    tribuna(F, -4, 122, 100, 114, 74, 46, 8, 4, ('verde', 'oro')); tribuna(F, W+4, 122, 188, 114, 80, 46, 8, 8, ('blu', 'rosso'))
    F.f(YY > 116, 'fuga', lin(0, 0, .92, W, 0, .6))
    def blocco(cx, y, w, n):
        m = ell(cx, y, w, w*.12) | poly([(cx-w, y), (cx+w, y), (cx+w, H), (cx-w, H)]); L = np.interp(XX, [cx-w, cx-w*.6, cx, cx+w*.6, cx+w], [.78, .66, .55, .40, .22]); F.f(m, 'rosso', L); F.f(ell(cx, y, w, w*.12), 'rosso', lin(cx-w, 0, .86, cx+w, 0, .50)); b = m & ~ell(cx, y, w, w*.12) & (YY < y+w*.12*np.sqrt(np.clip(1-((XX-cx)/w)**2, 0, 1))+4) & (YY > y+w*.12*np.sqrt(np.clip(1-((XX-cx)/w)**2, 0, 1))+1); F.f(b, 'bianco', L+.28)
        y0 = y+w*.12+7; g = lambda P: F.f(poly([(cx+a, y0+c) for a, c in P]), 'bianco', .86)
        if n == 1: g([(-7, 3), (1, -2), (5, -2), (5, 18), (9, 18), (9, 23), (-6, 23), (-6, 18), (-2, 18), (-2, 5), (-7, 7)])
        elif n == 2: g([(-7, 2), (-3, -2), (5, -2), (8, 2), (8, 8), (-1, 17), (8, 17), (8, 22), (-8, 22), (-8, 16), (2, 6), (2, 3), (-2, 3), (-2, 6), (-7, 6)])
        else: g([(-7, -2), (5, -2), (8, 2), (8, 7), (6, 10), (8, 13), (8, 18), (5, 22), (-7, 22), (-7, 17), (2, 17), (2, 12), (-3, 12), (-3, 8), (2, 8), (2, 3), (-7, 3)])
    blocco(70, 131, 38, 2); blocco(218, 133, 38, 3); blocco(144, 119, 42, 1)
    ombra(F, [(140, 119), (162, 120), (184, 122), (172, 124), (146, 123)]); ombra(F, [(66, 131), (90, 131), (104, 133), (94, 135), (72, 134)]); ombra(F, [(214, 133), (238, 133), (253, 135), (242, 137), (220, 136)])
    coriandoli(F, 150, 6, 136)
    podio_foto(F, [(69, 132), (145, 120), (218, 134)], .134)
    coppa_foto(F, 113, 122, 36)
    for x, y in ((178, 121), (97, 134), (246, 136)):
        o = Foglio(); m = blob([(x-1.6, y-24), (x+1.6, y-24), (x+2, y-16), (x+4.6, y-11), (x+4.8, y), (x-4.8, y), (x-4.6, y-11), (x-2, y-16)]); o.f(m, 'verde', lin(x-5, 0, .55, x+4, 0, .05)); o.f(poly([(x-1.8, y-24), (x+1.8, y-24), (x+2.2, y-16), (x-2.2, y-16)]), 'oro', lin(x-2, 0, .9, x+2, 0, .5)); o.f(poly([(x-4, y-8), (x+4, y-8), (x+4, y-3), (x-4, y-3)]), 'bianco', lin(x-4, 0, .92, x+4, 0, .5)); F.su(o)
    for P in ([(0, 0), (46, 0), (230, H), (120, H)], [(80, 0), (100, 0), (288, 170), (288, 210)]): F.add(poly(P), '#ffdf98', .10)
    polvere(F, 40); return F
podium = podio
def homebg():
    """pit lane al sole: qui si ferma l'auto ad alta definizione"""
    F = Foglio(); cielo(F, 60, 50); alberi(F, [('carpino', 0, 16, 66, .1, .35), ('robinia', 2, 62, 66, .08, .42)])
    F.f(poly([(84, 66), (84, 10), (W, -8), (W, 74)]), 'bianco', lin(84, 0, .86, W, 0, .56))
    for i, (x, w, c) in enumerate(((92, 40, 'verde'), (138, 46, 'rosso'), (190, 52, 'blu'), (248, 60, 'aranc'))):
        F.f(poly([(x, 24-i*1.5), (x+w, 20-i*2), (x+w, 70+i), (x, 67+i)]), 'muro', lin(x, 24, .30, x+w, 60, .06)); F.f(poly([(x-3, 16-i*2), (x+w+2, 12-i*2.4), (x+w+2, 20-i*2), (x-3, 24-i*1.5)]), c, lin(x, 0, .8, x+w, 0, .5)); F.f(poly([(x+2, 58), (x+w-2, 58), (x+w-2, 69+i), (x+2, 67+i)]), 'nero', .34); F.f(line([(x+5, 40), (x+w*.5, 40)], 5), 'ciano', .45)
    F.f(YY > 66+XX*.02, 'fuga', lin(0, 0, .94, W, 0, .66)); asfalto(F, [(0, 76), (W, 84), (W, H), (0, H)], .88, .64); F.f(line([(0, 78), (W, 86)], 2), 'bianco', .92); F.f(line([(0, 82), (W, 91)], 1.4), 'rosso', .72); F.f(line([(0, 196), (W, 176)], 2.4), 'oro', .82)
    ombra(F, [(0, 176), (60, 150), (40, 206), (0, H)], .8); polvere(F, 60); return F
def sfondo_team(c):
    F = Foglio(); cielo(F, 60, 40); alberi(F, [('carpino', 0, 20, 62, .1, .35), ('robinia', 2, 250, 62, .02, .35), ('carpino', 1, 276, 66, -.02, .25)])
    F.f(poly([(58, 66), (58, 4), (232, 4), (232, 66)]), 'bianco', lin(58, 0, .9, 232, 0, .52)); F.f(poly([(54, 6), (236, 6), (236, 17), (54, 17)]), c, lin(54, 0, .86, 236, 0, .45)); F.f(poly([(68, 20), (222, 20), (222, 66), (68, 66)]), 'muro', lin(68, 20, .34, 222, 60, .05)); F.f(line([(68, 30), (222, 30)], 2), c, lin(68, 0, .7, 222, 0, .3))
    for x in (80, 122, 164): F.f(poly([(x, 36), (x+30, 36), (x+30, 50), (x, 50)]), 'nero', .08); F.f(line([(x+3+i*4, 43+((i*7+x) % 5)-2) for i in range(7)], 1), 'ciano', .7)
    scaffale(F, 76, 54, 34, 12); scaffale(F, 180, 54, 34, 12, l=.35); F.f(YY > 66, 'fuga', lin(0, 0, .95, W, 0, .66)); asfalto(F, [(0, 74), (W, 74), (W, H), (0, H)], .88, .64); F.f(line([(0, 75), (W, 75)], 2), 'bianco', .9); F.f(line([(0, 79), (W, 79)], 1.4), c, .72); polvere(F, 34); return F
def _officina(sd=2, porta=(0, 50), pav=84):
    F = Foglio(); box(F, porta, pav, sd); F.f(line([(porta[1]+5, 30), (W, 30)], 3), 'rosso', lin(50, 0, .7, W, 0, .32)); return F
def aero():
    """ala anteriore in primo piano, meccanico che la regola"""
    F = _officina(3); scaffale(F, 60, 50, 40, 38); ombra(F, [(0, 128), (120, 150), (270, 170), (W, 150), (230, 116)]); omino(F, 236, 118, 96, 'rosso', 'rosso', .7, posa='lavora', fx=-1, l=-.06)
    tre(F, -92, -16, 1.62, 'mistral', pilota=False); fascio(F, .12); polvere(F); return F
def susp():
    """sospensione anteriore: bracci, ammortizzatore, ruota smontata"""
    F = _officina(5); scaffale(F, 232, 46, 50, 42); F.f(blob([(-20, 60), (40, 34), (96, 30), (120, 44), (126, 74), (110, 100), (40, 118), (-20, 120)]), 'rosso', lin(0, 34, .95, 60, 116, .22)); F.f(line([(-10, 58), (44, 37), (96, 33)], 2.4, True), 'bianco', .97); F.f(blob([(0, 74), (60, 60), (108, 58), (106, 66), (60, 72), (0, 88)]), 'bianco', lin(0, 0, .92, 108, 0, .6))
    ombra(F, [(100, 122), (220, 128), (280, 146), (180, 156), (90, 140)]); o = Foglio()
    for P, w, L in (([(112, 52), (206, 58)], 5, .62), ([(116, 40), (206, 58)], 5, .74), ([(110, 92), (206, 98)], 5, .5), ([(114, 78), (206, 98)], 5, .6), ([(116, 66), (208, 76)], 3.4, .7)):
        o.f(line(P, w), 'nero', L); o.f(line([(a, b-w*.3) for a, b in P], 1), 'bianco', .85)
    o.f(line([(124, 100), (176, 52)], 9), 'argento', .55); o.f(line([(122, 98), (174, 50)], 2), 'argento', .97)
    for t in np.linspace(.12, .9, 9): x, y = 124+52*t, 100-48*t; o.f(line([(x-7, y-7), (x+7, y+6)], 3), 'oro', .82-.03*t); o.f(line([(x-1, y+1), (x+7, y+7)], 1.4), 'oro', .35)
    m = blob([(204, 42), (218, 44), (224, 78), (218, 112), (204, 112), (200, 78)]); o.f(m, 'argento', lin(200, 0, .8, 224, 0, .3)); m = ell(222, 78, 13, 34); o.f(m, 'argento', lin(208, 50, .9, 236, 106, .25)); o.f(ell(224, 78, 8, 22), 'nero', .25); o.f(ell(225, 78, 4, 6), 'oro', .85)
    F.su(o); ombra(F, [(30, 150), (70, 158), (130, 160), (110, 146)]); gg = Foglio(); gomma(gg, 48, 128, 18, 30, 26, -4); F.su(gg); fascio(F, .12); polvere(F); return F
def brakes():
    """disco dei freni rovente e pinza"""
    F = _officina(7); scaffale(F, 62, 46, 44, 40); scaffale(F, 238, 46, 44, 40, l=.35); g = np.clip(1-np.hypot(XX-146, YY-76)/120, 0, 1); F.add(OGNI, '#ff9a4a', np.floor(g*5)/5*.5); ombra(F, [(96, 128), (200, 128), (260, 150), (130, 154)]); o = Foglio()
    o.f(line([(20, 60), (100, 72)], 8), 'nero', .6); o.f(line([(20, 100), (100, 88)], 8), 'nero', .45); o.f(line([(20, 57), (100, 69)], 1.4), 'bianco', .9)
    m = ell(152, 76, 50, 52); o.f(m, 'nero', .24); m = ell(146, 76, 50, 52); fuoco = ramp('#5a1c30 #a8302e #e8502c #ff8a34 #ffc155 #fff0a8'); d = np.hypot((XX-146)/50, (YY-76)/52); o.f(m, fuoco, 1.12-np.abs(d-.72)*2.1-lin(100, 30, 0, 200, 130, .22))
    for i in range(22): t = i*2*np.pi/22; o.f(line([(146+np.cos(t)*36, 76+np.sin(t)*37), (146+np.cos(t+.14)*44, 76+np.sin(t+.14)*46)], 1.6), fuoco, .28)
    o.f(ell(146, 76, 24, 25), 'argento', lin(124, 54, .95, 168, 100, .25)); o.f(ell(146, 76, 15, 16), 'nero', .4); 
    for i in range(6): t = i*np.pi/3; o.f(ell(146+np.cos(t)*19, 76+np.sin(t)*20, 2, 2), 'nero', .2)
    o.f(ell(146, 76, 7, 7), 'oro', lin(140, 70, .95, 152, 82, .45))
    m = blob([(168, 28), (190, 34), (208, 56), (212, 84), (202, 110), (186, 118), (178, 106), (188, 84), (184, 60), (166, 42)]); o.f(m, 'rosso', tondo(m, 12)*.95); [o.f(ell(x, y, 3.4, 3.4), 'argento', .8) for x, y in ((186, 44), (198, 66), (200, 88), (190, 108))]; F.su(o)
    r = np.random.default_rng(2)
    for _ in range(46): a, d = r.uniform(-1.2, 1.1), r.uniform(54, 116); x, y = int(146+np.cos(a)*d), int(76+np.sin(a)*d*.8); F.c[y, x:x+2] = (255, 226, 130)
    fascio(F, .1); polvere(F, 30); return F
def pu():
    """motore su cavalletto, coperchi rossi e scarichi dorati"""
    F = _officina(9); scaffale(F, 60, 48, 40, 38); scaffale(F, 244, 46, 40, 40, l=.35); omino(F, 254, 116, 92, 'rosso', 'rosso', .45, posa='lavora', fx=-1, l=-.05); ombra(F, [(70, 132), (210, 134), (280, 152), (110, 158)]); o = Foglio()
    for P in ([(88, 100), (76, 138)], [(200, 100), (212, 138)], [(84, 112), (206, 112)]): o.f(line(P, 5), 'oro', .62)
    m = poly([(74, 62), (214, 62), (206, 104), (82, 104)]); o.f(m, 'argento', lin(74, 0, .72, 214, 104, .24)); [o.f(line([(x, 66), (x-1, 102)], 1.4), 'argento', .2) for x in range(86, 210, 14)]
    for i in range(4):
        x = 88+i*30; m = blob([(x-10, 64), (x-8, 50), (x+4, 46), (x+16, 50), (x+18, 64)]); o.f(m, 'rosso', tondo(m, 9)*.98); o.f(line([(x-4, 52), (x+10, 51)], 1.4), 'bianco', .9)
        P = [(x+4, 74), (x+2, 90), (x+18, 98), (x+44, 96)]; o.f(line(P, 8, True), 'oro', .34); o.f(line(P, 6, True), 'oro', .66); o.f(line([(a-1, b-1.4) for a, b in P], 2, True), 'oro', .95)
    m = blob([(86, 40), (100, 26), (144, 20), (188, 26), (204, 40), (196, 50), (92, 50)]); o.f(m, 'nero', tondo(m, 14)*.95); tr = (((XX//3).astype(int)+(YY//3).astype(int)) % 2 == 0) & m; o.add(tr, '#8a7078', .22); o.f(line([(98, 32), (144, 24), (188, 31)], 1.4, True), 'bianco', .95); o.f(poly([(126, 30), (162, 30), (158, 40), (130, 40)]), 'rosso', .66)
    m = ell(222, 74, 20, 22); o.f(m, 'argento', tondo(m, 14)); o.f(ell(224, 74, 12, 14), 'nero', .15); [o.f(line([(224, 74), (224+np.cos(t)*11, 74+np.sin(t)*13)], 1.6), 'argento', .7) for t in np.linspace(0, 6.28, 9)[:-1]]; o.f(ell(224, 74, 3.4, 3.8), 'oro', .85)
    F.su(o); fascio(F, .12); polvere(F); return F
def _banco(F, y, a=.9, b=.45):
    F.f(YY > y, 'legno', lin(0, 0, a, W, 0, b)); F.f(line([(0, y), (W, y)], 2), 'legno', .97); [F.f(line([(0, yy), (W, yy)], 1), 'legno', .30) for yy in (y+14, y+34, y+60)]
def helmet():
    F = _officina(11, (0, 64), 120); [scaffale(F, x, 60, 50, 60, l=l) for x, l in ((82, .45), (226, .32))]; _banco(F, 122); m = poly([(0, 124), (80, 122), (170, H), (0, H)]); F.add(m, '#ffe6a4', .35)
    ombra(F, [(92, 134), (190, 128), (282, 150), (240, 164), (120, 158)])
    for x, y, c in ((36, 122, 'verde'), (58, 128, 'blu')): o = Foglio(); m = poly([(x-10, y-18), (x+10, y-18), (x+10, y+14), (x-10, y+14)]) | ell(x, y+14, 10, 3); o.f(m, 'argento', lin(x-10, 0, .95, x+10, 0, .3)); o.f(ell(x, y-18, 10, 3), c, .7); o.f(poly([(x-10, y-6), (x+10, y-6), (x+10, y+6), (x-10, y+6)]), c, lin(x-10, 0, .85, x+10, 0, .4)); F.su(o)
    casco(F, 146, 82, 64); o = Foglio(); o.f(line([(224, 152), (262, 138)], 3), 'legno', .75); o.f(line([(262, 138), (270, 135)], 5), 'rosso', .7); o.f(blob([(190, 160), (214, 154), (226, 164), (206, 172)]), 'bianco', .85); F.su(o); fascio(F, .12); polvere(F); return F
def carpaint():
    F = _officina(13, (0, 70), 92); F.f(poly([(84, 40), (W, 40), (W, 92), (84, 92)]), 'bianco', lin(84, 0, .52, W, 0, .22)); [F.f(line([(x, 40), (x, 92)], 1), 'muro', .4) for x in range(100, W, 26)]
    ombra(F, [(40, 116), (110, 136), (240, 148), (W, 130), (230, 96)]); tre(F, 38, 44, 1.02, ('rosso', 'bianco', 'argento', 'bianco'), pilota=False)
    # la meta' dietro e' ancora grezza: la mano di rosso arriva dal muso
    omino(F, 46, 176, 118, 'bianco', 'bianco', .7, posa='lavora'); o = Foglio(); o.f(poly([(70, 104), (82, 101), (84, 107), (72, 110)]), 'argento', .85); o.f(line([(74, 108), (72, 118)], 3), 'nero', .4); o.f(poly([(73, 96), (80, 95), (80, 102), (73, 103)]), 'rosso', .7); F.su(o)
    r = np.random.default_rng(5); 
    for _ in range(260): t = r.random()**.7; x, y = int(84+t*34), int(103+r.normal()*9*t); F.c[y, x] += (np.array([255, 120, 100])-F.c[y, x])*.6
    for x, c in ((196, 'rosso'), (222, 'bianco'), (248, 'blu')): o = Foglio(); m = poly([(x-10, 146), (x+10, 146), (x+9, 170), (x-9, 170)]) | ell(x, 170, 9, 3); o.f(m, 'argento', lin(x-10, 0, .95, x+10, 0, .3)); o.f(ell(x, 146, 10, 3.4), c, .7); o.f(line([(x-7, 148), (x-6, 158)], 3), c, .8); F.su(o)
    fascio(F, .12); polvere(F); return F
def looks():
    F = Foglio(); F.f(OGNI, 'legno', lin(20, 0, .5, W, 100, .12)); [F.f(line([(x, 0), (x, H)], 1), 'legno', .06) for x in range(0, W, 26)]
    C = [('bianco', 'rosso', 'oro'), ('verde', 'oro', 'bianco'), ('aranc', 'nero', 'bianco'), ('blu', 'bianco', 'oro'), ('navy', 'oro', 'rosso'), ('rosa', 'blu', 'bianco'), ('oro', 'nero', 'rosso'), ('bianco', 'ciano', 'nero'), ('rosso', 'bianco', 'oro'), ('argento', 'aranc', 'nero'), ('nero', 'verde', 'bianco'), ('bianco', 'navy', 'rosso')]
    for j, y in enumerate((66, 138, 208)):
        F.f(poly([(0, y), (W, y), (W, y+8), (0, y+8)]), 'legno', lin(0, 0, .99, W, 0, .55)); F.f(poly([(0, y+8), (W, y+8), (W, y+13), (0, y+13)]), 'legno', .05)
        for i, x in enumerate((36, 108, 180, 252)): ombra(F, [(x-18, y+3), (x+20, y+1), (x+44, y+5), (x+6, y+7)]); F.mul(ell(x+14, y-26, 22, 26) & (YY < y), '#8d7aa0'); casco(F, x, y-28, 29, *C[(j*4+i) % 12], l=-.03*i-.02*j)
    m = poly([(0, 0), (70, 0), (210, H), (60, H)]); F.add(m, '#ffdf9a', .16); polvere(F, 60); return F
def gameplay():
    F = Foglio(); cielo(F, 44, 50); tribuna(F, 150, 60, W+4, 66, 34, 62, 6, 12); alberi(F, [('carpino', 1, 30, 62, .08, .25), ('robinia', 2, 92, 58, .06, .36), ('quercia', 1, 128, 56, .08, .4)])
    S = Strada(54, 54, 380, 470, -6).disegna(F, fuga=.13); S.muro(F, 1.16, 30, scritte=['rosso', 'oro', 'blu', 'verde']); macchie(F, S.striscia(-1.2, 1.2), 30, 7); SH(F, 100, 45, .54); tre(F, 100, 45, .54, 'cobalt', soft=('#f3d2a0', .06)); SH(F, 40, 66, .82); tre(F, 40, 66, .82, 'mistral'); polvere(F); return F
def _busto(F, tuta, k, x, y, cap='rosso', cuffie=True, fx=1, l=0., cam=False):
    """mezzo busto con volto vero, cappellino e cuffie"""
    vista(k, x, y, fx); o = Foglio(); b = blob([(72, 216), (70, 186), (74, 160), (88, 143), (112, 133), (128, 126), (166, 126), (184, 134), (208, 145), (222, 163), (226, 190), (226, 320), (70, 320)]); L = tondo(b, 34)+l; o.f(b, tuta, L)
    o.f(blob([(119, 126), (124, 141), (146, 152), (168, 140), (174, 124), (160, 119), (132, 119)]), 'bianco', lin(120, 130, .85, 172, 134, .28)); o.f(line([(146, 150), (145, 300)], 1.4) & b, 'nero', .3); o.f(poly([(72, 176), (226, 176), (226, 186), (72, 186)]) & b, 'bianco', L*.95); volto(o, cap is None)
    if cap:
        o.f(blob([(112, 64), (110, 48), (115, 44), (118, 62)]), 'cap', .3); m = blob([(110, 50), (109, 34), (118, 19), (138, 12), (158, 15), (172, 27), (176, 42), (174, 48), (150, 42), (126, 45)]); o.f(m, cap, tondo(m, 16)*.98+l); o.f(blob([(126, 45), (150, 40), (174, 45), (190, 52), (194, 57), (170, 55), (146, 51), (128, 51)]), cap, lin(126, 44, .84, 190, 56, .3)); o.f(blob([(134, 47), (156, 47), (176, 51), (192, 57), (170, 56), (146, 53)]), 'nero', .14); o.f(ell(150, 28, 7, 6), 'bianco', .85)
    if cuffie:
        o.f(line([(113, 60), (110, 34), (122, 14), (142, 6), (160, 9)], 6, True), 'nero', lin(108, 0, .8, 160, 0, .35)); m = ell(112, 74, 11, 16); o.f(m, 'nero', tondo(m, 9)*.95); m = ell(110, 74, 6.6, 10.5); o.f(m, 'rosso', tondo(m, 7)*.95); o.f(line([(113, 88), (122, 102), (138, 104)], 2.2, True), 'nero', .4); o.f(ell(141, 103, 4.4, 3.4), 'nero', .2)
    vista(); F.su(o); F.add(o.a & ~np.roll(o.a, 1, 1), '#fff0b8', .7)
def audio():
    """tecnico al muretto dei box con le cuffie"""
    F = Foglio(); cielo(F, 90, 40); tribuna(F, 176, 96, W+4, 100, 50, 80, 7, 15, ('blu', 'oro', 'rosso')); alberi(F, [('carpino', 0, 14, 98, .1, .3), ('robinia', 2, 66, 98, .06, .4)]); prato_pista(F, 94, 108, 118, 7); cordolo(F, -6, 114, W, 105, 26, 5)
    ombra(F, [(150, 130), (W, 110), (W, 150), (200, 160)], .8); tre(F, 206, 100, .36, 'solaris', soft=('#f3d2a0', .1))
    _busto(F, 'rosso', .84, 20, 4)
    o = Foglio(); o.f(poly([(-6, 158), (W+6, 150), (W+6, H), (-6, H)]), 'muro', lin(0, 0, .5, W, 0, .2)); o.f(poly([(-6, 155), (W+6, 147), (W+6, 152), (-6, 160)]), 'bianco', .9)
    for x, w in ((14, 62), (206, 70)): o.f(poly([(x, 116), (x+w, 113), (x+w, 156), (x, 160)]), 'nero', lin(x, 0, .6, x+w, 0, .3)); o.f(poly([(x+4, 120), (x+w-4, 117), (x+w-4, 151), (x+4, 154)]), 'nero', .05); [o.f(line([(x+8, 127+i*7), (x+8+(17*(i+3)+x) % (w-22), 126.6+i*7)], 2), ('oro', 'ciano', 'rosso', 'verde')[i], .75) for i in range(4)]
    F.su(o); polvere(F); return F
def video():
    """cameraman a bordo pista"""
    F = Foglio(); cielo(F, 60, 40); tribuna(F, 160, 66, W+4, 70, 36, 64, 6, 21); alberi(F, [('carpino', 0, 18, 70, .1, .28), ('robinia', 2, 70, 68, .06, .38), ('quercia', 0, 122, 64, .1, .4)]); S = Strada(62, 160, 430, 430, 0).disegna(F, fuga=.13); SH(F, 160, 70, .52); tre(F, 168, 70, .52, 'aurora')
    ombra(F, [(60, 150), (150, 140), (240, 170), (170, H), (60, H)], .8); _busto(F, 'nero', .74, -34, 26, 'rosso', True)
    o = Foglio(); [o.f(line(P, 5), 'nero', .3) for P in ([(146, 116), (120, 220)], [(146, 116), (148, 220)], [(146, 116), (180, 220)])]; m = poly([(104, 74), (176, 70), (178, 106), (106, 110)]); o.f(m, 'nero', lin(104, 70, .72, 178, 110, .24)); o.f(poly([(104, 74), (176, 70), (170, 64), (108, 68)]), 'nero', .9); o.f(poly([(112, 82), (150, 80), (150, 98), (112, 100)]), 'argento', lin(112, 0, .66, 150, 0, .4)); o.f(poly([(112, 88), (150, 86), (150, 91), (112, 93)]), 'rosso', .68)
    o.f(poly([(176, 76), (200, 72), (202, 104), (178, 101)]), 'nero', lin(176, 72, .6, 200, 104, .2)); m = ell(202, 88, 6, 16.4); o.f(m, 'nero', .5); o.f(ell(203, 88, 4.4, 12.6), ramp('#1b1c3a #35417a #6f8fc8 #ffe2a0'), lin(206, 98, 0, 199, 78, .99)); o.f(poly([(118, 56), (142, 54), (142, 66), (118, 68)]), 'nero', lin(118, 0, .8, 142, 0, .4)); o.f(ell(168, 76, 2.2, 2.2), 'rosso', .85); F.su(o)
    g = Foglio(); m = blob([(20, 150), (40, 134), (72, 128), (98, 112), (110, 106), (118, 114), (108, 128), (84, 146), (50, 168), (22, 176)]); g.f(m, 'nero', tondo(m, 12)*.9); m = blob([(104, 104), (118, 98), (128, 104), (126, 116), (112, 122), (103, 116)]); g.f(m, 'pelle', tondo(m, 9)*.7+.25); F.su(g); polvere(F); return F
# ---------------------------------------------------------- fotogrammi di Play
def s_fans():
    F = Foglio(); cielo(F, 60, 40); r = np.random.default_rng(5); F.f(poly([(0, 0), (W, 0), (W, 14), (0, 20)]), 'bianco', lin(0, 0, .9, W, 0, .55)); F.f(poly([(0, 20), (W, 14), (W, 20), (0, 27)]), 'muro', .06); F.f(YY > 40, 'muro', lin(0, 0, .5, W, 0, .25))
    for j in range(9):
        y = 34+j*(9+j*2.2); s = 10+j*4.2; F.f(line([(0, y+s*.8), (W, y+s*.8-3)], 2), 'muro', .7)
        for x in np.arange((j % 2)*s*.6, W+s, s*1.16): persona(F, x+r.uniform(-1, 1), y+r.uniform(-2, 2), s, r, .84-.0008*x)
        if j in (2, 4, 6): [bandiera(F, x, y, 20+j*4, c) for x, c in zip(r.integers(10, W-40, 3), r.permutation(['rosso', 'oro', 'verde', 'blu']))]
    coriandoli(F, 60, 9, 140); polvere(F); return F
def s_pit():
    F = homebg(); F.f(poly([(60, 104), (232, 110), (250, 150), (40, 144)]), 'asf', .4); SH(F, 56, 62, .86)
    [omino(F, x, y, 74, 'rosso', 'bianco', p, posa='lavora', fx=f) for x, y, p, f in ((84, 104, .6, 1), (134, 100, .4, 1), (222, 112, .7, -1))]; tre(F, 56, 62, .86, 'mistral')
    [omino(F, x, y, 86, 'rosso', 'bianco', p, posa='lavora', fx=f) for x, y, p, f in ((36, 142, .7, 1), (168, 164, .5, -1), (258, 160, .62, -1))]; o = Foglio(); gomma(o, 112, 160, 10, 17, 12, -1); gomma(o, 232, 162, 9, 16, 11, -1); F.su(o); polvere(F); return F
def s_battle():
    F = Foglio(); cielo(F, 46, 220); alberi(F, [('carpino', 0, 26, 64, .02, .2), ('eucalipto', 1, 76, 62, .02, .3), ('robinia', 2, 226, 60, .1, .4), ('carpino', 2, 268, 64, .08, .3)]); S = Strada(56, 258, -70, 440, 0).disegna(F, fuga=.13); macchie(F, S.striscia(-1.2, 1.2), 30, 3)
    SH(F, 146, 46, .5); dietro(F, 156, 42, .46, 'falcon'); SH(F, 104, 60, .62); dietro(F, 96, 58, .62, 'cobalt'); SH(F, 24, 72, .80); dietro(F, 18, 74, .80, 'zephyr'); polvere(F); return F
def s_sc():
    F = Foglio(); cielo(F, 46, 60); nuvole(F, [(200, 18, 30)]); alberi(F, [('carpino', 0, 240, 64, 0, .22), ('robinia', 2, 196, 60, .02, .34), ('carpino', 1, 40, 62, .08, .3)]); S = Strada(56, 60, 380, 430, 6).disegna(F, fuga=.13)
    for (x, y, k), t in zip(((20, 50, .26), (44, 54, .36), (72, 60, .48)), ('ember', 'cobalt', 'mistral')): SH(F, x, y, k); tre(F, x, y, k, t)
    ombra(F, [(126, 128), (170, 146), (280, 156), (W, 140), (240, 112)]); o = Foglio(); m = blob([(118, 104), (124, 90), (146, 84), (160, 68), (190, 64), (214, 70), (232, 86), (258, 100), (268, 116), (262, 132), (236, 138), (150, 128), (120, 120)]); o.f(m, 'argento', lin(130, 70, .97, 220, 140, .34)); o.f(blob([(150, 86), (164, 72), (188, 68), (208, 74), (222, 88), (200, 90), (170, 90)]), 'nero', lin(150, 70, .7, 220, 90, .12)); o.f(line([(186, 68), (190, 90)], 2), 'argento', .7)
    o.f(blob([(200, 92), (226, 92), (254, 104), (262, 114), (236, 112), (206, 104)]), 'argento', .97); o.f(blob([(238, 116), (252, 114), (258, 119), (244, 122)]), 'oro', .92); o.f(poly([(232, 126), (262, 124), (260, 132), (236, 134)]), 'nero', .2); o.f(poly([(124, 104), (232, 116), (232, 120), (124, 108)]), 'verde', .62)
    o.f(poly([(168, 58), (204, 58), (206, 65), (166, 65)]), 'aranc', lin(166, 0, .95, 206, 0, .7)); o.f(poly([(182, 57), (190, 57), (190, 65), (182, 65)]), 'nero', .3); gomma(o, 146, 120, 9, 14, 5, 0); gomma(o, 218, 132, 9.4, 15, 6, 0); F.su(o); F.add(ell(186, 58, 26, 14) & ~o.a, '#ffb050', .4); polvere(F); return F
def s_podium(): return podio()
def s_wall():
    F = Foglio(); cielo(F, 60, 240); tribuna(F, 140, 64, -4, 70, 34, 64, 6, 31); alberi(F, [('carpino', 0, 200, 68, .1, .35), ('robinia', 2, 256, 68, .1, .3)]); prato_pista(F, 66, 76, 84, 5); cordolo(F, -6, 80, W, 71, 28, 4); ombra(F, [(20, 110), (100, 100), (150, 118), (60, 126)]); tre(F, 14, 72, .5, 'mistral')
    for i, x in enumerate((166, 206, 246)): omino(F, x, 196, 120, 'rosso', 'rosso', (.7, .4, .6)[i], fx=-1, cuffie=True, posa=('radio', 'su', 'lavora')[i])
    o = Foglio(); o.f(poly([(118, 148), (W+6, 142), (W+6, H), (112, H)]), 'muro', lin(118, 0, .6, W, 0, .25)); o.f(poly([(114, 144), (W+6, 138), (W+6, 144), (114, 150)]), 'bianco', .92); [(o.f(poly([(x, 118), (x+34, 116), (x+34, 142), (x, 144)]), 'nero', .5), o.f(poly([(x+3, 121), (x+31, 119), (x+31, 139), (x+3, 141)]), 'nero', .05), o.f(line([(x+6+i*4, 130+((i*5+x) % 7)-3) for i in range(6)], 1), 'ciano', .8)) for x in (122, 176, 230)]; F.su(o); polvere(F); return F
def s_crash():
    F = Foglio(); cielo(F, 46, 60); alberi(F, [('carpino', 0, 16, 64, .06, .28), ('robinia', 2, 236, 62, 0, .3), ('carpino', 2, 270, 66, -.02, .24)]); S = Strada(56, 140, 160, 430, 10).disegna(F, fuga=.14); S.muro(F, -1.2, 30, 'rosso', .7, .5)
    def fumo(L, l=0.):
        for x, y, r in L: m = ell(x, y, r, r*.85); F.f(m, ramp('#8a7f95 #ab97a0 #cdb8b2 #ecd7c4 #fff3dc'), tondo(m, r*.8)*.95+l+noise(int(x), 6)*.15)
    fumo([(40, 60, 22), (70, 46, 26), (104, 36, 24), (136, 44, 20), (60, 78, 20)]); SH(F, 120, 52, .5); tre(F, 132, 50, .5, 'solaris', -1) if 0 else tre(F, 238, 54, .5, 'solaris', -1); SH(F, 40, 62, .84); tre(F, 34, 60, .86, 'cobalt'); fumo([(28, 96, 18), (48, 110, 14), (16, 116, 16)], .04)
    r = np.random.default_rng(8)
    for _ in range(26): x, y, s = r.uniform(60, 260), r.uniform(60, 150), r.uniform(1.5, 5); a = r.uniform(0, 3); F.f(poly([(x+np.cos(a+q)*s, y+np.sin(a+q)*s*.7) for q in (0, 2, 3.6)]), r.choice(['aranc', 'nero', 'blu', 'nero']), .6)
    o = Foglio(); gomma(o, 236, 138, 13, 20, 12, -3); F.su(o)
    for _ in range(50): x, y = r.integers(120, 250), r.integers(110, 150); F.c[y, x:x+3] = (255, 214, 110)
    polvere(F); return F
def s_garage():
    F = Foglio(); box(F, (0, 74), 92, 8); F.f(line([(80, 36), (W, 36)], 3), 'rosso', lin(80, 0, .7, W, 0, .35)); scaffale(F, 90, 56, 46, 38); scaffale(F, 236, 54, 50, 40, l=.35); [F.f(poly([(x, 44), (x+30, 44), (x+30, 64), (x, 64)]), 'nero', .08) for x in (146, 186)]
    ombra(F, [(70, 128), (150, 146), (W, 150), (W, 116), (170, 100)]); omino(F, 214, 122, 84, 'verde', 'verde', .5, posa='su', fx=-1, l=-.04); dietro(F, 62, 54, .94, 'aurora'); omino(F, 44, 176, 104, 'verde', None, .7, posa='lavora'); fascio(F); polvere(F); return F
NOTTE = '#12122e #1b1b42 #2a2658 #40336a #604478 #8a5b80 #b87f84'
def notte(F, k='#6a62a0'): F.mul(OGNI, k)
def fari(F, L):
    for x, y, h in L:
        F.f(line([(x, y), (x, y-h)], 1.4), 'muro', .4); F.f(poly([(x-6, y-h-4), (x+6, y-h-4), (x+6, y-h), (x-6, y-h)]), 'bianco', .97); d = np.hypot(XX-x, YY-(y-h-2)); F.add(d < 15, '#ffeec0', .22); F.add(d < 9, '#fff6da', .4)
def s_night():
    F = Foglio(); cielo(F, 60, 144, NOTTE); r = np.random.default_rng(3); [F.c.__setitem__((r.integers(0, 40), r.integers(0, W)), (240, 226, 200)) for _ in range(40)]
    citta(F, 0, W, 58, 7, 16, 48, True); S = Strada(58, 60, 370, 440, 0).disegna(F, .74, .60, 'erba', scuro=.12, fuga=.13); F.mul((YY > 58), '#9a8fc0'); m = S.striscia(-1.1, 1.1); F.add(m & (noise(4, 60, 14) > -.12), '#ffe2b0', .20); S.muro(F, -1.16, 30, 'blu', .7, .5); S.muro(F, 1.16, 30, 'blu', .6, .4); fari(F, [(26, 66, 56), (92, 62, 34), (206, 62, 34), (266, 66, 56)])
    SH(F, 150, 52, .46); tre(F, 150, 52, .46, 'ember'); SH(F, 46, 64, .82); tre(F, 46, 64, .82, 'mistral'); return F
def citta(F, x0, x1, base, sd, h0, h1, nt=False, rp='#8f88a8 #a99aa8 #c7afa8 #e6c9ac #fbe3b8', larg=(8, 20)):
    r = np.random.default_rng(sd); x = x0
    q = ramp('#1a1a3c #242350 #332e64 #463c76') if nt else ramp(rp)
    while x < x1:
        w, h = r.integers(*larg), r.integers(h0, h1); m = poly([(x, base), (x, base-h), (x+w, base-h), (x+w, base)]) & (XX < x1); F.f(m, q, lin(x, 0, .95, x+w, 0, .12)*1.0-(.2*r.random())); 
        if r.random() < .3: F.f(line([(x+w*.5, base-h), (x+w*.5, base-h-7)], 1), q, .5)
        g = m & ((XX.astype(int)-x) % 4 >= 2) & ((YY.astype(int)-base+h) % 5 >= 3) & (XX > x+1) & (XX < x+w-1); z = np.repeat(np.repeat(r.random((H//5+1, W//4+1)), 5, 0), 4, 1)[:H, :W]
        if nt: F.add(g & (z < .5), '#ffd98a', .85)
        else: F.add(g, '#7f789c', .45)
        x += w+r.integers(-3, 3)
