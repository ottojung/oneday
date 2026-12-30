import cv2,glob,sys,numpy as np,time
t0=time.time()
fs=sorted(glob.glob('t/Vancouver_Lookout*.jpg'))
skip={'6623148553','6623178025','6623306235','6623630443','6623650493','6623667193','6623746109','6623612135x'}
fs=[f for f in fs if not any(s in f for s in skip)]
W=float(sys.argv[1]) if len(sys.argv)>1 else .5
full=[cv2.imread(f) for f in fs]
work=[cv2.resize(i,None,fx=W,fy=W,interpolation=cv2.INTER_AREA) for i in full]
fd=cv2.SIFT_create(4000)
feats=[cv2.detail.computeImageFeatures2(fd,i) for i in work]
m=cv2.detail_BestOf2NearestMatcher(False,.35)
pm=m.apply2(feats);m.collectGarbage()
n=len(fs);C=np.array([p.confidence for p in pm]).reshape(n,n)
for i in range(n): print(i,fs[i][-15:-5],work[i].shape[:2],[(j,round(C[i,j],1)) for j in range(n) if C[i,j]>.8])
idx=cv2.detail.leaveBiggestComponent(feats,pm,.8);idx=[int(x) for x in np.array(idx).ravel()]
print('kept',idx,time.time()-t0)
est=cv2.detail_HomographyBasedEstimator();ok,cams=est.apply(feats,pm,None);print(ok)
for c in cams:c.R=c.R.astype(np.float32)
ba=cv2.detail_BundleAdjusterRay();ba.setConfThresh(.8);r=np.zeros((3,3),np.uint8);r[0,0]=r[0,1]=r[0,2]=r[1,1]=r[1,2]=1;ba.setRefinementMask(r)
ok,cams=ba.apply(feats,pm,cams);print('ba',ok,[round(c.focal) for c in cams])
R=cv2.detail.waveCorrect([np.copy(c.R) for c in cams],cv2.detail.WAVE_CORRECT_HORIZ)
for c,x in zip(cams,R):c.R=x
import pickle;pickle.dump([(fs[k],c.focal/W,c.ppx/W,c.ppy/W,c.aspect,c.R) for k,c in zip(idx,cams)],open('cams.pkl','wb'))
for k,c in zip(idx,cams):
    d=c.R@np.array([0,0,1.]);print(k,fs[k][-15:-5],'yaw',round(np.degrees(np.arctan2(d[0],d[2]))),'pitch',round(np.degrees(np.arcsin(-d[1]))))
print(time.time()-t0)
