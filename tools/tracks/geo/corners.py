import numpy as np,json
from scipy.signal import find_peaks
from scipy.ndimage import gaussian_filter1d as g1
N=json.load(open('names.json'))
for i in range(1,25):
    z=np.load(f'out_{i}.npz');P=z['P'];t=np.unwrap(np.arctan2(*(np.roll(P,-1,0)-np.roll(P,1,0)).T[::-1])) if 0 else None
    d=np.roll(P,-3,0)-np.roll(P,3,0);a=np.arctan2(d[:,1],d[:,0]);da=np.angle(np.exp(1j*(np.roll(a,-1)-np.roll(a,1))))/2;k=g1(da,7,mode='wrap')
    out=[]
    for sg in (1,-1):
        pk,_=find_peaks(np.r_[k*sg,k[:60]*sg],height=1/260,distance=18,prominence=1/420)
        out+=[(int(p%len(P)),'S' if sg>0 else 'D',int(1/abs(k[p%len(P)]))) for p in pk]
    out=sorted(set(out)); print(i,N[str(i)],len(P),' '.join(f'{s}{d}{r}' for s,d,r in out))
