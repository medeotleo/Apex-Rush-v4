import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gl, numpy as np
def posed():
    j,b=gl.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figs.glb')); W,par=gl.world(j); N=j['nodes']; out=[]
    for ni,n in enumerate(N):
        if 'mesh' not in n: continue
        s=j['skins'][n['skin']]; joints=s['joints']; ibm=gl.acc(j,b,s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
        p=j['meshes'][n['mesh']]['primitives'][0]; a=p['attributes']
        v=gl.acc(j,b,a['POSITION']); jt=gl.acc(j,b,a['JOINTS_0']).astype(int); wt=gl.acc(j,b,a['WEIGHTS_0']); idx=gl.acc(j,b,p['indices']).reshape(-1,3)
        M=np.array([W[jn]@ibm[k] for k,jn in enumerate(joints)])           # (nj,4,4) matrice di posa del giunto
        vh=np.c_[v,np.ones(len(v))]; out_v=np.zeros((len(v),3))
        for c in range(4):
            out_v+=wt[:,c:c+1]*np.einsum('nij,nj->ni',M[jt[:,c]],vh)[:,:3]
        names=[N[jn]['name'].rsplit('_',1)[0] for jn in joints]
        jpos={nm:W[jn][:3,3].copy() for nm,jn in zip(names,joints)}
        out.append(dict(name=n['name'],v=out_v,v0=v,f=idx,jt=jt,wt=wt,names=names,jpos=jpos,bind=M))
    return out
if __name__=='__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    P=posed(); fig,ax=plt.subplots(2,3,figsize=(15,10))
    for k,m in enumerate(P):
        v=m['v']; print(m['name'],np.round(v.min(0),3),np.round(v.max(0),3))
        for c,(a,b_) in enumerate([(0,1),(2,1),(0,2)]):
            ax[k][c].triplot(v[:,a],v[:,b_],m['f'],lw=0.2); ax[k][c].set_aspect('equal')
    plt.savefig('posed.png',dpi=70)
