"""Livree vettoriali delle 11 monoposto. Ogni livrea e' una funzione dello spazio 3D (z = lunghezza 0 coda..351 muso, y = altezza, ax = distanza dal centro, sx = +1 lato sinistro):
vale uguale per la vista di lato e per quella dall'alto, quindi i colori combaciano sugli spigoli. Le scritte si aggiungono dopo, sulle mappe piatte."""
import numpy as np
ip=np.interp
CARB='#15171b'
def rgb(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)
class P:
    def __init__(s,z,y,x,seg,k): s.z,s.y,s.seg,s.k=z,y,seg,k; s.ax=np.abs(x-67.5); s.sx=np.where(x>67.5,1,-1); s.c=np.zeros(z.shape+(3,),np.float32)
    def on(s,*g): return np.isin(s.seg,g)
    def fill(s,col,mask=None): m=np.ones(s.z.shape,bool) if mask is None else mask; s.c[m]=rgb(col)
    def sd(s,col,d,mask=None,a=1):                      # d = distanza con segno (dentro > 0) in cubetti: bordo netto e liscio
        w=np.clip(d*s.k+.5,0,1)*a
        if mask is not None: w=w*mask
        s.c+= (rgb(col)-s.c)*w[...,None]
    def fade(s,col,t,mask=None):
        w=np.clip(t,0,1); w=w if mask is None else w*mask; s.c+=(rgb(col)-s.c)*w[...,None]
def band(v,a,b): return np.minimum(v-a,b-v)
def slant(p,z0,k): return p.z-(z0+p.y*k)                # >0 davanti alla riga obliqua
BODY=(62,64,65,66,67,68)
def base(p,body,halo=CARB,wing=None,rwing=None,plate=None,floor=CARB,susp=CARB,mirror=None):
    p.fill(CARB); p.fill(body,p.on(*BODY)); p.fill(floor,p.on(69,70)); p.fill(susp,p.on(74,75)&(p.y>9)); p.fill(halo,p.on(64)&(p.y>57)); p.fill('#0c0d10',p.on(63)&(p.z<222)); p.fill(body,p.on(63)&(p.z>=222))
    p.fill(wing or body,p.on(60)); p.fill(plate or wing or body,p.on(61)); p.fill(rwing or body,p.on(72)); p.fill(plate or rwing or body,p.on(73)); p.fill(mirror or body,p.on(65))
    p.sd('#0b0c0e',np.minimum(p.y-57,p.z-159),p.on(68,64)&(p.ax<14)&(p.z<172))         # bocca dell'airbox
def B(p): return (p.on(*BODY)|(p.on(63)&(p.z>=222)))&~(p.on(64)&(p.y>57))&~p.on(65)
def lip(p): return np.minimum(p.z-(ip(p.ax,[12,30,48],[338,331,318])-5),p.on(60)*99.-1)       # elemento basso (davanti) dell'ala anteriore
def ferrari(p):
    R,W,K='#dd1c22','#f4f2ee','#1a1b1f'; base(p,R,halo=K,wing=K,rwing=K,plate=K,mirror=R); b=B(p)
    w=np.minimum(p.y-ip(p.z,[88,125,165,205,226],[56,48,45,43,40]),np.minimum(slant(p,30,1.05),(236-p.ax*.35)-p.z))
    p.sd(W,w,b); p.sd(R,band(w,1.6,2.6),b&(p.z>100)); p.sd(K,ip(p.z,[66,120,170,205,240],[17,14,15,19,17])-p.y,b&(p.z<240))
def mclaren(p):
    O,K,T='#ff6a21','#26282d','#24454c'; base(p,O,halo=K,wing=K,rwing=O,plate=K,mirror=T); b=B(p)
    p.sd(K,np.minimum(slant(p,48,.95),222-p.z),b); p.sd(O,np.minimum(slant(p,72,.95),-slant(p,92,.95)),b&(p.y<44)); p.sd(T,np.minimum(slant(p,62,1.05),-slant(p,88,1.05)),b&(p.y>52))
    p.sd(O,np.minimum(np.minimum(slant(p,176,-.55),p.y-ip(p.z,[140,175,215],[45,34,30])),band(p.y,28,51)),b); p.sd(K,p.y-ip(p.z,[150,226],[52.5,49]),b&(p.z<226))
    p.sd(O,lip(p),p.on(60)&(p.ax<46)); p.sd('#111214',p.z-322-p.ax*.6,p.on(62)); p.sd(K,ip(p.z,[60,200,235],[12,14,22])-p.y,b&(p.z<237))
