import cv2,numpy as np
rng=np.random.default_rng(11)
W,H=1672,941
def noise(w,h,sx,sy):
    n=rng.random((max(2,h//sy)+2,max(2,w//sx)+2)).astype(np.float32)
    return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
t=np.zeros((H,W),np.float32); y=0
while y<H:
    h=int(rng.integers(150,215)); hh=min(h,H-y)
    yy,xx=np.mgrid[0:hh,0:W].astype(np.float32)
    warp=(noise(W,hh,420,90)-.5)*70+(noise(W,hh,120,45)-.5)*14
    v=yy+warp+rng.random()*100
    ring=.5+.5*np.sin(v/rng.uniform(5.5,8)+noise(W,hh,600,30)*9)
    grain=(.42+.20*ring**3+(noise(W,hh,260,3)-.5)*.30+(noise(W,hh,40,2)-.5)*.14+(noise(W,hh,500,70)-.5)*.34)
    # soft rounded edges and a dark seam between boards
    edge=np.minimum(yy,hh-1-yy)
    grain*=np.clip(edge/7+.25,0,1); grain+=np.where((yy>2)&(yy<6),.10,0)
    t[y:y+hh]=grain+rng.uniform(-.05,.05); y+=h
t=np.clip(t,0,1)
# dusky rosewood with a warm rose-gold sheen (BGR)
out=np.stack([np.interp(t,[0,.25,.55,1],c) for c in ([14,24,36,70],[8,17,31,78],[20,48,82,156])],axis=-1)
yy,xx=np.mgrid[0:H,0:W]; glow=np.exp(-1.6*(((xx-760)/900.0)**2+((yy-400)/620.0)**2))[...,None]
out=out*(.80+.36*glow)+np.array([12,30,58])*glow*.55
out=np.clip(out+rng.normal(0,1.6,(H,W,1)),0,255).astype(np.uint8)
cv2.imwrite('plain.png',out); cv2.imwrite('/tmp/jackie-dev/public/scenes/desk.webp',out,[cv2.IMWRITE_WEBP_QUALITY,90])
