import cv2,glob,numpy as np
from itertools import product
s=cv2.SIFT_create(12000)
def F(p):
    i=cv2.imread(glob.glob(p)[0],0);i=cv2.createCLAHE(3,(8,8)).apply(i);return (i.shape,)+s.detectAndCompute(i,None)
A={k:F(k) for k in ['t/2011*_07.jpg','t/2011*_03.jpg','t/*6623515123*','t/*6623552563*','t/*6623534243*','t/*6623590991*']}
ks=list(A)
for i in range(len(ks)):
  for j in range(i+1,len(ks)):
    a,b=A[ks[i]],A[ks[j]]
    m=cv2.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=100)).knnMatch(a[2],b[2],k=2)
    g=[x for x,y in m if x.distance<.75*y.distance]
    if len(g)<8: print(ks[i],ks[j],len(g));continue
    P=np.float32([a[1][x.queryIdx].pt for x in g]);Q=np.float32([b[1][x.trainIdx].pt for x in g])
    H,mk=cv2.findHomography(P,Q,cv2.RANSAC,6)
    print(ks[i],ks[j],len(g),'inl',int(mk.sum()),'x',P[mk.ravel()>0][:,0].min().round(),P[mk.ravel()>0][:,0].max().round(),'->',Q[mk.ravel()>0][:,0].min().round(),Q[mk.ravel()>0][:,0].max().round())