def mercedes(p):
    S,K,T='#c3cad3','#25272c','#17cfc4'; base(p,K,halo=K,wing=K,rwing=K,plate=K,mirror=K); b=B(p)
    n=p.y-ip(p.z,[222,240,275,320,350],[46,41,33,18,8]); p.sd(T,n+2.4,b&(p.z>218)); p.sd(S,n,b&(p.z>218)&(p.z<344))
    edge=ip(p.z,[96,130,170,205,218],[33,26,25,31,40]); t=p.on(66)
    p.sd(S,np.minimum(p.y-edge,np.minimum(p.z-168,50.5-p.y)),t)
    for i,(z0,w) in enumerate(((152,14),(135,13),(119,12),(105,10))): p.sd(S,np.minimum(np.minimum(slant(p,z0-(p.y*.9-30)*0,-.35),-slant(p,z0+w,-.35)),np.minimum(p.y-edge,48-i*1.3-p.y)),t)
    p.sd(T,band(p.y-edge,-2,0),t&(p.z>96)); p.sd(T,np.minimum(slant(p,196,.35),47-p.y),t&(p.y>edge)); p.sd(T,band(p.ax,43,45.5),p.on(60)); p.sd(T,band(p.ax,30.5,32.5),p.on(72)); p.sd(T,p.y-70.5,p.on(68)&(p.z>150)&(p.z<158))
def redbull(p):
    N,R,Y='#151c3c','#e4232e','#ffc61a'; base(p,N,halo=N,wing=N,rwing=N,plate=N,mirror=N); b=B(p)
    p.sd(R,np.minimum(p.y-ip(p.z,[72,95,125,150],[60,55,54,58]),p.z-70),p.on(67,68)); p.sd(Y,np.minimum(slant(p,78,.92),p.y-ip(p.z,[125,150,166],[58,53,53])),b&(p.z<166))
    p.sd(R,p.z-298-(9-p.ax)*1.1,p.on(62)); p.sd(Y,p.z-308-p.ax*.5,p.on(62)); p.sd('#0d1126',ip(p.z,[60,160,235],[14,12,18])-p.y,b)
def williams(p):
    U,D,W='#1f56c4','#10183a','#eef0f4'; base(p,U,halo='#15171c',wing='#17191e',rwing='#17191e',plate='#17191e',mirror='#6fc3f2'); b=B(p); g=ip(p.z,[60,110,165,215,260,340],[33,36,36,34,26,8])
    p.sd(D,g-p.y,b); p.sd(W,np.minimum(ip(p.z,[74,100,150,178],[12,29,27,14])-p.y,p.y-13),b&(p.z<178)); p.sd('#e0563a',band(p.y-g,-.2,.8),b&(p.z>205))
    p.sd('#15171c',np.minimum(p.y-ip(p.z,[104,125,166],[64,59,56]),p.z-104),p.on(67,68)); p.sd('#b5643a',np.minimum(p.z-147,p.y-56),p.on(68)&(p.z<159)); p.sd(W,np.minimum(np.minimum(slant(p,34,1.1),-slant(p,43,1.1)),p.y-51),p.on(67,68))
    p.sd(W,lip(p),p.on(60)&(p.ax<46)); 
def aston(p):
    G,D,L='#125248','#0c2f2b','#d4f000'; base(p,G,halo=G,wing='#1d2024',rwing='#4aa6dc',plate='#1d2024',susp='#e9ebf2',mirror=G); b=B(p); g=ip(p.z,[66,110,160,205,250],[26,20,16,20,20])
    p.sd(D,g-p.y,b&(p.z<250)); p.sd(L,band(p.y-ip(p.z,[176,205,246],[14,22,36]),0,1.5),b&(p.z>176)&(p.z<246))
    dots=(np.floor(p.z/3)+np.floor((p.y+p.ax)/3))%2; q=np.minimum(band(p.z,118,160),np.minimum(band(p.y,33,47),p.ax-34)); p.sd(L,q,p.on(66)&((p.z>140)|(dots>0)))
    p.sd(L,band(p.z,152,156),p.on(68)&(p.y>57)); p.sd('#1d2024',p.z-342,p.on(62))
