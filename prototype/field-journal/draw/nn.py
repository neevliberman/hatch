import sys; from norm import norm
P={l.split()[0]:l.split()[1:] for l in open('picks.txt')}
import os
for n in sys.argv[1:]:
    if os.path.exists(f'npz/{n}.npz'): os.rename(f'npz/{n}.npz',f'npz/{n}.old')
    p=P[n]; z=norm(n,p[0],int(p[1]),[float(q) for q in p[2].split(',')] if len(p)>2 else None); print(n,z['c'].shape,float(z['scale']))
