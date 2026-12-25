import numpy as np, sys, os
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..'))   # cartella del gioco
from scipy import ndimage as ndi
sys.path.insert(0,os.path.join(ROOT,'tools','car_pipeline','w17'))
import carmodel_io as io
S=0.015; X0,NX=-66,133; J0,NJ=0,80; K0,NK=-160,355; CXH=66
KEY={'mercedes':'ember','redbull':'falcon','williams':'solaris','aston':'aurora','alpine':'titan','haas':'obsidian','racingbulls':'zephyr','audi':'vortex','cadillac':'orion','mclaren':'cobalt','ferrari':'mistral'}
cm=io.read_js(os.path.join(ROOT,'carmodel.js')); B=io.decode(cm)
B2=B.copy(); B2[B2==79]=0
d,ix=ndi.distance_transform_edt(B2==0,return_indices=True); NEAR=B2[ix[0],ix[1],ix[2]]
helm=(B==79)
def fill(a):
    pad=np.pad(~a,1,constant_values=True); lab,n=ndi.label(pad); out=(lab==lab[0,0,0])[1:-1,1:-1,1:-1]; return ~out
def surf(a):
    p=np.pad(a,1); ex=np.zeros_like(a)
    for ax in range(3):
        for sh in (-1,1): ex|=a&~np.roll(p,sh,ax)[1:-1,1:-1,1:-1]
    return ex
xs=np.arange(NX); ys=np.arange(NK); zs=np.arange(NJ)
xw=(xs+X0)*S; zw=(ys+K0+0.5)*S; hw=(zs+J0+0.5)*S
bx=np.clip(np.floor(xw/0.025+41.5).astype(int),0,82); by=np.clip(np.floor((zw+2.385)/0.025+1.2).astype(int),0,212); bz=np.clip(np.floor(hw/0.025).astype(int),0,47)
LAB=NEAR[np.ix_(bx,by,bz)]; HL=helm[np.ix_(bx,by,bz)]
def build(t):
    z=np.load(f'hr_{t}.npz'); c=z['cells']; w=z['wheel']
    u=fill(c)|w
    g=u.transpose(0,2,1).copy()                # (x, lunghezza, altezza)
    g=g|g[::-1]                                # simmetria: unione della metà sinistra e dello specchio
    new=HL&~g; lab=LAB.copy(); lab[new]=79; g=g|new
    gs=np.where(g,lab,0).astype(np.uint8)
    return gs
if __name__=='__main__':
    out=os.path.join(ROOT,'assets','carhi'); os.makedirs(out,exist_ok=True)
    for t in sys.argv[1:]:
        gs=build(t); data,runs=io.encode(gs)
        dec=io.decode(dict(W=NX,D=NK,H=NJ,half=NX//2+1,data=data))
        ok=bool(np.array_equal(dec>0,gs>0)) and bool(np.array_equal(dec[:CXH+1],gs[:CXH+1]))
        ex=surf(gs>0); segs=sorted(int(v) for v in np.unique(gs) if v)
        key=KEY[t]
        js=("/* assets/carhi/%s.js — auto di CUSTOM della scuderia '%s': i cubetti del suo GLB (assets/models/%s.glb) da 1,5 cm, con i pannelli (60..79) ricavati dal modello comune. Generato da tools/car_pipeline/hires. Non modificare a mano. */\n"%(key,key,t)
            +"window.CARHI = window.CARHI || {};\nwindow.CARHI.%s = {W:%d,D:%d,H:%d,vs:0.015,half:%d,n:%d,data:'%s'};\n"%(key,NX,NK,NJ,NX//2+1,int(ex.sum()),data))
        open(f'{out}/{key}.js','w',encoding='utf-8').write(js)
        print(t,key,'solidi',int((gs>0).sum()),'superficie',int(ex.sum()),'tratti',runs,'byte',len(js),'pannelli',len(segs),'round-trip',ok,flush=True)
