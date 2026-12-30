# panorama-wide img2img with overlapping windows blended in latent space, wrapping at 360 degrees
import os,sys,time,argparse
os.environ['HF_HOME']='/tmp/jackie-pano-src/hf';os.environ['HF_HUB_OFFLINE']='1'
import torch,cv2,numpy as np
from diffusers import UNet2DConditionModel as U,AutoencoderKL as V,ControlNetModel as C,LCMScheduler as S
from transformers import CLIPTokenizer as Tk,CLIPTextModel as Te
a=argparse.ArgumentParser();a.add_argument('src');a.add_argument('out');a.add_argument('--strength',type=float,default=.55);a.add_argument('--steps',type=int,default=8);a.add_argument('--cn',default='lineart:.7');a.add_argument('--win',type=int,default=80);a.add_argument('--stride',type=int,default=56);a.add_argument('--wrap',action='store_true');a.add_argument('--threads',type=int,default=16);a.add_argument('--cfg',type=float,default=1.6);a.add_argument('--prompt',default="charming children's picture book illustration of a sunny seaside city seen from above, gouache and watercolor painting, clean ink outlines, simplified cozy buildings, soft warm winter afternoon light, whimsical, hand painted, storybook");a.add_argument('--neg',default='photo, photorealistic, blurry, noisy, 3d render, text, watermark, people')
a=a.parse_args();torch.set_num_threads(a.threads);torch.manual_seed(7);torch.set_grad_enabled(False)
R='Lykon/dreamshaper-8-lcm';f=torch.float32;t0=time.time()
def P(*x):print(*x,round(time.time()-t0,1),flush=True)
tk=Tk.from_pretrained(R,subfolder='tokenizer');te=Te.from_pretrained(R,subfolder='text_encoder');vae=V.from_pretrained(R,subfolder='vae');un=U.from_pretrained(R,subfolder='unet').to(memory_format=torch.channels_last)
cns=[]
for c in filter(None,a.cn.split(',')):
    n,w=c.split(':');cns.append((C.from_pretrained(*(('lllyasviel/control_v11p_sd15_lineart',) if n=='lineart' else ('lllyasviel/control_v11f1e_sd15_tile',)),**({'variant':'fp16'} if n=='lineart' else {'use_safetensors':False})).float(),n,float(w)))
enc=lambda p:te(tk(p,padding='max_length',max_length=77,truncation=True,return_tensors='pt').input_ids)[0]
E=torch.cat([enc(a.neg),enc(a.prompt)]) if a.cfg>1 else enc(a.prompt)
im=cv2.imread(a.src);H,W=[x//8*8 for x in im.shape[:2]];im=im[:H,:W]
P('loaded',im.shape)
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)
d=cv2.GaussianBlur(g,(0,0),.9)-cv2.GaussianBlur(g,(0,0),2.4);ln=np.clip((-d-1.6)*22,0,255)
T=lambda x:torch.from_numpy(np.ascontiguousarray(x)).float().permute(2,0,1)[None]
rgb=T(im[...,::-1])/255;lin=T(np.repeat(ln[...,None],3,2))/255
def wins():
    h,w=H//8,W//8;n=a.win
    ys=sorted({min(y,max(0,h-n)) for y in range(0,max(1,h-n+a.stride),a.stride)})
    xs=list(range(0,w,a.stride)) if a.wrap else sorted({min(x,max(0,w-n)) for x in range(0,max(1,w-n+a.stride),a.stride)})
    return [(y,x) for y in ys for x in xs]
def cut(t,y,x,s=1):
    n=a.win*s;y*=s;x*=s;ix=(torch.arange(x,x+min(n,t.shape[3] if not a.wrap else n))%t.shape[3]);return t[:,:,y:y+n][:,:,:,ix],ix
r=torch.hann_window(a.win+2)[1:-1]+.03;ww=(r[:,None]*r[None])[None,None]
# vae encode by windows
def blend(fn,ch,s):
    o=torch.zeros(1,ch,H//8*s,W//8*s);c=torch.zeros(1,1,H//8*s,W//8*s);w0=torch.nn.functional.interpolate(ww,scale_factor=s,mode='bilinear') if s>1 else ww
    for y,x in wins():
        v,ix=fn(y,x);h,wd=v.shape[2:];w1=w0[:,:,:h,:wd];rows=slice(y*s,y*s+h)
        o[:,:,rows][...]=o[:,:,rows].index_add(3,ix,v*w1);c[:,:,rows][...]=c[:,:,rows].index_add(3,ix,w1)
    return o/c
def en(y,x):
    p,_=cut(rgb,y,x,8);v=vae.encode(p*2-1).latent_dist.mean*vae.config.scaling_factor;return v,torch.arange(x,x+v.shape[3])%(W//8)
lat=blend(en,4,1);P('encoded',len(wins()),'windows')
sc=S.from_pretrained(R,subfolder='scheduler');sc.set_timesteps(a.steps,strength=a.strength) if False else sc.set_timesteps(a.steps)
ts=sc.timesteps
ts=torch.linspace(999*a.strength,1,a.steps+1)[:-1].long();ac=sc.alphas_cumprod
x=ac[ts[0]]**.5*lat+(1-ac[ts[0]])**.5*torch.randn_like(lat)
for i,t in enumerate(ts):
    A=ac[t]
    def step(y,xx):
        z,ix=cut(x,y,xx);b=len(E);zz=z.repeat(b,1,1,1);dn=None;mid=None
        for cn,n,w in cns:
            cond,_=cut(lin if n=='lineart' else rgb,y,xx,8)
            q,m=cn(zz,t,E,cond.repeat(b,1,1,1),conditioning_scale=w,return_dict=False)
            dn=q if dn is None else [k+l for k,l in zip(dn,q)];mid=m if mid is None else mid+m
        e=un(zz,t,E,down_block_additional_residuals=dn,mid_block_additional_residual=mid).sample
        if b>1: e=e[:1]+a.cfg*(e[1:]-e[:1])
        return (z-(1-A)**.5*e)/A**.5,ix
    x0=blend(step,4,1)
    if i+1<len(ts):
        B=ac[ts[i+1]];x=B**.5*x0+(1-B)**.5*torch.randn_like(x0)
    P('step',i,int(t))
def de(y,xx):
    z,_=cut(x0,y,xx);v=vae.decode(z/vae.config.scaling_factor).sample;return v,torch.arange(xx*8,xx*8+v.shape[3])%W
o=blend(de,3,8);o=((o[0].permute(1,2,0)/2+.5).clamp(0,1)*255).numpy().astype(np.uint8)[...,::-1]
cv2.imwrite(a.out,o);P('done')
