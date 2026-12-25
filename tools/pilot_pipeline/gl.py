import json, struct, numpy as np
def load(path):
    d=open(path,'rb').read(); L=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+L]); off=20+L+8; bin_=d[off:off+struct.unpack('<I',d[20+L:24+L])[0]]
    return j,bin_
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(j,b,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; n=NC[a['type']]; dt=CT[a['componentType']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0); cnt=a['count']; stride=bv.get('byteStride') or n*np.dtype(dt).itemsize
    if stride==n*np.dtype(dt).itemsize: arr=np.frombuffer(b,dt,cnt*n,off).reshape(cnt,n)
    else:
        arr=np.zeros((cnt,n),dt)
        for k in range(cnt): arr[k]=np.frombuffer(b,dt,n,off+k*stride)
    if a.get('normalized'): arr=arr/ {np.uint8:255,np.uint16:65535,np.int8:127,np.int16:32767}[dt]
    return arr.astype(np.float64) if dt==np.float32 or a.get('normalized') else arr
def quat_mat(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def local(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4); t=n.get('translation',[0,0,0]); r=n.get('rotation',[0,0,0,1]); s=n.get('scale',[1,1,1])
    M[:3,:3]=quat_mat(r)@np.diag(s); M[:3,3]=t; return M
def world(j):
    N=j['nodes']; par={}; 
    for i,n in enumerate(N):
        for c in n.get('children',[]): par[c]=i
    W={}
    def f(i):
        if i in W: return W[i]
        W[i]=(f(par[i]) if i in par else np.eye(4))@local(N[i]); return W[i]
    for i in range(len(N)): f(i)
    return W,par
