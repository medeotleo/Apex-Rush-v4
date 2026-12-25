import sys, os, base64, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, vox_fig as vf, pose
from vox_fig import *
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
def build(m,xc):
    S,(ix,iy,iz,gid),(gx,gy,gz)=voxelize(m,xc); F=ndi.binary_fill_holes(ndi.binary_closing(S,ndi.generate_binary_structure(3,3),iterations=R)|S)      # si chiudono i forellini della superficie prima di riempire
    # simmetria: si prende la metà con più cubetti e si specchia (centro fra le celle 52 e 53)
    left=F[:CX].sum(); right=F[CX:].sum(); 
    if left>=right: F[CX:]=F[:CX][::-1]
    else: F[:CX]=F[CX:][::-1]
    xs,ys,zs=np.nonzero(F); cen=np.c_[xs+0.5,ys+0.5,zs+0.5]
    tree=cKDTree(np.c_[gx,gy,gz]); _,nn=tree.query(cen); g=gid[nn]
    J=m['jpos']; yw=(zs+0.5-ZO)*C; dx=(xs+0.5-CX)*C; adx=np.abs(dx)
    ysh=J['UpperArm.L'][1]; ypalm=J['Palm.L'][1]; ycol=J['Collar.L'][1]
    part=np.full(len(xs),P['TORSO'])
    G=lambda n: g==GROUPS.index(n)
    part[G('head')]=P['SKIN']; part[G('neck')]=P['NECK']
    # busto: ampiezza per riga (solo busto) per riconoscere il bordo laterale
    tor=G('torso')|G('collar'); hw={}
    for z in np.unique(zs[tor]): hw[z]=adx[tor&(zs==z)].max()
    rim=np.array([hw.get(z,0) for z in zs])
    t=tor
    part[t&(yw>=1.50)&(adx>rim-0.05)]=P['SHOULDER']
    part[t&(yw<1.50)&(adx>rim-0.036)]=P['SIDE']
    part[t&(yw>=ycol-0.012)&(adx<=0.085)]=P['COLLAR']
    part[G('collar')]=np.where(adx[G('collar')]<=0.085,P['COLLAR'],P['SHOULDER'])
    part[G('uarm')]=np.where(yw[G('uarm')]>=ysh-0.075,P['SHOULDER'],P['SLEEVE'])
    part[G('farm')]=np.where(yw[G('farm')]<ypalm+0.07,P['CUFF'],P['SLEEVE'])
    part[G('hand')]=P['GLOVE']
    part[G('leg')]=np.where(yw[G('leg')]<0.19,P['BOOT'],P['LEG'])
    part[G('foot')]=P['BOOT']
    arr=np.full((NX,NY,NZ),255,np.uint8); arr[xs,ys,zs]=part.astype(np.uint8)
    return arr
def rle(arr):
    flat=arr.transpose(2,1,0).reshape(-1)          # indice k=(z*NY+y)*NX+x
    out=bytearray(); i=0; n=len(flat)
    ch=np.flatnonzero(np.diff(flat))+1; st=np.r_[0,ch]; en=np.r_[ch,n]
    for a,b in zip(st,en):
        out.append(int(flat[a])); r=int(b-a)
        while r>=128: out.append(128|(r&127)); r>>=7
        out.append(r)
    return base64.b64encode(bytes(out)).decode()
if __name__=='__main__':
    Pz=pose.posed(); res={}
    for m,key in zip(Pz,['f','m']):                # Object_7 = femmina (più stretta), Object_71 = maschio
        xc=m['jpos']['Pelvis'][0]; arr=build(m,xc); res[key]=arr
        print(key,'cubetti',int((arr<255).sum()),'parti',sorted(set(np.unique(arr).tolist())-{255}))
    np.savez_compressed(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grids.npz'), **res)
    js='window.PILOTD = {'+','.join(f"{k}:{{nx:{NX},ny:{NY},nz:{NZ},cx:{CX},cy:{CY},c:{C},data:'{rle(res[k])}'}}" for k in ('m','f'))+'};\n'
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..','..','pilotdata.js'), 'w').write('// Corpi del pilota (maschio e femmina) a cubetti da 0,4 cm, ricavati dalle due figure con scheletro (GLB) messe in posa con le braccia lungo i fianchi.\n// Ogni cubetto ha il numero della sua parte (CharGen.P): testa/collo = pelle, il resto = zone della tuta. Generato da tools/pilot_pipeline/: non modificare a mano.\n'+js)
    print('pilotdata.js',len(js))
