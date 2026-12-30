import cv2,pickle,numpy as np,time
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
t0=time.time()
cams=pickle.load(open('cams.pkl','rb'));n=len(cams)
ids=[c[0][-15:-5] for c in cams]
yaw=[];pit=[]
for c in cams:
    d=c[5]@np.array([0,0,1.]);yaw.append(np.degrees(np.arctan2(d[0],d[2])))
yaw=np.array(yaw)
s=cv2.SIFT_create(6000);s2=cv2.SIFT_create(12000)
sz=[];K=[]
for c in cams:
    i=cv2.imread(c[0],0);sz.append(i.shape);K.append((s2 if c[0][-15:-5] in('6623515123','6623552563') else s).detectAndCompute(cv2.createCLAHE(3,(8,8)).apply(i),None))
print('sift',time.time()-t0)
I=[];J=[];P=[];Q=[];Wt=[]
for i in range(n):
  for j in range(i):
    dy=abs((yaw[i]-yaw[j]+180)%360-180)
    clos={ids[i],ids[j]}=={'6623515123','6623552563'}
    if dy>58 and not clos: continue
    m=cv2.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=64)).knnMatch(K[i][1],K[j][1],k=2)
    g=[x for x,y in m if x.distance<(.75 if clos else .7)*y.distance]
    if len(g)<25: continue
    p=np.float32([K[i][0][x.queryIdx].pt for x in g]);q=np.float32([K[j][0][x.trainIdx].pt for x in g])
    H,mk=cv2.findHomography(p,q,cv2.RANSAC,7);mk=mk.ravel()>0
    if mk.sum()<25: continue
    k=np.where(mk)[0]
    if len(k)>150:k=np.random.default_rng(0).choice(k,150,replace=False)
    c=lambda a,z:(a-np.array([z[1]/2,z[0]/2]))/1280
    I+= [i]*len(k);J+=[j]*len(k);P.append(c(p[k],sz[i]));Q.append(c(q[k],sz[j]));Wt+=[(6 if clos else 1)/len(k)**.25]*len(k)
    if clos: print('closure',len(k),p[k][:,0].min(),q[k][:,0].max())
I=np.array(I);J=np.array(J);P=np.concatenate(P);Q=np.concatenate(Q);Wt=np.array(Wt)
print('matches',len(I),time.time()-t0)
# portrait: thumbnails are also 1280 wide => scaled differently (1280/2736 vs 1280/3648)
sc=np.array([ (3648/2736 if z[0]>z[1] else 1.) for z in sz])
# spread initial yaw so ring closes
R0=[Ro.from_matrix(np.array(c[5],float)) for c in cams]
r0=np.concatenate([(Ro.from_euler('y',y*.02,degrees=True)*r).as_rotvec() for y,r in zip(yaw,R0)])
def ray(p,i,f,k):
    x=p/(f*sc[i])[:,None];r2=(x**2).sum(1,keepdims=True);x=x*(1+k*r2)
    v=np.concatenate([x,np.ones((len(x),1))],1);return v/np.linalg.norm(v,axis=1,keepdims=True)
def rot(v,i,r):return Ro.from_rotvec(r[i]).apply(v)
def fun(t):
    r=t[:3*n].reshape(n,3);f=np.full(n,t[-2]);k=t[-1]
    return (((rot(ray(P,I,f[I],k),I,r)-rot(ray(Q,J,f[J],k),J,r))*1000/t[-2]*0.84)*Wt[:,None]).ravel()
from scipy.sparse import lil_matrix
S=lil_matrix((len(I)*3,3*n+2),dtype=int)
for a in range(3):
    ro=np.arange(len(I))*3+a
    for b in range(3):S[ro,3*I+b]=1;S[ro,3*J+b]=1
    S[ro,3*n]=1;S[ro,3*n+1]=1
x0=np.concatenate([r0,[.84,0]])
o=least_squares(fun,x0,jac_sparsity=S,bounds=(np.r_[np.full(3*n,-20),.7,-.25],np.r_[np.full(3*n,20),1.0,.25]),loss='soft_l1',f_scale=1.,x_scale='jac',max_nfev=120)
r=o.x[:3*n].reshape(n,3);print('cost',o.cost,'focal',o.x[-2],'k',o.x[-1],time.time()-t0)
e=np.linalg.norm(fun(o.x).reshape(-1,3)/Wt[:,None],axis=1);print('err mrad median',np.median(e),np.percentile(e,90))
R=[Ro.from_rotvec(x).as_matrix() for x in r]
# level the horizon: camera x axes should be horizontal
ax=np.array([a[:,0] if z[1]>z[0] else a[:,0] for a,z in zip(R,sz)]);u=np.linalg.svd(ax)[2][2];u=u*np.sign(u[1])
z=R[ids.index('6623325557')][:,2];z=z-u*(z@u);z/=np.linalg.norm(z);x=np.cross(u,z);L=np.stack([x,u,z])
R=[L@a for a in R]
out=[(c[0],o.x[-2]*1280*s_,0,0,1.,a,o.x[-1]) for c,a,s_ in zip(cams,R,sc)]
pickle.dump(out,open('cams2.pkl','wb'))
for i,a in enumerate(R):print(i,ids[i],round(np.degrees(np.arctan2(a[0,2],a[2,2]))),round(np.degrees(np.arcsin(-a[1,2]))))
