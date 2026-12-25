import numpy as np,sys,os
from scipy import ndimage as ndi
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','car_pipeline','hires'))
import hires_build as hb
KEY=hb.KEY; GR=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'grids.npz'))
def seg(team):
    g=GR[team];nx,ny,nz=g.shape
    xi=np.clip(np.arange(nx)-1,0,132);zi=np.arange(nz)+1;yi=np.clip(np.arange(ny),0,79)
    L=hb.LAB[np.ix_(xi,zi,yi)].transpose(0,2,1)
    part=np.where(g>0,g>>4,255);L=np.where(part==1,np.where(np.isin(L,(60,61)),L,60),L);L=np.where(part==2,np.where(np.isin(L,(72,73)),L,72),L)
    return g,part,np.where((g>0)&(part<=2),L,0).astype(np.uint8)
def first(a,ax,rev):
    b=np.flip(a,ax) if rev else a; i=b.argmax(ax); h=b.any(ax); return np.where(h,(a.shape[ax]-1-i) if rev else i,-1)
if __name__=='__main__':
    import colorsys
    from PIL import Image,ImageDraw
    P=np.array([[0,0,0]]+[[int(255*c) for c in colorsys.hsv_to_rgb(i*.381966%1,.6,.95)] for i in range(20)],np.uint8)
    g,part,S=seg('ferrari');o=S>0;S5=5
    dR=first(o,0,False);dT=first(o,1,True)
    Y,Z=np.mgrid[:79,:351];side=S[np.clip(dR,0,134),Y,Z];side=np.where(dR>=0,side,0)
    X,Z2=np.mgrid[:135,:351];top=S[X,np.clip(dT,0,78),Z2];top=np.where(dT>=0,top,0)
    def im(a,d):
        c=P[np.where(a>0,a-59,0)].astype(float);gy,gx=np.gradient(d.astype(float));c*=np.clip(1-.12*np.abs(gy)-.12*np.abs(gx),.35,1)[...,None]
        return np.kron(c,np.ones((S5,S5,1))).astype(np.uint8)
    A=np.concatenate([im(side,dR)[::-1],im(top,dT)]);I=Image.fromarray(A);D=ImageDraw.Draw(I)
    for z in range(0,351,10):
        D.line([(z*S5,0),(z*S5,A.shape[0])],fill=(255,255,255) if z%50==0 else (90,90,90)); D.text((z*S5+1,0),str(z),fill=(255,255,0))
    for y in range(0,79,10): D.line([(0,(79-y)*S5),(A.shape[1],(79-y)*S5)],fill=(90,90,90));D.text((0,(79-y)*S5-11),str(y),fill=(255,255,0))
    for x in range(0,135,10): D.line([(0,(79+x)*S5),(A.shape[1],(79+x)*S5)],fill=(90,90,90));D.text((0,(79+x)*S5),str(x-67),fill=(255,255,0))
    for i in range(20): D.text((1500,400+i*12),str(60+i),fill=tuple(int(v) for v in P[i+1]))
    I.save('/tmp/guide.png')
