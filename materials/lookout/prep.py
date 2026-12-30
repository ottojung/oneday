import cv2,numpy as np,sys
src,out=sys.argv[1:3]
im=cv2.imread(src+'.png');mk=cv2.imread(src+'_mask.png',0)>127
H,W=im.shape[:2];F=W/(2*np.pi);UP=int(.72*F)
mk=cv2.erode(mk.astype(np.uint8),np.ones((5,5)))>0
# --- sky by grabcut at small scale, wrapped
k=W/2048;sm=cv2.resize(im,(2048,int(H/k)),interpolation=cv2.INTER_AREA);m2=cv2.resize(mk.astype(np.uint8),(2048,sm.shape[0]),interpolation=cv2.INTER_NEAREST)>0
f=F/k;hz=int(UP/k);lum=cv2.cvtColor(sm,cv2.COLOR_BGR2GRAY)
g=cv2.magnitude(cv2.Sobel(lum,cv2.CV_32F,1,0),cv2.Sobel(lum,cv2.CV_32F,0,1));g=cv2.blur(g,(5,5))
gc=np.full(lum.shape,cv2.GC_PR_FGD,np.uint8);gc[(lum>135)&(g<28)]=cv2.GC_PR_BGD;gc[:int(hz-.30*f)][lum[:int(hz-.30*f)]>100]=cv2.GC_BGD;gc[int(hz+.012*f):]=cv2.GC_FGD;gc[~m2&(np.arange(len(lum))[:,None]<hz)]=cv2.GC_BGD
use=np.where(m2[...,None],sm,255);y1=int(hz+.1*f)
a=gc[:y1].copy();cv2.grabCut(use[:y1].astype(np.uint8),a,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
sky=np.zeros(lum.shape,np.uint8);sky[:y1]=((a==0)|(a==2))
n,l,st,_=cv2.connectedComponentsWithStats(sky,connectivity=4);top=set(np.unique(l[0]))-{0};sky=np.isin(l,list(top)).astype(np.uint8)
inv=1-sky;n,l,st,_=cv2.connectedComponentsWithStats(inv);
for i in range(1,n):
    if st[i,4]<60: sky[l==i]=1
skyF=cv2.GaussianBlur(cv2.resize(sky*255,(W,H),interpolation=cv2.INTER_CUBIC),(0,0),1.2*k/2).astype(np.float32)/255;skyF=np.clip((skyF-.35)/.4,0,1)
# --- fill missing ground from below by nearest valid row reflect
miss=(~mk)&(skyF<.5);x=im.copy()
for c in range(W):
    v=np.where(mk[:,c])[0];b=v.max()
    if b<H-1:
        r=np.arange(b+1,H);x[r,c]=im[np.clip(2*b-r,0,H-1),c]
gap=((~mk)&(np.arange(H)[:,None]>UP)&(np.arange(H)[:,None]<UP+.5*F))
x[gap]=cv2.blur(x,(41,41))[gap]
# --- even out light: lift shadows, tame glare
lab=cv2.cvtColor(x.astype(np.float32)/255,cv2.COLOR_BGR2Lab);L=lab[...,0]
w=(1-skyF);s=.10*F
base=cv2.GaussianBlur(L*w,(0,0),s)/(cv2.GaussianBlur(w,(0,0),s)+1e-3)
d=L-base;sd=np.sqrt(cv2.GaussianBlur(d*d*w,(0,0),s*1.5)/(cv2.GaussianBlur(w,(0,0),s*1.5)+1e-3))
d*=np.clip(17/(sd+1e-3),.8,1.7)
L2=np.clip((base*.25+54*.75)+d,6,97)
for i,(amt,tgt) in enumerate([(1.45,1.5),(1.45,4)],1):
    c=lab[...,i];mb=cv2.GaussianBlur(c*w,(0,0),s*2)/(cv2.GaussianBlur(w,(0,0),s*2)+1e-3)
    lab[...,i]=(c-mb*.6)*amt+tgt*.5
lab[...,0]=L2
o=cv2.cvtColor(lab,cv2.COLOR_Lab2BGR)
# --- painted sky: winter afternoon, warm by the horizon
el=np.clip((UP-np.arange(H))/(.66*F),0,1)[:,None];st=[(0,(.72,.87,.99)),(.22,(.86,.88,.90)),(.55,(.93,.76,.58)),(1,(.86,.58,.36))]
S=np.stack([np.interp(el[:,0],[a for a,_ in st],[b[i] for _,b in st]) for i in range(3)],-1)[:,None,:].repeat(W,1).astype(np.float32)
# haze on the far horizon
o=np.clip(o,0,1)*(1-skyF[...,None])+S*skyF[...,None]
cv2.imwrite(out+'.png',np.clip(o*255,0,255).astype(np.uint8));cv2.imwrite(out+'_sky.png',(skyF*255).astype(np.uint8))
cv2.imwrite(out+'_s.jpg',cv2.resize(o*255,(2000,int(2000*H/W)),interpolation=cv2.INTER_AREA))
