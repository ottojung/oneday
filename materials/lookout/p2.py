s=open('ba.py').read()
s=s.replace("s=cv2.SIFT_create(6000)","s=cv2.SIFT_create(6000);s2=cv2.SIFT_create(12000)")
s=s.replace("K.append(s.detectAndCompute(cv2.createCLAHE(2,(8,8)).apply(i),None))","K.append((s2 if c[0][-15:-5] in('6623515123','6623552563') else s).detectAndCompute(cv2.createCLAHE(3,(8,8)).apply(i),None))")
s=s.replace("*1000)*Wt[:,None]","*1000/t[-2]*0+1000*0)*Wt[:,None]") if 0 else s
s=s.replace("loss='soft_l1'","bounds=(np.r_[np.full(3*n,-20),.7,-.25],np.r_[np.full(3*n,20),1.0,.25]),loss='soft_l1'")
s=s.replace("if clos: print('closure',len(k))","if clos: print('closure',len(k),p[k][:,0].min(),q[k][:,0].max())")
s=s.replace("(3 if clos else 1)","(6 if clos else 1)")
s=s.replace("*1000)*Wt","*1000/t[-2]*0.84)*Wt") 
open('ba.py','w').write(s)
