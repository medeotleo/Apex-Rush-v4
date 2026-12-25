import numpy as np, trimesh, sys, os, glob
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..'))   # cartella del gioco
from scipy import ndimage as ndi
sys.path.insert(0,os.path.join(ROOT,'tools','car_pipeline','w17'))
import carmodel_io as io
S=0.015
WHEELS=('TYRE','WHEEL_COVER','WHEEL_HUB','TYRE_RING')
# riquadro comune (indici di cella): x -66..66 (133), y(altezza) 0..79, z(lunghezza) -160..194
X0,NX=-66,133; J0,NJ=0,80; K0,NK=-160,355
def lattice(path):
    sc=trimesh.load(path,force='scene'); parts=sc.dump(concatenate=False)
    names=[getattr(p.visual.material,'name','?') for p in parts]
    # griglia raffinata: cella (i,j,k) -> (2i+1,2j+1,2k+1); facce sui siti pari
    SH=np.zeros((NX,NJ,NK),bool)
    wheel=np.zeros((NX,NJ,NK),bool)
    for p,nm in zip(parts,names):
        if nm in WHEELS:
            pts,_=trimesh.sample.sample_surface(p,int(max(2000,p.area/(0.004**2))),seed=1)
            i=np.floor(pts[:,0]/S+0.5).astype(int)-X0; j=np.floor(pts[:,1]/S+1e-6).astype(int)-J0; k=np.floor(pts[:,2]/S+1e-6).astype(int)-K0
            ok=(i>=0)&(i<NX)&(j>=0)&(j<NJ)&(k>=0)&(k<NK); wheel[i[ok],j[ok],k[ok]]=True
        else:
            tri=p.triangles; n=np.round(p.face_normals).astype(int); ax=np.abs(n).argmax(1)
            lo=tri.min(1); hi=tri.max(1); eps=1e-4
            # intervalli di celle coperti nelle tre direzioni (indici di cella nel riquadro)
            c0=np.stack([np.floor(lo[:,0]/S+0.5+eps),np.floor(lo[:,1]/S+eps),np.floor(lo[:,2]/S+eps)],1).astype(int)-np.array([X0,J0,K0])
            c1=np.stack([np.ceil(hi[:,0]/S+0.5-eps),np.ceil(hi[:,1]/S-eps),np.ceil(hi[:,2]/S-eps)],1).astype(int)-np.array([X0,J0,K0])   # esclusivo
            ctr=(lo+hi)/2
            plane=np.stack([np.round(ctr[:,0]/S-0.5)-X0,np.round(ctr[:,1]/S)-J0,np.round(ctr[:,2]/S)-K0],1).astype(int)
            sg=n[np.arange(len(n)),ax]
            for q in range(len(tri)):
                a_=ax[q]
                if a_==0:
                    i=plane[q,0]+(0 if sg[q]>0 else 1); SH[i, c0[q,1]:c1[q,1], c0[q,2]:c1[q,2]]=True
                elif a_==1:
                    j=plane[q,1]-(1 if sg[q]>0 else 0); SH[c0[q,0]:c1[q,0], j, c0[q,2]:c1[q,2]]=True
                else:
                    k=plane[q,2]-(1 if sg[q]>0 else 0); SH[c0[q,0]:c1[q,0], c0[q,1]:c1[q,1], k]=True
    cells=SH.copy()
    wheel=ndi.binary_fill_holes(wheel) if wheel.any() else wheel
    return cells,wheel
def surf(a):
    p=np.pad(a,1); ex=np.zeros_like(a)
    for ax in range(3):
        for sh in (-1,1): ex|=a&~np.roll(p,sh,ax)[1:-1,1:-1,1:-1]
    return ex
if __name__=='__main__':
    for t in sys.argv[1:]:
        cells,wheel=lattice(os.path.join(ROOT,'assets','models',t+'.glb'))
        s=cells|wheel
        print(t,'corpo',int(cells.sum()),'ruote',int(wheel.sum()),'unione',int(s.sum()),'superficie',int(surf(s).sum()),'bbox',[ (int(np.where(s.any(tuple(a for a in range(3) if a!=ax)))[0].min()),int(np.where(s.any(tuple(a for a in range(3) if a!=ax)))[0].max())) for ax in range(3)],flush=True)
        np.savez_compressed(f'hr_{t}.npz',cells=cells,wheel=wheel)
