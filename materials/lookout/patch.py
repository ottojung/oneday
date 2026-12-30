s=open('render.py').read()
a=s.index('gc=cv2');b=s.index('fin=[]')
s=s[:a]+"""import os
SEAM=os.environ.get('SEAM','dp')
if SEAM=='vor': res=[((lab==i)&(sm[i]>0)).astype(np.uint8)*255 for i in range(n)]
else:
    m0=[m.copy() for m in sm]
    res=cv2.detail_DpSeamFinder('COLOR_GRAD').find([x.astype(np.uint8) for x in si],[(0,0)]*n,m0);res=[r.get() if hasattr(r,'get') else r for r in res]
print('seam',time.time()-t0,flush=True)
"""+s[b:]
open('render.py','w').write(s)
