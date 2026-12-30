s=open('render.py').read()
a=s.index('X,Y=np.meshgrid');b=s.index('n=len(cams)')
s=s[:a]+"""from concurrent.futures import ThreadPoolExecutor
def one(cam):
    f,fo,px,py,asp,R,*kk=cam;kk=kk[0] if kk else 0
    im=cv2.imread(f);h,w=im.shape[:2]
    yw=np.arctan2(R[0,2],R[2,2]);c0=int((yw+np.pi)*F);hw=int(W*.135)
    ix=np.arange(c0-hw,c0+hw)%W
    X=xs[ix].astype(np.float32)[None];Y=ys.astype(np.float32)[:,None];R=R.astype(np.float32)
    sx,cx=np.sin(X),np.cos(X)
    c=[sx*R[0,i]+Y*R[1,i]+cx*R[2,i] for i in range(3)]
    z=np.maximum(c[2],.05);xu=c[0]/z;yu=c[1]/z;ru=xu*xu+yu*yu;q=np.float32(1)
    for _ in range(3): q=1/(1+np.float32(kk)*ru*q*q)
    u=(xu*q*fo+w/2).astype(np.float32);v=(yu*q*fo+h/2).astype(np.float32)
    ok=(u>3)&(u<w-4)&(v>3)&(v<h-4)
    wi=cv2.remap(im,u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT);wi[~ok]=0
    d=(np.minimum(np.minimum(u,w-u)/w,np.minimum(v,h-v)/h)*ok).astype(np.float32)
    A=np.zeros((H,W,3),np.uint8);A[:,ix]=wi;B=np.zeros((H,W),bool);B[:,ix]=ok;C=np.zeros((H,W),np.float32);C[:,ix]=d
    return A,B,C
with ThreadPoolExecutor(6) as e: warps,masks,wts=map(list,zip(*e.map(one,cams)))
"""+s[b:]
s=s.replace("warps=[np.clip(w*gi,0,255).astype(np.uint8) for w,gi in zip(warps,g)]","warps=[cv2.merge([cv2.convertScaleAbs(w[...,k],alpha=float(gi[k])) for k in range(3)]) for w,gi in zip(warps,g)]")
open('render2.py','w').write(s)
