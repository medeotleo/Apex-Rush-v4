import numpy as np,sys,ctypes,io,json,struct,os
from scipy import ndimage as ndi
from PIL import Image,ImageDraw,ImageFont
import geo,paint
from paint import P,rgb,T,PAINT,HELM,RIM,F1
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/cars'; os.makedirs(OUT,exist_ok=True)
gr=ctypes.CDLL(os.path.abspath('greedy.so')).greedy
TW=2106; s=6; PXK=3      # si dipinge a 6 px per cubetto e si riduce a 2 px per cubetto: livrea a pixel, nitida ma dichiaratamente pixel art
HS=79*s; HT=135*s; yR,yL,yT=0,HS,2*HS; yW=yT+HT; WD=342
def text(im,txt,cx,cy,h,maxw,col,rot=0,skew=0):
    """scritta con maiuscole alte h pixel, centrata; rot in gradi antiorari"""
    if h<=0: return
    if h<=0 or not txt.strip(): return
    f=ImageFont.truetype(F1,200); bb=f.getbbox(txt); cap=f.getbbox('H'); w=bb[2]-bb[0]; k=h/(cap[3]-cap[1]); k=min(k,maxw/w) if maxw else k
    q=4; f=ImageFont.truetype(F1,max(8,int(200*k*q))); bb=f.getbbox(txt); pad=8*q; m=Image.new('L',(bb[2]-bb[0]+2*pad,bb[3]-bb[1]+2*pad),0); ImageDraw.Draw(m).text((pad-bb[0],pad-bb[1]),txt,font=f,fill=255)
    if rot: m=m.rotate(rot,expand=True,resample=Image.BICUBIC)
    m=m.resize((max(1,m.width//q),max(1,m.height//q)),Image.LANCZOS); im.paste(Image.new('RGB',m.size,tuple(int(v) for v in rgb(col))),(int(cx-m.width/2),int(cy-m.height/2)),m)
def pixelate(im):
    """riduce a pixel pieni: ogni pixel finale prende il colore pieno della tavolozza piu' vicino alla media (niente sfumature sui bordi)"""
    A=np.asarray(im); n=TW//PXK; low=np.asarray(im.resize((n,n),Image.BOX)).copy(); H=yW//PXK; px=A[:yW].reshape(-1,3); code=(px.astype(np.int64)*[65536,256,1]).sum(1); u,c=np.unique(code,return_counts=True)
    keep=u[c>len(px)*.0006]; pal=np.stack([keep>>16,(keep>>8)&255,keep&255],1).astype(float); P_=low[:H].reshape(-1,3).astype(float); w=np.array([.3,.59,.11])
    best=np.concatenate([((P_[k:k+40000,None]-pal[None])**2*w).sum(2).argmin(1) for k in range(0,len(P_),40000)]); low[:H]=pal[best].reshape(H,n,3).astype(np.uint8); return Image.fromarray(low)
TONES=np.array([.58,.78,.94,1.10,1.30])
def enrich(im,S,part,dR,dL,dT):
    """volume dipinto: 5 toni per ogni colore (ombra fredda, luce calda), giunti dei pannelli, bordi in luce, trama del carbonio. Lavora a 2 pixel per cubetto"""
    A=np.asarray(im).astype(np.float32).copy(); hs,ht=HS//PXK,HT//PXK; ny,nz=79,351; yy,zz=np.mgrid[:ny,:nz]; xx2,zz2=np.mgrid[:135,:nz]
    for y0,d,sg,left,up in ((0,dR,S[np.clip(dR,0,134),yy,zz],0,0),(hs,dL,S[np.clip(dL,0,134),yy,zz],1,0),(2*hs,dT,S[xx2,np.clip(dT,0,78),zz2],0,1)):
        ok=d>=0; dd=smoothdepth(d,1.3); d2=np.where(up,dd,np.where(left,-dd,dd)); a=d2[::-1]; o=ok[::-1]; g_=sg[::-1]
        if left: a,o,g_=a[:,::-1],o[:,::-1],g_[:,::-1]
        U=lambda v:np.repeat(np.repeat(v,2,0),2,1); D=ndi.gaussian_filter(U(a),1.8); gy,gx=np.gradient(D); G2=U(g_); ok2=U(o)
        # normale: per i fianchi la profondità cresce verso l'interno; per l'alto è l'altezza
        if up: n=np.stack([-gx,-gy,np.full_like(D,.5)],-1); L=np.array([.30,-.55,.78])
        else: n=np.stack([gx,gy,np.full_like(D,.5)],-1); L=np.array([.25,-.72,.64])
        n/=np.linalg.norm(n,axis=-1,keepdims=True); li=(n@L); occ=ndi.gaussian_filter(U(a),7)-D; li=li-(.045*np.clip(occ if up else -occ,-6,14))
        if not up: li+=np.linspace(.16,-.20,D.shape[0])[:,None]
        m=ok2&(G2>0); q=np.quantile(li[m],[.08,.30,.62,.90]); t=np.digitize(li,q); f=TONES[t]
        sp=ndi.gaussian_filter((li>np.quantile(li[m],.965)).astype(float),.8)>.5; f=np.where(sp,1.55,f)
        e=(G2!=np.roll(G2,1,0))|(G2!=np.roll(G2,1,1)); f=np.where(e&m,np.minimum(f,1)*.50,f); hl=np.roll(e,1,0)&~e&m; f=np.where(hl,f*1.22,f)
        R=A[y0:y0+D.shape[0]]; lum=R@np.array([.3,.59,.11],np.float32); dark=lum<52; Y,X=np.mgrid[:D.shape[0],:R.shape[1]]
        f=np.where(dark,1+(f-1)*1.5+np.where(((X//2+Y//2)%2)==0,.16,-.06),f); base=np.where(dark[...,None],R+9,R)
        white=lum>205; f=np.where(white,np.clip(f,.70,1.04),f); c=base*f[...,None]; w=np.clip(1-f,0,.5)[...,None]*.55; c=c*(1-w)+np.array([54,44,92],np.float32)*w*(.6+lum[...,None]/420); w2=np.clip(f-1,0,.6)[...,None]*.40; c=c*(1-w2)+np.array([255,238,205],np.float32)*w2
        A[y0:y0+D.shape[0]]=c
    return Image.fromarray(A.clip(0,255).astype(np.uint8))
def smoothdepth(d,sig=1.6):
    ok=d>=0; w=ndi.gaussian_filter(ok.astype(float),sig); f=ndi.gaussian_filter(np.where(ok,d,0).astype(float),sig)/np.maximum(w,1e-6); r=np.where(np.abs(f-d)<3,f,d); r=r.astype(float)
    if (~ok).any(): ii=ndi.distance_transform_edt(~ok,return_indices=True)[1]; r=r[tuple(ii)]
    return r
def build(team):
    g,part,S=geo.seg(team); nx,ny,nz=g.shape
    X,Y,Z=np.meshgrid(np.arange(nx),np.arange(ny),np.arange(nz),indexing='ij',sparse=True)
    wheels=(part>=3)&(part<=6); occ=S>0
    # pilota: casco dentro l'abitacolo
    hel=((X-67)/8.6)**2+((Y-52)/9.5)**2+((Z-186)/9.8)**2<=1; hel&=~occ; occ=occ|hel; S=S.copy(); S[hel]=79
    solid=geo.hb.fill(occ); air=~solid
    G=ndi.gaussian_filter(solid.astype(np.float32),1.7); GN=-np.stack(np.gradient(G),0)
    AOf=ndi.gaussian_filter((solid|wheels).astype(np.float32),4)
    paintf=PAINT[team]; img=np.zeros((TW,TW,3),np.float32)
    dR,dL,dT=geo.first(occ,0,False),geo.first(occ,0,True),geo.first(occ,1,True)
    def near(a,ok): ii=ndi.distance_transform_edt(~ok,return_indices=True)[1]; return a[tuple(ii)]
    yy,zz=np.mgrid[:ny,:nz]; xx2,zz2=np.mgrid[:nx,:nz]
    cz=(np.arange(TW)+.5)/s; bz=np.minimum(cz.astype(int),nz-1)
    for d,y0,left in ((dR,yR,0),(dL,yL,1)):
        r=np.arange(HS); cy=79-(r+.5)/s; by=np.clip(cy.astype(int),0,78); sg=near(S[np.clip(d,0,nx-1),yy,zz],d>=0); dp=smoothdepth(d)
        ZZ,YY=np.meshgrid(cz,cy); xs=ndi.map_coordinates(dp,[np.clip(YY-.5,0,78),np.clip(ZZ-.5,0,350)],order=1); p=P(ZZ,YY,xs+.5,sg[np.ix_(by,bz)],s); paintf(p); c=p.c
        img[y0:y0+HS]=c[:,::-1] if left else c
    r=np.arange(HT); cx=135-(r+.5)/s; bx=np.clip(cx.astype(int),0,134); sg=near(S[xx2,np.clip(dT,0,ny-1),zz2],dT>=0); dp=smoothdepth(dT)
    ZZ,XX=np.meshgrid(cz,cx); ys=ndi.map_coordinates(dp,[np.clip(XX-.5,0,134),np.clip(ZZ-.5,0,350)],order=1); p=P(ZZ,ys+.5,XX,sg[np.ix_(bx,bz)],s); paintf(p); img[yT:yT+HT]=p.c
    im=Image.fromarray(img.clip(0,255).astype(np.uint8)); t=T[team]
    pick=lambda c,left:(c if isinstance(c,str) else c[0] if left else c[1])
    for tx,z,y,h,mw,col in t['S']:
        text(im,tx,z*s,yR+(79-y)*s,h*s,mw*s,pick(col,0)); text(im,tx,(351-z)*s,yL+(79-y)*s,h*s,mw*s,pick(col,1))
    tz=lambda z:z*s; tx_=lambda x:yT+(67.5-x)*s                # x dal centro, + = sinistra
    if len(t['num'])>2: ImageDraw.Draw(im).rounded_rectangle([tz(271),tx_(9.5),tz(291),tx_(-9.5)],12,fill=tuple(int(v) for v in rgb(t['num'][2])))
    text(im,t['num'][0],tz(281),tx_(0),15*s,15*s,t['num'][1],rot=90); text(im,t['W'][0],tz(26.5),tx_(0),12*s,64*s,t['W'][1],rot=90)
    for tx,z,h,mw,col in t.get('N',[]): text(im,tx,tz(z),tx_(0),h*s,mw*s,col,rot=90)
    for sd in (1,-1): text(im,t['F'][0] if isinstance(t['F'][0],str) else t['F'][0][sd<0],tz(319),tx_(sd*30),7.5*s,27*s,pick(t['F'][1],sd>0),rot=90+sd*9)
    # gomma e copricerchio (disco) in basso a sinistra
    n=WD; a=(np.arange(n)+.5)/n*2-1; A,Bb=np.meshgrid(a,a); R=np.hypot(A,Bb); th=np.arctan2(Bb,A); w=np.zeros((n,n,3),np.float32)+rgb('#1b1c1f'); aa=lambda d:np.clip(d*n/2+.5,0,1)[...,None]
    def ring(r0,r1,c): 
        k=aa(np.minimum(R-r0,r1-R)); w[:]=w+(rgb(c)-w)*k
    ring(.76,.81,'#ffd21a'); w[:]=np.where(((np.abs(np.sin(th))<.33)&(R>.7)&(R<.9))[...,None],rgb('#1b1c1f'),w); ring(-1,.655,'#0d0e10'); ring(-1,.64,'#33363c'); ring(.575,.61,RIM[team])
    sp=np.abs(((th/(2*np.pi)*10)%1)-.5); w[:]=w+(rgb('#22242a')-w)*(np.clip((sp-.36)*14,0,1)*(R>.17)*(R<.56))[...,None]; ring(-1,.15,'#0f1012'); ring(-1,.1,'#c9ccd2')
    im.paste(Image.fromarray(w.clip(0,255).astype(np.uint8)),(0,yW+2))
    # ---- facce
    N=GN/(np.linalg.norm(GN,axis=0)+1e-9); up=ndi.gaussian_filter(np.where(solid,N[1],0),1.2); 
    vis=np.argwhere(occ&ndi.binary_dilation(air)); vx,vy,vz=vis.T; nn=N[:,vx,vy,vz]
    isT=(nn[1]>np.where(np.isin(S[vx,vy,vz],(62,63,66,67,68)),.82,.5)); isT|=np.isin(S[vx,vy,vz],(60,72))&(nn[1]>-.2)
    left=np.where(np.abs(nn[0])>.12,nn[0]>0,vx>67); dep=np.where(isT,np.abs(vy-dT[vx,vz]),np.where(left,np.abs(vx-dL[vy,vz]),np.abs(vx-dR[vy,vz])))
    lim=np.where(isT,3,6); cls=np.where(isT,3,np.where(left,2,1)); sw=(dep>lim)|(nn[1]<-.62)|(S[vx,vy,vz]==79)|((S[vx,vy,vz]==63)&(vz<222))
    q=P(vz+.5,vy+.5,vx+.5,S[vx,vy,vz],1.); paintf(q); col=q.c.clip(0,255); hm=S[vx,vy,vz]==79; col[hm]=rgb(HELM[team]); vis_=hm&(vz>190)&(np.abs(vy-53)<3.2); col[vis_]=rgb('#15181d'); col[hm&(np.abs(vx-67)<1.6)&~vis_]=rgb(RIM[team])
    cq=(col/12).round().astype(int); uq,inv=np.unique(cq[sw],axis=0,return_inverse=True); cls=cls.copy(); cls[sw]=4+inv.reshape(-1); dr=ImageDraw.Draw(im); per=(TW-WD-20)//12
    def swpos(i): return WD+16+(i%per)*12,yW+6+(i//per)*12
    for i,c in enumerate(uq): a0,b0=swpos(i); dr.rectangle([a0-5,b0-5,a0+6,b0+6],fill=tuple(int(v) for v in np.minimum(c*12,255)))
    kc=len(uq)+4
    dk=swpos(len(uq)); dr.rectangle([dk[0]-5,dk[1]-5,dk[0]+6,dk[1]+6],fill=(27,28,31))
    K=np.zeros(g.shape,np.int32); K[vx,vy,vz]=cls
    Vs=[];Ns=[];Us=[];Cs=[];Is=[];nv=0
    for ax in range(3):
        for sg_ in (1,-1):
            nb=np.roll(solid,-sg_,ax); F=np.where(occ&~nb,K,0)
            if ax==1 and sg_<0: F=F*(Y>7)
            a1,a2=(ax+1)%3,(ax+2)%3
            for d in range(g.shape[ax]):
                m=np.ascontiguousarray(np.take(F,d,ax) if (a1<a2) else np.take(F,d,ax).T,np.int32)       # righe=a1, colonne=a2
                if not m.any(): continue
                o=np.zeros(m.size*5,np.int32); n=gr(m.ctypes.data_as(ctypes.c_void_p),m.shape[1],m.shape[0],10,o.ctypes.data_as(ctypes.c_void_p)); o=o[:n*5].reshape(n,5)
                c=np.zeros((n,4,3),np.float32); c[:,:,ax]=d+(sg_>0)
                u2=np.stack([o[:,0],o[:,0]+o[:,2],o[:,0]+o[:,2],o[:,0]],1); u1=np.stack([o[:,1],o[:,1],o[:,1]+o[:,3],o[:,1]+o[:,3]],1); c[:,:,a1]=u1; c[:,:,a2]=u2
                k=np.repeat(o[:,4:5],4,1); of=np.zeros(3); of[ax]=.6*sg_
                Vs.append(c.reshape(-1,3)); Cs.append(np.stack([k.ravel(),np.full(k.size,ax*2+(sg_<0))],1)); Ns.append(np.tile(of,(n*4,1)))
                idx=np.arange(n*4).reshape(n,4)+nv; idx=idx if sg_<0 else idx[:,::-1]; Is.append(idx[:,[0,1,2,0,2,3]].ravel()); nv+=n*4
    V=np.concatenate(Vs); C=np.concatenate(Cs); O=np.concatenate(Ns); I=np.concatenate(Is)
    key=np.concatenate([V.astype(np.int64),C],1); kk=((((key[:,0]*400+key[:,1])*400+key[:,2])*2000+key[:,3])*8+key[:,4]); _,fi,iv=np.unique(kk,return_index=True,return_inverse=True); V,C,O=V[fi],C[fi],O[fi]; I=iv.reshape(-1)[I]
    pt=(V+O-.5).T; n_=np.stack([ndi.map_coordinates(GN[i],pt,order=1,mode='nearest') for i in range(3)],1); fn=O/.6; ln=np.linalg.norm(n_,axis=1,keepdims=True); n_=np.where(ln>.02,n_/np.maximum(ln,1e-6),fn); n_=n_+fn*.9; bad=(n_*fn).sum(1)<-.15; n_[bad]=fn[bad]; n_/=np.linalg.norm(n_,axis=1,keepdims=True)
    ao=np.clip(1.28-1.05*ndi.map_coordinates(AOf,(V+n_*3-.5).T,order=1,mode='nearest'),.42,1)
    k=C[:,0]; uv=np.zeros((len(V),2)); z,y,x=V[:,2],V[:,1],V[:,0]
    for c_,u_,v_ in ((1,z*s,yR+(79-y)*s),(2,(351-z)*s,yL+(79-y)*s),(3,z*s,yT+(135-x)*s)): m=k==c_; uv[m]=np.stack([u_,v_],1)[m]
    m=k>=4; sp_=np.array([swpos(i) for i in range(len(uq)+1)]); uv[m]=sp_[k[m]-4]+.5
    uv=np.clip(uv,.5,TW-.5)/TW
    # ruote
    def wheel(w,R_=24,seg=56):
        pr=[(-w/2,.60,0),(-w/2-.3,.62,0),(-w/2,.68,0),(-w/2+.4,.88,0),(-w/2+2.2,.985,0),(-w/2+4,1,1),(w/2-4,1,1),(w/2-2.2,.985,0),(w/2-.4,.88,0),(w/2,.68,0),(w/2+.3,.62,0),(w/2,.60,0)]
        vs=[];ns=[];us=[];ix=[]
        A=np.arange(seg+1)/seg*2*np.pi; pp=np.array([(a,b*R_) for a,b,_ in pr]); tg=np.gradient(pp,axis=0); nr=np.stack([-tg[:,1],tg[:,0]],1); nr/=np.linalg.norm(nr,axis=1,keepdims=True)
        def uvd(r,a): return (np.stack([(np.cos(a)*r*.985+1)/2*WD,(np.sin(a)*r*.985+1)/2*WD+yW+2],-1)+0)/TW
        for j,(a,b,tr) in enumerate(pr):
            vs.append(np.stack([np.full(seg+1,a),np.cos(A)*b*R_,np.sin(A)*b*R_],1)); ns.append(np.stack([np.full(seg+1,nr[j,0]),np.cos(A)*nr[j,1],np.sin(A)*nr[j,1]],1)); us.append(uvd(np.full(seg+1,min(b,.97)),A))
        for j in range(len(pr)-1):
            for i in range(seg): a=j*(seg+1)+i; b=a+seg+1; ix+=[a,b,a+1,a+1,b,b+1]
        for sd in (-1,1):                                    # copricerchio leggermente concavo
            b0=len(pr)*(seg+1)+(0 if sd<0 else 2*(seg+1)); dish=sd*(w/2-2.2)
            for rr,xx in ((.0,dish),(.61,sd*(w/2-.4))): vs.append(np.stack([np.full(seg+1,xx),np.cos(A)*rr*R_,np.sin(A)*rr*R_],1)); ns.append(np.tile([sd*.98,0,0],(seg+1,1))+np.stack([0*A,-np.cos(A)*.2*(rr>0),-np.sin(A)*.2*(rr>0)],1)); us.append(uvd(np.full(seg+1,rr),A))
            for i in range(seg): a=b0+i; b=a+seg+1; ix+=[a,b,b+1] if sd<0 else [a,b+1,b]
        return np.concatenate(vs),np.concatenate(ns),np.concatenate(us),np.array(ix)
    pos=(V-np.array([67.5,0,159])); geoms=[('body',pos,n_,uv,ao,I,None)]
    for nm,wx,wz,w in (('wheel_FL',.8074,1.695,23.5),('wheel_FR',-.8074,1.695,23.5),('wheel_RL',.7732,-1.71,27.5),('wheel_RR',-.7732,-1.71,27.5)): a,b,c,d=wheel(w); geoms.append((nm,a,b,c,np.ones(len(a)),d,(wx,.36,wz)))
    # orientamento triangoli: concorde con le normali
    buf=b'';bv=[];acc=[];mesh=[];nodes=[]
    def add(arr,ct,ty,norm=False,tgt=34962,mm=False):
        nonlocal buf
        while len(buf)%4: buf+=b'\0'
        b=arr.tobytes(); v=dict(buffer=0,byteOffset=len(buf),byteLength=len(b),target=tgt)
        if arr.ndim>1 and arr.shape[1]*arr.itemsize%4==0 and tgt==34962: v['byteStride']=arr.shape[1]*arr.itemsize
        buf+=b; bv.append(v); a=dict(bufferView=len(bv)-1,componentType=ct,count=len(arr),type=ty)
        if norm: a['normalized']=True
        if mm: a['min']=arr[:,:3].min(0).tolist(); a['max']=arr[:,:3].max(0).tolist()
        acc.append(a); return len(acc)-1
    for nm,ps,nr,uvs,ao_,ix,tr in geoms:
        t3=ps[ix.reshape(-1,3)]; fn3=np.cross(t3[:,1]-t3[:,0],t3[:,2]-t3[:,0]); fl=(fn3*nr[ix.reshape(-1,3)].sum(1)).sum(1)<0
        if nm=='body': print(team,'triangoli rovesci',int(fl.sum()),'/',len(fl))
        ix=ix.reshape(-1,3).copy(); ix[fl]=ix[fl][:,::-1]
        p2=np.zeros((len(ps),4),np.int16); p2[:,:3]=np.round(ps*2) if nm=='body' else np.round(ps*100)
        n2=np.zeros((len(ps),4),np.int8); n2[:,:3]=np.round(nr/np.linalg.norm(nr,axis=1,keepdims=True)*127); u2=np.round(uvs*65535).astype(np.uint16); c2=np.full((len(ps),4),255,np.uint8); c2[:,:3]=np.round(ao_*255)[:,None]
        a=dict(POSITION=add(p2,5122,'VEC3',mm=True),NORMAL=add(n2,5120,'VEC3',True),TEXCOORD_0=add(u2,5123,'VEC2',True),COLOR_0=add(c2,5121,'VEC4',True))
        mesh.append(dict(name=nm,primitives=[dict(attributes=a,indices=add(ix.astype(np.uint32).reshape(-1),5125,'SCALAR',tgt=34963),material=0 if nm=='body' else 1)])); sc=.0075 if nm=='body' else .00015
        nd=dict(name=nm,mesh=len(mesh)-1,scale=[sc]*3); 
        if tr: nd['translation']=list(tr)
        nodes.append(nd)
    im=pixelate(im); im.save(f'{OUT}/{team}_flat.png'); im=enrich(im,S,part,dR,dL,dT)
    pal=im.quantize(255,method=Image.MEDIANCUT,dither=0); b_=io.BytesIO(); pal.save(b_,'PNG'); png=b_.getvalue()
    while len(buf)%4: buf+=b'\0'
    bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(png))); buf+=png
    while len(buf)%4: buf+=b'\0'
    j=dict(asset=dict(version='2.0',generator='Apex Rush liveries'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='F1_2026_'+team,children=list(range(1,len(nodes)+1)))]+nodes,meshes=mesh,accessors=acc,bufferViews=bv,buffers=[dict(byteLength=len(buf))],
      materials=[dict(name='voxel_paint',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.5)),dict(name='tyre',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.7))],textures=[dict(source=0,sampler=0)],samplers=[dict(magFilter=9728,minFilter=9987,wrapS=33071,wrapT=33071)],images=[dict(bufferView=len(bv)-1,mimeType='image/png')])
    js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); glb=struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+buf
    open(f'{OUT}/{team}.glb','wb').write(glb); im.save(f'{OUT}/{team}.png'); print(team,'vertici',len(V),'tri',len(I)//3,'png',len(png)//1024,'glb KB',len(glb)//1024,'colori',len(uq),flush=True)
def extras(team):
    import base64
    from PIL import ImageFilter
    im=Image.open(f'{OUT}/{team}.png').convert('RGB').resize((TW,TW),Image.NEAREST); key=geo.KEY[team]
    cut=lambda y,h,n:im.crop((0,y,TW,y+h)).resize((351,n),Image.BOX)
    A=np.concatenate([np.asarray(cut(yR,HS,79)),np.asarray(cut(yL,HS,79)),np.asarray(cut(yT,HT,135))]); q=Image.fromarray(A).quantize(200,method=Image.MEDIANCUT,dither=0); pal=np.array(q.getpalette()[:200*3]).reshape(-1,3); a=np.asarray(q).ravel(); np.save(f'{OUT}/{team}_map.npy',A)
    st=np.r_[0,np.nonzero(np.diff(a))[0]+1]; ln=np.diff(np.r_[st,len(a)]); b=bytearray()
    for v,l in zip(a[st],ln):
        l=int(l)
        while l>0: k=min(l,255); b+=bytes((int(v),k)); l-=k
    open(f'{CARHI}/{key}_liv.js','w').write("/* livrea di '%s' a risoluzione di cubetto (fianco destro, fianco sinistro, dall'alto): generata da tools/livery/build.py */\n(window.CARLIV = window.CARLIV || {}).%s = {W:351,HS:79,HT:135,pal:%s,d:'%s'};\n"%(key,key,json.dumps([int(v) for v in pal.ravel()],separators=(',',':')),base64.b64encode(bytes(b)).decode()))
    # griglia di CUSTOM: ruote comprese, meta' sinistra specchiata
    g,part,S=geo.seg(team); hb=geo.hb; X,Y,Z=np.meshgrid(np.arange(135),np.arange(79),np.arange(351),indexing='ij',sparse=True); hel=((X-67)/8.6)**2+((Y-52)/9.5)**2+((Z-186)/9.8)**2<=1; hel&=~(g>0)
    G=np.zeros((133,355,80),bool); G[:,1:352,:79]=(g>0)[1:134].transpose(0,2,1); H=np.zeros_like(G); H[:,1:352,:79]=hel[1:134].transpose(0,2,1)
    LB=hb.LAB.copy(); fw=np.zeros_like(G); fw[:,1:352,:79]=(part==1)[1:134].transpose(0,2,1); rw=np.zeros_like(G); rw[:,1:352,:79]=(part==2)[1:134].transpose(0,2,1); wh=np.zeros_like(G); wh[:,1:352,:79]=((part>=3)&(part<=6))[1:134].transpose(0,2,1)
    LB=np.where(fw&~np.isin(LB,(60,61)),60,LB); LB=np.where(rw&~np.isin(LB,(72,73)),72,LB); zz=np.arange(355)[None,:,None]; LB=np.where((LB==63)&(zz>=223),62,LB); LB=np.where(np.isin(LB,(76,77,78))&~wh,np.where(zz>150,74,75),LB)
    yy=np.arange(80)[None,None,:]; xx=np.arange(133)[:,None,None]
    for zc in (273,46): r=np.hypot(zz-zc,yy-23.5); m=wh&(np.abs(zz-zc)<30); LB=np.where(m,np.where(r<15.5,78,76 if zc>150 else 77),LB)
    LB=np.where(H,79,LB); G|=H; G[67:]=G[:66][::-1]; LB[67:]=LB[:66][::-1]; Fz=hb.fill(G); gs=np.where(Fz,LB,0).astype(np.uint8); data,runs=hb.io.encode(gs); ex=hb.surf(gs>0)
    open(f'{CARHI}/{key}.js','w').write("/* assets/carhi/%s.js: auto di CUSTOM (cubetti da 1,5 cm, pannelli 60..79). Generato da tools/livery/build.py. Non modificare a mano. */\nwindow.CARHI = window.CARHI || {};\nwindow.CARHI.%s = {W:133,D:355,H:80,vs:0.015,half:67,n:%d,data:'%s'};\n"%(key,key,int(ex.sum()),data))
    # sprite della gara (dall'alto, muso a destra) a 221 px con ombre
    top=im.crop((0,yT,TW,yT+HT)); occ=(g>0)|hel; d=geo.first(occ,1,True); ok=d>=0; k=4; UP=lambda a:np.kron(a,np.ones((k,k))); c=np.asarray(top.resize((351*k,135*k),Image.BOX)).astype(float)
    d2=d[::-1].astype(float); gy,gx=np.gradient(ndi.gaussian_filter(d2,.8)); shd=np.clip(1+.10*gy-.05*gx,.55,1.25); shd*=np.clip(.72+d2/79*.45,.7,1.1); wt=np.isin(np.where(ok,part[np.arange(135)[:,None],np.clip(d,0,78),np.arange(351)[None]],0),(3,4,5,6))[::-1]&ok[::-1]
    c=np.where(UP(wt)[...,None]>0,rgb('#1c1d20'),c); hh=(np.where(ok,hel[np.arange(135)[:,None],np.clip(d,0,78),np.arange(351)[None]],False))[::-1]; c=np.where(UP(hh)[...,None]>0,rgb(HELM[team]),c)
    c=(c*UP(shd)[...,None]).clip(0,255); al=UP(ok[::-1])*255; sp=Image.fromarray(np.dstack([c,al]).astype(np.uint8),'RGBA')
    pm=np.asarray(sp).astype(float); pm[...,:3]*=pm[...,3:]/255; ch=[Image.fromarray(pm[...,i].astype(np.float32)).resize((221,83),Image.BOX) for i in range(4)]; o=np.stack([np.asarray(x) for x in ch],-1); o[...,:3]=o[...,:3]/np.maximum(o[...,3:],1)*255; Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBA').save(f'{SPR}/{key}.png')
    print(key,'extra ok',int(ex.sum()),flush=True)
CARHI=os.environ.get('CARHI_OUT','/tmp/cars/carhi'); SPR=os.environ.get('SPRITE_OUT','/tmp/cars/spr'); os.makedirs(CARHI,exist_ok=True); os.makedirs(SPR,exist_ok=True)
if __name__=='__main__':
    for t in (sys.argv[2:] or list(PAINT)): build(t); extras(t)
