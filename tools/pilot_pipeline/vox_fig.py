import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, pose
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
R=2                                                  # risoluzione: 1 = cubetti da 0,8 cm, 2 = cubetti da 0,4 cm (8 volte i cubetti da 0,8)
C=0.008/R; NX,NY,NZ=106*R,76*R,282*R; CX,CY,ZO=53*R,38*R,4*R        # cubetti da 0,4 cm
P=dict(SKIN=0,EAR=7,NECK=10,TORSO=20,SHOULDER=21,SLEEVE=22,SIDE=23,LEG=24,COLLAR=25,CUFF=26,GLOVE=27,BOOT=28)
FINGER=('Middle','Thumb','Index','Ring','Pinky')
def group(nm):
    b=nm.split('.')[0]
    if b=='Head': return 'head'
    if b=='Neck': return 'neck'
    if b in ('Pelvis','Belly','Chest'): return 'torso'
    if b=='Collar': return 'collar'
    if b=='UpperArm': return 'uarm'
    if b=='Forearm': return 'farm'
    if b=='Palm' or b.startswith(FINGER): return 'hand'
    if b in ('Hip','Shin'): return 'leg'
    if b in ('Foot','Toes'): return 'foot'
    return 'torso'
GROUPS=['head','neck','torso','collar','uarm','farm','hand','leg','foot']
def sample(m,dens):
    v=m['v']; f=m['f']; rng=np.random.default_rng(1)
    a=v[f[:,0]]; b=v[f[:,1]]; c=v[f[:,2]]; area=0.5*np.linalg.norm(np.cross(b-a,c-a),axis=1)
    n=np.maximum(1,np.ceil(area/(dens*dens)).astype(int)); tot=n.sum()
    tri=np.repeat(np.arange(len(f)),n); r1=rng.random(tot); r2=rng.random(tot); s=np.sqrt(r1)
    w0=1-s; w1=s*(1-r2); w2=s*r2
    pts=a[tri]*w0[:,None]+b[tri]*w1[:,None]+c[tri]*w2[:,None]
    # gruppo: dell'osso dominante del vertice con il peso baricentrico maggiore
    jt=m['jt']; wt=m['wt']; dom=jt[np.arange(len(v)),wt.argmax(1)]; gid=np.array([GROUPS.index(group(m['names'][d])) for d in dom])
    k=np.stack([w0,w1,w2],1).argmax(1); vert=f[tri,k]
    return pts,gid[vert]
def voxelize(m,xc):
    pts,gid=sample(m,0.35*C)
    gx=CX+(pts[:,0]-xc)/C; gy=CY+pts[:,2]/C; gz=ZO+pts[:,1]/C
    ix=np.floor(gx).astype(int); iy=np.floor(gy).astype(int); iz=np.floor(gz).astype(int)
    ok=(ix>=0)&(ix<NX)&(iy>=0)&(iy<NY)&(iz>=0)&(iz<NZ); ix,iy,iz,gid=ix[ok],iy[ok],iz[ok],gid[ok]
    S=np.zeros((NX,NY,NZ),bool); S[ix,iy,iz]=True
    return S,(ix,iy,iz,gid),(gx[ok],gy[ok],gz[ok])
