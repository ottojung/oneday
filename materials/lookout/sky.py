import cv2,numpy as np
W,H=3072,512;F=W/(2*np.pi);rng=np.random.default_rng(11)
# wall(...) spans tan(el) from -8/130 to 82/130
te=np.linspace(82/130,-8/130,H);el=np.clip(te/.6,0,1)
st=[(0,(.70,.85,.99)),(.13,(.80,.88,.95)),(.38,(.93,.80,.62)),(1,(.87,.60,.38))]
S=np.stack([np.interp(el,[a for a,_ in st],[b[i] for _,b in st]) for i in range(3)],-1)[:,None].repeat(W,1).astype(np.float32)
A=np.zeros((H,W),np.float32);sh=np.zeros_like(A);yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def dx(c):return (xx-c+W/2)%W-W/2
for i in range(11):
    cx=(i+.5+rng.uniform(-.3,.3))*W/11;cy=rng.uniform(150,370);s=rng.uniform(.6,1.25)*(1.1-(cy-150)/420)
    for j in range(15):
        x=cx+rng.normal(0,62*s);r=rng.uniform(16,40)*s*(1-min(.6,abs(x-cx)/(190*s)));y=cy-rng.uniform(0,.8)*r
        d=np.sqrt(dx(x)**2+((yy-y)*1.35)**2);q=np.clip((r-d)/5+.5,0,1)*(yy<cy+3*np.sin(dx(cx)/17));A=np.maximum(A,q);sh=np.maximum(sh,q*np.clip((yy-y+r*.2)/r,0,1))
c=np.array([.93,.975,1.],np.float32)[None,None]*(1-sh[...,None])+np.array([.88,.84,.90],np.float32)[None,None]*sh[...,None]
S=S*(1-A[...,None]*.93)+c*A[...,None]*.93
cv2.imwrite('sky_in.png',(np.clip(S,0,1)*255).astype(np.uint8))
