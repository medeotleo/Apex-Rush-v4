"""scrive tutte le immagini dei menu in assets/tiles (288x216 ingrandite x4 senza sfumare). Uso: monta.py [foto HD delle auto] [foto di gara]"""
import sys, os; from PIL import Image; import numpy as np, cv2
from paint import ROOT, vista; import paint, scene1, scene2; from kit import LIV
OUT = ROOT+'/assets/tiles/'
def scrivi(im, n): im.save(OUT+n+'.webp', lossless=True, method=6)
S = {n: getattr(scene1, n) for n in 'driver load new settings wheel tyres fuel'.split()}
S |= {n: getattr(scene2, n) for n in 'practice podium aero susp brakes pu helmet carpaint looks gameplay audio video'.split()}
for n, f in S.items(): vista(); scrivi(f().img().resize((1152, 864), 0), n)
if len(sys.argv) > 2:      # piste: foto di gara vere (gare.js)
    for i in range(1, 25): scrivi(Image.open(f'{sys.argv[2]}/gara_{i}.png').convert('RGB').resize((1296, 972), 0), f'gp_{i}')
if len(sys.argv) > 1:      # squadre: solo l'auto ad alta definizione, fondo trasparente
    for k, l in LIV.items():
        p = f'{sys.argv[1]}/{k}.png'
        if not os.path.exists(p): continue
        B = Image.new('RGBA', (1152, 864)); a = Image.open(p); a = a.crop(a.getbbox()); a = a.resize((900, int(a.height*900/a.width)), Image.LANCZOS); X, Y = 165, 486-a.height
        o = np.zeros((864, 1152), np.uint8); cv2.fillPoly(o, [np.array([(X+60, Y+a.height*.66), (X+330, Y+a.height*.97), (X+640, Y+a.height*1.01), (X+900, Y+a.height*.96), (X+860, Y+a.height*.78), (X+600, Y+a.height*.62)], np.int32)], 150); o = cv2.GaussianBlur(o, (0, 0), 14)
        B.paste((14, 3, 7, 255), (0, 0), Image.fromarray(o)); B.alpha_composite(a, (X, Y)); B.save(OUT+'team_'+k+'.webp', quality=90, method=6)
