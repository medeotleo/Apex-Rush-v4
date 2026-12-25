"""Tracciati v2: metri veri, nessuna scala, nessun raddrizzamento, larghezza variabile.  python3 build2.py  → tracks.js, report.json, linee convertite
Fonti: (A) TUMFTM/racetrack-database: mezzeria da OpenStreetMap + larghezza misurata su immagini satellitari ogni 5 m
       (B) bacinger/f1-circuits: coordinate geografiche del tracciato attuale (riferimento indipendente e unica fonte per gli 8 circuiti che A non ha)"""
from cmp import *; from peaks import spl, kap, gf, mf
import sys
U=3.6/.58; G={f['properties']['id']:f for f in json.load(open('bac/f1-circuits.geojson'))['features']}
GEO={1:'au-1953',2:'cn-2004',3:'jp-1962',4:'bh-2002',5:'sa-2021',6:'us-2022',7:'ca-1978',8:'mc-1929',9:'es-1991',10:'at-1969',11:'gb-1948',12:'be-1925',13:'hu-1986',14:'nl-1948',15:'it-1922',16:'es-2026',17:'az-2016',18:'sg-2008',19:'us-2012',20:'mx-1962',21:'br-1940',22:'us-2023',23:'qa-2004',24:'ae-2009'}
OFF={1:5278,2:5451,3:5807,4:5412,5:6174,6:5412,7:4361,8:3337,9:4657,10:4326,11:5891,12:7004,13:4381,14:4259,15:5793,16:5416,17:6003,18:4927,19:5513,20:4304,21:4309,22:6201,23:5419,24:5281}
TUM={1:'Melbourne',2:'Shanghai',3:'Suzuka',4:'Sakhir',7:'Montreal',9:'Catalunya',10:'Spielberg',11:'Silverstone',12:'Spa',13:'Budapest',14:'Zandvoort',15:'Monza',19:'Austin',20:'MexicoCity',21:'SaoPaulo',24:'YasMarina'}
NEWER={1,9,14,24}                      # tracciato cambiato dopo i rilievi di A: mezzeria da B, larghezza da A dove la pista è la stessa
START={8:2445,11:3190}; REV={18}
# larghezze degli 8 circuiti senza misura: (metri lungo i dati di B, larghezza m). Fonti e stime in GEOMETRIA.md
W={17:[(0,13),(180,12),(517,12),(1383,11.5),(1626,11),(1951,11),(2002,10.5),(2380,10.5),(2420,9.5),(2560,8.6),(2605,7.6),(2640,7.6),(2700,8),(2767,8.6),(2850,10),(3165,11),(3610,11.5),(3973,11.5),(4408,12),(4566,13),(5986,13)],
 8:[(0,9.5),(230,9),(330,9),(363,8.5),(460,8.5),(543,8.5),(640,9.5),(1100,9.5),(1197,8.5),(1257,9),(1480,9.5),(1635,9),(1830,9),(1961,8.5),(2028,7.5),(2118,8.5),(2220,11),(2560,11),(2640,10),(2760,9.5),(3200,9.5),(3264,9)],
 16:[(0,15),(204,13),(248,12.5),(387,12),(1187,12),(1294,13),(1400,12),(1735,12),(2300,12),(2390,12),(2900,12),(3060,12),(4000,12),(4700,12),(5200,14),(5430,15)],
 5:[(0,15),(446,12.5),(504,11.5),(649,11.5),(1003,12),(1350,11),(1670,11),(2300,12.5),(2451,13),(2600,12),(3039,11.5),(3127,11.5),(4251,12),(4348,11.5),(4494,11.5),(5300,12.5),(5567,14),(5750,13)],
 6:[(0,14),(252,13),(349,12),(463,12),(977,12.3),(1307,12),(1536,12.3),(2900,12.3),(2995,12),(3137,11.5),(3237,11),(3356,11),(3448,12),(4000,12.3),(4765,13),(4922,12),(5170,12.5)],
 18:[(0,14),(258,12.5),(420,12),(654,11),(713,11),(1300,12),(1432,11),(1900,12),(2006,11),(2300,10.5),(2430,10.5),(2700,12),(2856,11.5),(3055,9.5),(3130,9),(3269,10),(3900,12),(4093,11.5),(4355,11),(4490,11),(4641,11),(4800,13)],
 22:[(0,15),(134,14),(360,14),(900,13),(1423,12),(1692,12),(2000,12.5),(2581,12),(3088,13),(3300,14.5),(4900,14.5),(5046,13),(5136,12.5),(5500,14),(5981,14)],
 23:[(0,15),(300,14),(506,12.5),(700,12),(5000,12),(5200,14)]}
