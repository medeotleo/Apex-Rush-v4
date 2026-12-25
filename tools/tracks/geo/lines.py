# porta la traiettoria ideale (OpenF1) dalla mezzeria vecchia alla nuova: stesso punto nel mondo, nuovo scostamento
import json,re,sys; from cmp import *; from peaks import gf
old=open('tracks_old.js').read(); SRC='/home/claude/work/clean/assets/lines/'
import shutil,os
if not os.path.exists('lines_old'): shutil.copytree(SRC,'lines_old')
for i in range(1,25):
    d=json.load(open(f'lines_old/{i}.json')); z=np.load(f'out_{i}.npz'); P,w=z['P'],z['w']; P=(P-P[0])*[1,-1]; 
    if not d.get('u'): print(i,'senza dati'); continue
    m=re.search(r"\{id:%d,(.*?)\n   pts:\[(.*?)\]"%i,old,re.S); Q=np.array(m.group(2).split(','),float).reshape(-1,2)/6.2069; wo=float(re.search(r',w:([\d.]+)',m.group(1)).group(1)); wo=13. if i==15 else wo
    Q=res(Q,1.0); Q=np.c_[gf(Q[:,0],1.5,mode='wrap'),gf(Q[:,1],1.5,mode='wrap')]; u=np.array([np.nan if v is None else v for v in d['u']],float); n=len(u); k=(np.arange(n)*len(Q)/n).astype(int); t=np.roll(Q,-2,0)-np.roll(Q,2,0); t/=np.hypot(*t.T)[:,None]
    lat=u*wo/2 if d.get('norm')=='halfwidth' else u*(wo/2-1.4); X=Q[k]+np.c_[-t[k,1],t[k,0]]*lat[:,None]          # y in giù: destra = (-ty,tx)
    # allinea la vecchia mezzeria alla nuova (rotazione, traslazione e la vecchia scala)
    A=Q[::3]; q=icp(A,P,scale=True); a,b=A,q[1]; ma,mb=a.mean(0),b.mean(0); U_,S_,Vt=np.linalg.svd((a-ma).T@(b-mb)); R=Vt.T@np.diag([1,np.linalg.det(Vt.T@U_.T)])@U_.T; sc=S_.sum()/((a-ma)**2).sum(); X=(X-ma)@R.T*sc+mb
    N=len(P); T=cKDTree(P); tp=np.roll(P,-3,0)-np.roll(P,3,0); tp/=np.hypot(*tp.T)[:,None]; out=np.full(N,np.nan); ok=~np.isnan(X[:,0]); s0=np.arange(n)*N/n
    sN=np.full(n,np.nan); L_=np.full(n,np.nan)
    for j in np.where(ok)[0]:
        c=int(s0[j]); K=np.arange(c-45,c+46)%N; dd=np.hypot(*(P[K]-X[j]).T); b=K[int(dd.argmin())]; v=X[j]-P[b]; sN[j]=b; L_[j]=v@np.array([-tp[b,1],tp[b,0]])/(w[b]/2)
    g=ok&(np.abs(L_)<1.9); m2=int(round(N/5)); acc=np.zeros(m2); cnt=np.zeros(m2)
    for b,l in zip(sN[g],np.clip(L_[g],-.95,.95)): j=int(b/N*m2)%m2; acc[j]+=l; cnt[j]+=1
    o=np.where(cnt>0,acc/np.maximum(cnt,1),np.nan); gi=np.where(cnt>0)[0]
    if len(gi)>m2*.3:
        x=np.arange(m2); f=np.interp(x,np.r_[gi-m2,gi,gi+m2],np.tile(o[gi],3)); f=gf(f,1.5,mode='wrap'); dist=np.min([np.abs((x[:,None]-gi[None]+m2//2)%m2-m2//2).min(1)],0); f[dist>8]=np.nan
    else: f=o
    d['u']=[None if np.isnan(v) else round(float(v),3) for v in f]; d['n']=m2; d['norm']='halfwidth'; d['len_m']=N; json.dump(d,open(SRC+f'{i}.json','w'),separators=(',',':')); print(i,'coperti',round(float(np.mean(~np.isnan(f))),2),'|u|>0.9:',round(float(np.nanmean(abs(f)>.9)),2),'scala',round(sc,4),'scarto',round(q[0],1))