def alpine(p):
    N,K,W='#1c2658','#ee62dc','#f2f2f6'; base(p,N,halo=K,wing='#1a1c22',rwing=K,plate='#1a1c22',susp='#e9ebf2',mirror='#1a1c22'); b=B(p)
    p.sd(K,np.minimum(slant(p,36,.95),-slant(p,64,.95)),p.on(66,67,68)); p.sd(W,np.minimum(np.minimum(slant(p,47,.95),-slant(p,53,.95)),band(p.y,34,46)),p.on(66,67)); p.sd('#1a1c22',-slant(p,36,.95),b)
    p.sd(K,np.minimum(p.y-ip(p.z,[220,250,290,320],[45.5,37,28,21]),316-p.ax*p.ax*.12-p.z),b&(p.z>218)); p.sd(K,-lip(p)-0.,p.on(60)&(p.ax<46)); p.sd('#101634',ip(p.z,[60,150,230],[12,13,20])-p.y,b&(p.z<232))
def haas(p):
    W,R,K='#f1f0ee','#e2252c','#1b1c20'; base(p,W,halo=W,wing=W,rwing=R,plate=K,mirror=K); b=B(p)
    l=ip(p.z,[70,130,190,225,260,330],[43,46,43,40,31,14]); p.sd(R,band(p.y-l,-4,0),b&(p.z>70)); p.sd(K,np.minimum(l-4-p.y,ip(p.z,[60,100,128,150],[50,30,12,0]) *0+(p.y-ip(p.z,[70,100,140,190],[8,24,36,38]))),b&(p.z<196)); p.sd(K,l-4-p.y,p.on(62)); p.sd(K,ip(p.z,[60,150,230],[11,12,20])-p.y,b&(p.z<232))
    p.sd(R,np.minimum(np.minimum(slant(p,30,.95),-slant(p,44,.95)),p.y-50),p.on(67,68)); p.sd(K,np.minimum(np.minimum(slant(p,8,.95),-slant(p,24,.95)),p.y-50),p.on(67,68)); p.sd(R,np.minimum(p.z-134,p.y-60),p.on(68)&(p.z<159))
    v=p.z+p.ax*.4; p.sd(R,np.minimum(267-v,9.8-p.ax),p.on(62)&(p.y>l)); p.sd(K,np.minimum(263-v,9.2-p.ax),b&(p.z>224)&(p.y>l)); p.sd(K,lip(p),p.on(60)); p.sd(R,p.ax-46,p.on(60)); p.sd(R,p.z-343,p.on(62))
def racingbulls(p):
    W,N,R,Y='#f4f4f5','#1d2756','#e8302c','#f3b826'; base(p,W,halo='#1a1e30',wing=W,rwing=W,plate='#1a1c22',mirror='#1a1c22'); b=B(p)
    p.sd(N,np.minimum(ip(p.z,[62,90,120,160],[44,38,24,12])-p.y,140-p.z),b); p.sd(N,np.minimum(ip(p.z,[150,185,225,250,300],[12,18,32,30,18])-p.y,p.z-150),b&(p.z<300))
    p.sd(R,np.minimum(p.y-ip(p.z,[88,112,135,150],[62,56,55,60]),p.z-86),p.on(67,68)); p.sd(Y,np.minimum(slant(p,74,.95),p.y-ip(p.z,[125,150,166],[58,52,52])),b&(p.z<168))
    p.sd(R,p.z-296-(9-p.ax)*1.1,p.on(62)); p.sd(Y,p.z-303-p.ax*.5,p.on(62)); p.sd('#1a1c22',p.z-337,p.on(62)); p.sd('#1a1c22',lip(p),p.on(60)); p.sd(N,p.ax-45,p.on(60))
