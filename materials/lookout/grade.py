import cv2,numpy as np
p=cv2.imread('city_out.png');b=cv2.imread('city_in.png');k=1.536;mask=cv2.imread('mask_full.png')
# paint over a causeway that does not exist
poly=np.array([(372,160),(640,166),(712,172),(704,184),(668,188),(650,200),(610,212),(560,210),(372,206)],float)*k;poly[:,0]+=3072
M=np.zeros(p.shape[:2],np.uint8);cv2.fillPoly(M,[poly.astype(np.int32)],255)
dy=int(40*k);src=np.roll(p,-dy,0);x,y,w,h=cv2.boundingRect(M);p=cv2.seamlessClone(src,p,M,(x+w//2,y+h//2),cv2.NORMAL_CLONE)
L=lambda i:cv2.cvtColor(i.astype(np.float32)/255,cv2.COLOR_BGR2Lab)
P,B=L(p),L(b);bs=cv2.GaussianBlur(B,(0,0),2.2);ps=cv2.GaussianBlur(P,(0,0),2.2)
wa=(mask[...,1:2]/255.);land=1-wa
ch=np.linalg.norm(bs[...,1:],axis=2,keepdims=True);w=np.clip((ch-16)/26,0,1)*.8*land+.12*land
P[...,1:]=P[...,1:]*1.22+(bs[...,1:]*1.1-ps[...,1:]*1.1)*w
P[...,0:1]=np.clip(100*(P[...,0:1]/100)**.86*1.02,0,99)
P[...,2:3]-=2.5*wa;P[...,0:1]+=3*wa
o=np.clip(cv2.cvtColor(P.astype(np.float32),cv2.COLOR_Lab2BGR)*255,0,255).astype(np.uint8)
cv2.imwrite('city_final.png',o)
d='/tmp/jackie-dev/public/scenes/lookout-city-'
for i,n in enumerate('ab'):cv2.imwrite(d+n+'.webp',o[:,i*3072:(i+1)*3072],[cv2.IMWRITE_WEBP_QUALITY,84])
cv2.imwrite('g.jpg',o[60:560,3072:3072+1700]);cv2.imwrite('g0.jpg',cv2.resize(o,(2000,250),interpolation=cv2.INTER_AREA))
