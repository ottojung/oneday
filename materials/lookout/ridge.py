import cv2,numpy as np
k=1.536;p=cv2.imread('city_final.png').astype(np.float32);m=cv2.imread('mask_full.png')
top=np.interp(np.arange(6144),[3072+x*k for x in (1090,1140,1175,1205,1235,1262,1300)],[y*k for y in (107,108.5,110.5,112.5,113,112.5,110.5)])+2.2*np.sin(np.arange(6144)/9.)*np.sin(np.arange(6144)/31.)
x0,x1=int(3072+1140*k),int(3072+1275*k);y1=int(127*k)
hill=p[int(116*k):int(123*k),int(3072+1300*k):int(3072+1360*k)].reshape(-1,3).mean(0)
yy=np.arange(768)[:,None];xx=np.arange(6144)[None]
a=np.clip((yy-top[None])/2,0,1)*np.clip((y1-yy)/9.,0,1)*np.clip((xx-x0)/14,0,1)*np.clip((x1-xx)/14,0,1)
sky=m[...,2]/255.;need=a*np.clip(sky*1.6+(p[...,2]>170)*.8,0,1);need=cv2.GaussianBlur(need.astype(np.float32),(0,0),1.3)
shade=1+.05*np.sin(xx/13.+yy/4.);p=p*(1-need[...,None])+hill*shade[...,None]*need[...,None]
m[...,2]=np.clip(m[...,2]*(1-np.clip(a*1.5,0,1)),0,255)
p=np.clip(p,0,255).astype(np.uint8);d='/tmp/jackie-dev/public/scenes/'
for i,n in enumerate('ab'):cv2.imwrite(d+'lookout-city-'+n+'.webp',p[:,i*3072:(i+1)*3072],[cv2.IMWRITE_WEBP_QUALITY,84])
cv2.imwrite('mask2.png',cv2.resize(m,(3072,768),interpolation=cv2.INTER_AREA));cv2.imwrite('city_final2.png',p);cv2.imwrite('r.jpg',p[100:330,4600:5300])