def audi(p):
    T,K,R='#8f9299','#191a1e','#ee2a26'; base(p,T,halo=T,wing=T,rwing=K,plate=K,susp='#e9ebf2',mirror=T); b=B(p)
    p.sd(K,122-p.z,p.on(67)&(p.ax<17)); p.sd(K,84-p.z,b); p.sd(R,band(p.z,84,122),p.on(66)); p.sd(K,ip(p.z,[60,150,235],[12,12,21])-p.y,b&(p.z<237)); p.sd(K,p.ax-46,p.on(60))
def cadillac(p):
    K,W,G='#202127','#f0efed','#9b9da3'; base(p,K,halo=W,wing=K,rwing=W,plate=K,mirror=W); b=B(p); L=p.sx>0
    p.fill(W,b&L&(p.z<232)); s=np.minimum(slant(p,132,.9)*1.,ip(p.z,[120,160,196,214],[8,43,43,30])-p.y); p.sd(W,np.minimum(band(p.z+p.y*.6,150,205),p.y-14),p.on(66)&~L); p.sd(K,np.minimum(p.z+p.y*.6-212,99.),p.on(66)&L)
    r=lambda n:np.modf(np.abs(np.sin(n*12.9898)*43758.5453))[0]
    c=r(np.floor(p.z/6)*3+np.floor((p.y+p.ax)/4)*17); t=b&(p.z<106)&p.on(66,67); p.fill(K,t&L&(c>.52)); p.fill(W,t&~L&(c>.52)); p.fill(G,t&(c>.9))
    w=r(np.floor(p.ax/2.6)*7+np.floor((p.z+p.ax*.35)/9)*31); p.fill(W,p.on(60)&(p.ax<46)&(w>.48))
    n=p.on(62)&(p.z>232); p.sd(W,p.z-292,n); p.sd(W,p.ax-9.6,n); p.sd(K,ip(p.z,[60,170,235],[12,13,20])-p.y,b&(p.z<237))
