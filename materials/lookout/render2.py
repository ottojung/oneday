import cv2,pickle,sys,numpy as np,time
t0=time.time()
W=int(sys.argv[1]);out=sys.argv[2];pk=sys.argv[3] if len(sys.argv)>3 else 'cams.pkl'
F=W/(2*np.pi);UP=int(.72*F);DN=int(.72*F);H=UP+DN
cams=pickle.load(open(pk,'rb'))
xs=(np.arange(W)+.5)/F-np.pi;ys=(np.arange(H)+.5-UP)/F
from concurrent.futures import ThreadPoolExecutor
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
warps=[cv2.merge([cv2.convertScaleAbs(w[...,k],alpha=float(gi[k])) for k in range(3)]) for w,gi in zip(warps,g)]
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
