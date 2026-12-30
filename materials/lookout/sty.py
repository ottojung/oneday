import onnxruntime as ort,cv2,numpy as np,sys,time
def sess(m):
    o=ort.SessionOptions();o.intra_op_num_threads=8;return ort.InferenceSession('models/'+m+'.onnx',o,providers=['CPUExecutionProvider'])
def run(s,im):
    i=s.get_inputs()[0];x=cv2.cvtColor(im,cv2.COLOR_BGR2RGB).astype(np.float32)/127.5-1
    nchw=i.shape[1]==3
    x=x.transpose(2,0,1)[None] if nchw else x[None]
    y=s.run(None,{i.name:x})[0][0]
    if nchw:y=y.transpose(1,2,0)
    return cv2.cvtColor(np.clip((y+1)*127.5,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR)
if __name__=='__main__':
    im=cv2.imread('q.png')[230:230+400,1100:1100+960]
    r=[im]
    for m in sys.argv[1:]:
        t=time.time();r.append(cv2.resize(run(sess(m),im),(960,400)));print(m,time.time()-t)
    cv2.imwrite('sty.jpg',np.vstack([np.hstack(r[:2]),np.hstack(r[2:4])]))
