import re, numpy as np
AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
def read_js(path):
    s = open(path, encoding='utf-8').read()
    m = re.search(r'window\.CARMODEL\s*=\s*\{(.*?)\}\s*;', s, re.S)
    body = m.group(1)
    W = int(re.search(r'\bW:(\d+)', body).group(1)); D = int(re.search(r'\bD:(\d+)', body).group(1)); H = int(re.search(r'\bH:(\d+)', body).group(1))
    half = int(re.search(r'\bhalf:(\d+)', body).group(1)); data = re.search(r"data:'([^']*)'", body).group(1)
    return dict(W=W, D=D, H=H, half=half, data=data, head=s[:s.index('window.CARMODEL')], tail=body)
def decode(cm):
    W, D, H, half, st = cm['W'], cm['D'], cm['H'], cm['half'], cm['data']
    g = np.zeros((W, D, H), np.uint8); p = 0; L = 0
    def rd():
        nonlocal p
        n = 0; sh = 0
        while True:
            k = AL.index(st[p]); p += 1; n |= (k & 31) << sh; sh += 5
            if k < 32: break
        return n
    while p < len(st):
        L += rd(); ln = rd(); seg = rd()
        for k in range(ln):
            l = L + k; z = l % H; r = l // H; x = r % half; y = r // half
            g[x, y, z] = seg; g[W-1-x, y, z] = seg
        L += ln
    return g
def varint(n, out):
    while True:
        b = n & 31; n >>= 5
        if n: out.append(AL[32+b])
        else: out.append(AL[b]); break
def encode(g):
    W, D, H = g.shape; half = W//2 + 1
    h = g[:half]; out = []; prev_end = 0; runs = 0
    for y in range(D):
        for x in range(half):
            col = h[x, y]; z = 0
            while z < H:
                v = col[z]
                if v == 0: z += 1; continue
                z2 = z
                while z2 < H and col[z2] == v: z2 += 1
                L = (y*half + x)*H + z
                varint(L - prev_end, out); varint(z2 - z, out); varint(int(v), out)
                prev_end = L + (z2 - z); runs += 1; z = z2
    return ''.join(out), runs
