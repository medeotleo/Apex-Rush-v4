import json,math,re,numpy as np
from scipy.spatial import cKDTree
def proj(c):
    c=np.array(c,float); la=math.radians(c[:,1].mean()); R=6371008.8; P=np.c_[(c[:,0]-c[0,0])*math.radians(1)*R*math.cos(la),(c[:,1]-c[0,1])*math.radians(1)*R]
    return P[:-1] if np.hypot(*(P[0]-P[-1]))<8 else P
def L(P): return np.hypot(*(np.roll(P,-1,0)-P).T).sum()
def res(P,st=1.0):
    Q=np.vstack([P,P[:1]]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; n=int(d[-1]/st); t=np.linspace(0,d[-1],n,endpoint=False); return np.c_[np.interp(t,d,Q[:,0]),np.interp(t,d,Q[:,1])]
def icp(A,B,scale=False):   # porta A su B
    A=A.copy(); R0=np.eye(2); T=cKDTree(B); s0=1; t0=np.zeros(2); best=None
    for a0 in np.radians([0,-4,4,10,-10]):
        R=np.array([[np.cos(a0),-np.sin(a0)],[np.sin(a0),np.cos(a0)]]); X=(A-A.mean(0))@R.T+B.mean(0); s=1
        Rt=R; 
        for k in range(120):
            d,i=T.query(X); w=d<=np.quantile(d,.85); a,b=X[w],B[i][w]; ma,mb=a.mean(0),b.mean(0); U,S,Vt=np.linalg.svd((a-ma).T@(b-mb)); r=Vt.T@np.diag([1,np.linalg.det(Vt.T@U.T)])@U.T; sc=S.sum()/((a-ma)**2).sum() if scale else 1
            X=(X-ma)@r.T*sc+mb; Rt=r@Rt; s*=sc
        d,_=T.query(X); q=np.median(d)
        if best is None or q<best[0]: best=(q,X,s,math.degrees(math.atan2(Rt[1,0],Rt[0,0])),d)
    return best
if __name__=='__main__':
    G={f['properties']['id']:f for f in json.load(open('bac/f1-circuits.geojson'))['features']}
    M={1:('au-1953','Melbourne',5.278),2:('cn-2004','Shanghai',5.451),3:('jp-1962','Suzuka',5.807),4:('bh-2002','Sakhir',5.412),7:('ca-1978','Montreal',4.361),9:('es-1991','Catalunya',4.657),10:('at-1969','Spielberg',4.326),11:('gb-1948','Silverstone',5.891),12:('be-1925','Spa',7.004),13:('hu-1986','Budapest',4.381),14:('nl-1948','Zandvoort',4.259),15:('it-1922','Monza',5.793),19:('us-2012','Austin',5.513),20:('mx-1962','MexicoCity',4.304),21:('br-1940','SaoPaulo',4.309),24:('ae-2009','YasMarina',5.281)}
    for i,(g,t,km) in M.items():
        B=proj(G[g]['geometry']['coordinates']); T=np.loadtxt(f'tum/tracks/{t}.csv',delimiter=','); w=T[:,2]+T[:,3]; b=res(B); a=res(T[:,:2]); q,X,s,rot,d=icp(a,b)
        print(f"{i:2} {t:11} uff {km*1000:.0f}  TUM {L(T[:,:2]):.0f} ({(L(T[:,:2])/km/10-100):+.2f}%)  geojson {L(B):.0f} ({L(B)/km/10-100:+.2f}%)  scarto mediano {q:.1f} m p95 {np.quantile(d,.95):.1f} max {d.max():.0f} rot {rot:+.1f}  larghezza {w.min():.1f}-{w.max():.1f} media {w.mean():.1f}")