OFFW={15:(10,12)}                      # limiti dichiarati dal circuito: il profilo misurato si riporta dentro questi valori
def nrm(X): t=np.roll(X,-1,0)-np.roll(X,1,0); t/=np.hypot(*t.T)[:,None]; return np.c_[-t[:,1],t[:,0]]
def grid1(X,*a):
    d=np.r_[0,np.cumsum(np.hypot(*(np.roll(X,-1,0)-X).T))]; n=int(round(d[-1])); s=np.linspace(0,d[-1],n,endpoint=False); f=lambda v:np.interp(s,d,np.r_[v,v[0]]); return (np.c_[f(X[:,0]),f(X[:,1])],)+tuple(f(v) for v in a)
def build(i):
    B0=proj(G[GEO[i]]['geometry']['coordinates']); B0=np.vstack([B0[:1],B0[:0:-1]]) if i in REV else B0; B=spl(B0); src='B'
    ref=res(B0); st=B0[0]; est=0.0
    if i in TUM:
        T=np.loadtxt(f'tum/tracks/{TUM[i]}.csv',delimiter=','); X=T[:,:2]; n=nrm(X); X=X-n*((T[:,2]-T[:,3])/2)[:,None]*-1*-1      # vera metà tra le due righe (asse y in su: destra = -n)
        X1,w=grid1(X,T[:,2]+T[:,3]); X1=np.c_[gf(X1[:,0],3,mode='wrap'),gf(X1[:,1],3,mode='wrap')]; q=icp(X1[::2],ref); A=X1[::2]; 
        # stessa rototraslazione su tutti i punti
        ma,mb=A.mean(0),q[1].mean(0); U_,_,Vt=np.linalg.svd((A-ma).T@(q[1]-mb)); R=Vt.T@np.diag([1,np.linalg.det(Vt.T@U_.T)])@U_.T; X1=(X1-ma)@R.T+mb
        a=X1[10]-X1[0]; j=cKDTree(B).query(X1[0])[1]; b=B[(j+10)%len(B)]-B[j]; 
        if a@b<0: X1=X1[::-1]; w=w[::-1]
        w=gf(mf(w,31,mode='wrap'),12,mode='wrap')
        if i in NEWER:
            d,k=cKDTree(X1).query(B); ok=d<7; ww=np.where(ok,w[k],np.nan); g=np.where(ok)[0]; ww=np.interp(np.arange(len(B)),np.r_[g-len(B),g,g+len(B)],np.tile(w[k][g],3)); P,wd=B,gf(ww,10,mode='wrap'); est=1-ok.mean(); src='B + larghezze A'
        else: P,wd,src=X1,w,'A'
        if i in OFFW: lo,hi=OFFW[i]; a5,a95=np.quantile(wd,[.03,.97]); wd=np.clip(lo+(wd-a5)/(a95-a5)*(hi-lo),lo,hi); src+=' nei limiti ufficiali'
        lin=wd
    else:
        s,v=np.array(W[i],float).T; L0=len(B); P=B; lin=gf(np.interp(np.arange(L0),np.r_[s-L0,s,s+L0],np.tile(v,3)),8,mode='wrap'); est=1.0
    P,lin=grid1(P,lin); k0=int(np.argmin(np.hypot(*(P-st).T)))+START.get(i,0); P=np.roll(P,-k0,0); lin=np.roll(lin,-k0)
    # tratti vicini: la somma delle due mezze larghezze non supera mai la distanza vera
    tr=cKDTree(P); n=len(P); near=0
    for a,b in tr.query_pairs(12):
        if min(abs(a-b),n-abs(a-b))>150: near+=1; 
    tg=np.roll(P,-1,0)-np.roll(P,1,0); tg/=np.hypot(*tg.T)[:,None]; lim=np.full(n,99.)
    for a,b in tr.query_pairs(17):
        if min(abs(a-b),n-abs(a-b))>150 and abs(tg[a]@tg[b])>.8: q=np.hypot(*(P[a]-P[b]))-1.2; lim[a]=min(lim[a],q); lim[b]=min(lim[b],q)
    if (lim<lin).any(): lin=np.minimum(lin,np.minimum.reduce([np.roll(lim,k) for k in range(-6,7)])); lin=gf(lin,5,mode='wrap')
    d,_=cKDTree(ref).query(P)
    e=np.r_[0,0]; return dict(P=P,w=lin,L=L(P),est=est,src=src,d=d,ref=ref,near=near)
