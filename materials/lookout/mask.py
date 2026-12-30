import cv2,numpy as np
im=cv2.imread('fullvp.png');sky=cv2.imread('fullvp_sky.png',0);H,W=im.shape[:2]
k=1.536
def P(pts,ox):return np.array([[x*k+ox,y*k+408] for x,y in pts],np.int32)
polys=[P([(98,186),(300,181),(600,170),(705,158),(925,152),(925,168),(850,172),(715,160),(712,205),(660,215),(700,226),(860,232),(960,232),(978,245),(972,262),(865,262),(884,282),(800,302),(690,300),(672,318),(740,336),(690,372),(652,445),(590,462),(588,400),(530,362),(440,405),(430,440),(330,428),(255,460),(222,512),(195,512),(98,482),(98,400),(452,286),(452,270),(300,280),(270,266),(98,292)],3072),
 P([(1690,170),(1965,182),(1965,226),(1902,240),(1902,268),(1735,262),(1725,216),(1660,212),(1730,206),(1900,214),(1950,205),(1935,192),(1700,184)],0)]
pm=np.zeros((H,W),np.uint8)
for p in polys: cv2.fillPoly(pm,[p],255)
hsv=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),2),cv2.COLOR_BGR2HSV)
blue=(~((hsv[...,0]<32)&(hsv[...,1]>85))&(hsv[...,2]<200)).astype(np.uint8)
m=pm*(blue>0);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9)));m=cv2.GaussianBlur(cv2.erode(m,np.ones((5,5))),(0,0),3)
o=np.zeros((768,W,3),np.uint8);o[...,2]=sky[440:1208];o[...,1]=m[440:1208]
cv2.imwrite('mask_full.png',o)
v=im[440:1208].copy();v[...,1]=np.maximum(v[...,1],o[...,1]);cv2.imwrite('mv.jpg',cv2.resize(v[:,2300:5000],(1800,512)))
cv2.imwrite('mask.png',cv2.resize(o,(3072,768),interpolation=cv2.INTER_AREA))
