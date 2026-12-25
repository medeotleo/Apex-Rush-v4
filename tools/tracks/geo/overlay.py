"""Sovrapposizione pista del gioco (nastro con la larghezza vera) sulla mezzeria della mappa reale. python3 overlay.py cartella"""
import numpy as np,json,sys; from PIL import Image,ImageDraw,ImageFont
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s); out=sys.argv[1]; R=json.load(open('report.json')); names=json.load(open('names.json'))
def ribbon(P,w):
    t=np.roll(P,-1,0)-np.roll(P,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True); n=np.c_[-t[:,1],t[:,0]]; return P+n*w[:,None]/2,P-n*w[:,None]/2
def draw(d,P,w,ref,T,k,lw):
    a,b=ribbon(P,w); 
    for i in range(0,len(P),2): j=(i+2)%len(P); d.polygon([tuple(T(q)) for q in (a[i],a[j],b[j],b[i])],fill='#6d6a80')
    for e in (a,b): d.line([tuple(T(q)) for q in np.r_[e,e[:1]]],fill='#ffffff',width=lw)
    d.line([tuple(T(q)) for q in np.r_[ref,ref[:1]]],fill='#ff4d5e',width=max(2,lw))
def one(i,W=1040,H=1180):
    z=np.load(f'out_{i}.npz'); P,w,ref=z['P']*[1,-1],z['w'],z['ref']*[1,-1]; r=R[str(i)]; im=Image.new('RGB',(W*2,H*2),'#191722'); d=ImageDraw.Draw(im); lo,hi=P.min(0),P.max(0); mh=760; k=min((W-80)/(hi-lo)[0],(mh-60)/(hi-lo)[1]); c=(lo+hi)/2
    T=lambda q:((q-c)*k+[W/2,70+mh/2])*2; draw(d,P,w,ref,T,k,2); s=[r['smin'],r['smax']]
    for q,t,col in ((P[0],'S','#5fd07a'),(P[int(s[0])%len(P)],'min','#ffd23f'),(P[int(s[1])%len(P)],'max','#59c7ff')): x,y=T(q); d.ellipse((x-13,y-13,x+13,y+13),outline=col,width=5); d.text((x+18,y-18),t,font=F(28),fill=col)
    # due riquadri ingranditi: punto più stretto e curva più lenta
    kx=np.abs(np.convolve(np.r_[P[-20:,0],P[:,0],P[:20,0]],[1],'same')); t=np.unwrap(np.arctan2(*(np.roll(P,-3,0)-P).T[::-1])); cv=np.abs(np.gradient(t)); cv=np.convolve(np.r_[cv[-15:],cv,cv[:15]],np.ones(31)/31,'valid'); m=int(np.argmax(cv)); 
    for g,(ii,tt) in enumerate(((int(s[0])%len(P),f'punto più stretto {r["wmin"]:.1f} m'),(m,'curva più lenta'))):
        sub=Image.new('RGB',(1000,640),'#23212e'); sd=ImageDraw.Draw(sub); o=P[ii]; kk=1000/170; T2=lambda q,o=o:(q-o)*kk+[500,320]; draw(sd,P,w,ref,T2,kk,4); sd.line((40,600,40+20*kk,600),fill='#fff',width=6); sd.text((50+20*kk,582),'20 m',font=F(30),fill='#fff'); sd.rectangle((0,0,1000,52),fill='#14121c'); sd.text((16,8),tt,font=F(30),fill='#fff'); im.paste(sub,(26+g*1028,(70+mh+16)*2-20))
    d.rectangle((0,0,2*W,104),fill='#14121c'); d.text((26,24),f'{names[str(i)]}  ·  ufficiale {r["off"]} m, gioco {r["L"]:.0f} m ({r["err"]:+.2f}%)',font=F(42),fill='#fff'); d.text((26,2*H-60),f'rosso: mappa reale · bianco: bordi nel gioco · scarto medio {r["dev50"]:.1f} m, 95% entro {r["dev95"]:.1f} m',font=F(30),fill='#c9c6d6')
    im.resize((W,H),Image.LANCZOS).save(f'{out}/{i:02d}.png')
ids=[int(x) for x in sys.argv[2:]] or range(1,25)
for i in ids: one(i)