if __name__=='__main__':
    old=open('tracks_old.js').read(); rep={}; body=[]
    for i in range(1,25):
        t=build(i); P,w=t['P'],t['w']; o=P[0]; err=t['L']/OFF[i]*100-100; st=3 if t['L']<5000 else 4; n=int(round(len(P)/st)); I=np.linspace(0,len(P),n,endpoint=False).astype(int)
        m=re.search(r"  \{id:%d,(.*?)\n   pts:\[(.*?)\]\}"%i,old,re.S); head=re.sub(r'km:[\d.]+','km:%.3f'%(OFF[i]/1000),m.group(1)); head=re.sub(r',w:[\d.]+(,run:\d+)?(,bar:\d+)?',',w:%.1f'%w.mean(),head)
        body.append('  {id:%d,%s\n   ws:[%s],\n   pts:[%s]},'%(i,head,','.join('%g'%round(v,1) for v in w[I]),','.join('%g,%g'%(round((x-o[0])*U,1),round((o[1]-y)*U,1)) for x,y in P[I])))
        lo,hi=int(w.argmin()),int(w.argmax()); rep[i]=dict(off=OFF[i],L=round(t['L'],1),err=round(err,2),wmin=round(float(w.min()),1),smin=lo,wmax=round(float(w.max()),1),smax=hi,wavg=round(float(w.mean()),1),est=round(t['est'],2),src=t['src'],dev50=round(float(np.median(t['d'])),1),dev95=round(float(np.quantile(t['d'],.95)),1),devmax=round(float(t['d'].max()),1),near=t['near'])
        k=kap(P,3); rep[i]={a:(float(b) if isinstance(b,np.floating) else b) for a,b in rep[i].items()}; rep[i]['rmin']=round(float(1/abs(k).max()),1); r=rep[i]; print(i,r['off'],r['L'],f"{r['err']:+.2f}%",'largh',r['wmin'],r['wmax'],r['wavg'],'dev',r['dev50'],r['dev95'],r['devmax'],'R',r['rmin'],r['near'])
        np.savez(f'out_{i}.npz',P=P,w=w,ref=t['ref'])
    h=old[:old.index('window.APEX_TRACKS = [')]; h="""/* =====================================================================
   Tracciati dei 24 circuiti, generati da tools/tracks/geo/build2.py. 1 unità = 0,161 m (6,207 u per metro), uguale in orizzontale e in verticale e per tutte le piste.
   pts = mezzeria [x,y,...] ogni 3-4 m, in metri veri: nessuna scala, nessuna curva semplificata. ws = larghezza tra le righe bianche in metri, un valore per punto.
   Fonti: TUMFTM/racetrack-database (mezzeria OpenStreetMap, larghezza da immagini satellitari; LGPL-3.0) e bacinger/f1-circuits (MIT). Dettagli e stime in tools/tracks/geo/GEOMETRIA.md
   ===================================================================== */
"""; open('tracks_new.js','w').write(h+'window.APEX_TRACKS = [\n'+'\n'.join(body)+'\n'+old[old.rindex('];'):]); json.dump(rep,open('report.json','w'))
