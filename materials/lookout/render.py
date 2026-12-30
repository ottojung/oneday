import cv2,pickle,sys,numpy as np,time
t0=time.time()
W=int(sys.argv[1]);out=sys.argv[2];pk=sys.argv[3] if len(sys.argv)>3 else 'cams.pkl'
F=W/(2*np.pi);UP=int(.72*F);DN=int(.72*F);H=UP+DN
cams=pickle.load(open(pk,'rb'))
xs=(np.arange(W)+.5)/F-np.pi;ys=(np.arange(H)+.5-UP)/F
X,Y=np.meshgrid(xs,ys);D=np.stack([np.sin(X),Y,np.cos(X)],-1).astype(np.float32)
warps=[];masks=[];wts=[]
for f,fo,px,py,asp,R,*kk in cams:
    im=cv2.imread(f);h,w=im.shape[:2]
    c=D@R.astype(np.float32)
    z=np.where(c[...,2]>.05,c[...,2],np.nan)
    kk=kk[0] if kk else 0
    xu=c[...,0]/z;yu=c[...,1]/z;ru=xu*xu+yu*yu;q=1.0
    for _ in range(4): q=1/(1+kk*ru*q*q)
    u=(xu*q*fo+w/2).astype(np.float32);v=(yu*q*fo+h/2).astype(np.float32)
    ok=np.isfinite(u)&(u>3)&(u<w-4)&(v>3)&(v<h-4)
    u=np.where(ok,u,-9).astype(np.float32);v=np.where(ok,v,-9).astype(np.float32)
    wi=cv2.remap(im,u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    d=np.minimum(np.minimum(u,w-u)/w,np.minimum(v,h-v)/h)*ok
    warps.append(wi);masks.append(ok);wts.append(d.astype(np.float32))
n=len(cams)
# gain compensation per channel, log-domain least squares
S=8;sm=[w[::S,::S].astype(np.float32) for w in warps];ms=[m[::S,::S] for m in masks]
g=np.ones((n,3));GR=np.zeros_like(ms[0]);GR[int((UP-.04*F)/S):]=True
for ch in range(3):
    A=[];b=[]
    for i in range(n):
        A.append(np.eye(n)[i]*2);b.append(0)
        for j in range(i):
            o=ms[i]&ms[j]&GR
            if o.sum()<150: continue
            a=np.median(sm[i][...,ch][o])+1;bb=np.median(sm[j][...,ch][o])+1
            r=np.zeros(n);r[i]=1;r[j]=-1;k=min(12,o.sum()**.5/4);A.append(r*k);b.append(k*np.log(bb/a))
    g[:,ch]=np.exp(np.linalg.lstsq(np.array(A),np.array(b),rcond=None)[0])
warps=[np.clip(w*gi,0,255).astype(np.uint8) for w,gi in zip(warps,g)]
# choose sources, seams through agreeing pixels
cv2.setNumThreads(16)
s=max(1,W//1024)
si=[cv2.resize(w,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA).astype(np.float32) for w in warps]
sm=[(cv2.resize(d,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_NEAREST)>.02).astype(np.uint8)*255 for d in wts]
lab=np.argmax(np.stack([cv2.resize(d,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_NEAREST) for d in wts]),0)
print("warp",time.time()-t0,flush=True)
import os
SEAM=os.environ.get('SEAM','dp')
if SEAM=='vor': res=[((lab==i)&(sm[i]>0)).astype(np.uint8)*255 for i in range(n)]
else:
    m0=[m.copy() for m in sm]
    res=cv2.detail_DpSeamFinder('COLOR_GRAD').find([x.astype(np.uint8) for x in si],[(0,0)]*n,m0);res=[r.get() if hasattr(r,'get') else r for r in res]
print('seam',time.time()-t0,flush=True)
fin=[]
for r,m in zip(res,masks):
    q=cv2.resize(cv2.dilate(r,np.ones((3,3),np.uint8)),(W,H),interpolation=cv2.INTER_LINEAR);fin.append(((q>127)&m).astype(np.uint8)*255)
P=512 if W>4000 else 256
bl=cv2.detail_MultiBandBlender(0,7);bl.prepare((0,0,W+2*P,H))
for w,m in zip(warps,fin):
    pw=np.concatenate([w[:,-P:],w,w[:,:P]],1);pm=np.concatenate([m[:,-P:],m,m[:,:P]],1)
    bl.feed(pw.astype(np.int16),pm,(0,0))
r,m=bl.blend(None,None);r=np.clip(r,0,255).astype(np.uint8)[:,P:-P];m=m[:,P:-P]
print(np.round(g[:,1],2));cv2.imwrite(out+'.png',r);cv2.imwrite(out+'_mask.png',m)
cv2.imwrite(out+'_s.jpg',cv2.resize(r,(2000,int(2000*H/W)),interpolation=cv2.INTER_AREA))
print('rendered',r.shape,time.time()-t0)
