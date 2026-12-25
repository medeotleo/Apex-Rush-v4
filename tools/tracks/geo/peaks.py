from cmp import *
from scipy.interpolate import splprep,splev
from scipy.ndimage import gaussian_filter1d as gf, median_filter as mf
G={f['properties']['id']:f for f in json.load(open('bac/f1-circuits.geojson'))['features']}
def dens(P):
    out=[]
    for a,b in zip(P,np.roll(P,-1,0)):
        d=np.hypot(*(b-a)); out.append(a)
        if d>34:
            for t in [9]+list(np.arange(24,d-23,18))+[d-9]: out.append(a+(b-a)*t/d)
    return np.array(out)
def spl(P,sig=3.0):
    P=dens(P)
    Q=np.vstack([P,P[:1]]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; tck,_=splprep(Q.T,u=d/d[-1],s=0,per=True,k=3); n=int(round(d[-1])); X=np.array(splev(np.linspace(0,1,n,endpoint=False),tck)).T
    return np.c_[gf(X[:,0],sig,mode='wrap'),gf(X[:,1],sig,mode='wrap')]
def kap(X,w=6):
    a=np.unwrap(np.arctan2(*(np.roll(X,-1,0)-X).T[::-1])); da=np.diff(np.r_[a,a[0]+round((a[-1]-a[0])/(2*np.pi))*2*np.pi]); return gf(da,w,mode='wrap')
if __name__=='__main__':
    for n,g in [('Jeddah','sa-2021'),('Miami','us-2022'),('Monaco','mc-1929'),('Madrid','es-2026'),('Baku','az-2016'),('Singapore','sg-2008'),('Vegas','us-2023'),('Lusail','qa-2004')]:
        X=spl(proj(G[g]['geometry']['coordinates'])); k=kap(X); out=[];i=0;N=len(k)
        while i<N:
            if abs(k[i])>1/260:
                j=i
                while j+1<N and abs(k[j+1])>1/260 and k[j+1]*k[i]>0: j+=1
                m=i+int(np.argmax(abs(k[i:j+1]))); ang=np.degrees(k[i:j+1].sum())
                if abs(ang)>12: out.append(f"{m}{'L' if ang>0 else 'R'}{abs(ang):.0f}")
                i=j
            i+=1
        print(n,len(out),' '.join(out))