F1=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','assets','fonts','Formula1-Bold.ttf')
# scritte: S = fianchi (testo, z centro, y centro, altezza maiuscola in cubetti, larghezza massima, colore[, inclinazione]); N = numero sul muso; W = ala dietro; F = ala davanti (per lato)
W_,K_='#ffffff','#101215'
T=dict(
 ferrari=dict(num=('16',W_),S=[('CEVA',142,30,7,40,W_),('UNICREDIT',88,42,5.4,42,W_),('16',86,55,8,20,W_),('IBM',172,48,4.6,16,'#1a1b1f'),('HP',122,61,8,20,'#1c4fa0'),('R. MILLE',234,35,4.4,24,W_)],N=[('IBM',302,5,12,W_),('SHELL',268,5,16,'#ffd21a')],W=('HP     HP',W_),F=('RAY-BAN',W_)),
 mclaren=dict(num=('1',K_),S=[('GEMINI',112,55,7,42,W_),('OKX',166,30,7.5,26,W_),('CISCO',186,43,4.6,20,K_),('ALLWYN',142,66,4.6,24,W_),('DELL',72,43,4.6,18,K_),('R. MILLE',234,36,4.4,24,K_)],N=[('HILTON',262,4.6,16,K_),('DELL',302,5,13,K_)],W=('OKX   OKX',K_),F=('ONEFLIGHT',K_)),
 mercedes=dict(num=('12',K_),S=[('PETRONAS',146,19.5,7.6,74,'#d9dfe6'),('MICROSOFT',138,65,4.8,34,W_),('TEAMVIEWER',160,55,3.8,38,W_),('SOLERA',116,59,4.2,28,W_),('AMG',234,35,4.6,20,W_)],N=[('SYNTIUM',256,4.6,17,K_),('INEOS',302,4.6,13,K_)],W=('PETRONAS',W_),F=('TEAMVIEWER',W_)),
 redbull=dict(num=('3','#e4232e',W_),S=[('ORACLE',148,28,11,84,W_),('RED BULL',98,46,7.5,42,'#ff3b3f'),('ROKT',168,49,4.4,18,W_),('CARLYLE',233,36,4.2,23,W_)],N=[('ORACLE',256,4.6,17,W_),('VISA',297,5,12,W_)],W=('GATE',W_),F=(('BULL','RED'),'#ff3b3f')),
 williams=dict(num=('23',W_),S=[('ATLASSIAN',98,46,7,56,W_),('KRAKEN',146,45,4.6,28,W_),('CLAUDE',178,45,4.6,26,W_),('BARCLAYS',168,31,4.8,36,W_),('KOMATSU',122,20,7,48,'#3d22c8'),('DURACELL',128,65,4.6,30,W_),('KEEPER',233,22,4.2,22,W_)],N=[('BARCLAYS',262,4,17,W_),('KOMATSU',304,4,13,W_)],W=('ATLASSIAN',W_),F=('KRAKEN','#5b3ff0')),
 aston=dict(num=('14','#d4f000'),S=[('ARAMCO',152,31,10,66,W_),('MAADEN',112,56,6,38,W_),('COHERE',166,49,4.6,26,W_),('VALVOLINE',84,36,4.4,30,W_),('PROFORCE',104,27,4.4,30,W_),('COGNIZANT',233,28,4,25,W_)],N=[('COGNIZANT',258,4.2,17,W_),('HONDA',302,5,12,W_)],W=('ARAMCO',W_),F=('ARAMCO',W_)),
 alpine=dict(num=('10',K_),S=[('BWT',142,28,13,48,'#ee62dc'),('MSC',184,38,6.4,22,W_),('ENI',118,61,7.5,24,W_),('10',74,53,6,12,W_),('AVATURE',168,49.5,3.6,20,W_)],N=[('ALPINE',258,4.4,16,K_),('BWT',300,5.4,13,'#1c2658')],W=('BWT','#1c2658'),F=('BWT','#1c2658')),
 haas=dict(num=('31',K_),S=[('HAAS',146,27,12,72,K_),('FIX',204,34,5,12,K_),('RUCKUS',146,66,4,18,W_),('ORION180',234,36,4,24,'#e2252c')],N=[('HAAS',304,5.4,13,'#e2252c')],W=('HAAS',W_),F=('GR',K_)),
 racingbulls=dict(num=('30','#1d2756'),S=[('VISA',150,29,12.5,54,'#1d2756'),('CASH APP',168,48.5,4.4,28,K_),('RED BULL',104,48,6,36,'#e8302c'),('FORD',82,32,5,18,W_),('HUGO',233,38,5,20,'#e8302c')],N=[('TUDOR',256,4.6,16,K_),('VISA',296,5,13,'#1d2756')],W=('TUDOR','#22242c'),F=('HUGO','#e8302c')),
 audi=dict(num=('27','#ee2a26'),S=[('REVOLUT',156,33,8,54,'#33353b'),('AUDI',118,62,6.4,26,'#ee2a26'),('CASTROL',172,49,4.2,24,'#33353b'),('NEXO',233,35,5,20,'#33353b'),('BP',74,53,5,10,'#9fe04a')],N=[('AUDI',322,4.6,12,'#ee2a26')],W=('AUDI','#ee2a26'),F=('REVOLUT','#33353b')),
 cadillac=dict(num=('11',W_),S=[('TWG',154,29,11,42,(K_,K_)),('CORE SCIENTIFIC',164,49.5,3.6,44,(K_,W_)),('CADILLAC',234,38,4.2,25,(W_,W_)),('CADILLAC',130,63,4.6,34,(K_,W_)),('CLARO',233,30,4.4,20,W_)],N=[('TWG',310,5,12,K_)],W=('CADILLAC','#22242c'),F=('',W_)))
PAINT={f.__name__:f for f in (ferrari,mclaren,mercedes,redbull,williams,aston,alpine,haas,racingbulls,audi,cadillac)}
HELM=dict(ferrari='#ffffff',mclaren='#ffd400',mercedes='#17cfc4',redbull='#ffc90e',williams='#ffffff',aston='#c9e800',alpine='#0a5be0',haas='#e3151f',racingbulls='#ffc414',audi='#e8200f',cadillac='#d9dce2')
RIM=dict(ferrari='#d5121b',mclaren='#ff7d0a',mercedes='#17cfc4',redbull='#e01a2f',williams='#5db5ff',aston='#c9e800',alpine='#ff6fb7',haas='#e3151f',racingbulls='#17309c',audi='#e8200f',cadillac='#c9ccd1')
