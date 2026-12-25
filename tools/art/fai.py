import sys, importlib; from paint import *
def main(n):
    import kit, scene1
    M = [scene1]
    for q in ('scene2',):
        try: M.append(importlib.import_module(q))
        except ModuleNotFoundError: pass
    for k in n:
        for m in M:
            f = getattr(m, k, None)
            if f: vista(); salva(f(), k); break
        else: print('manca', k)
main(sys.argv[1:])
