import os
os.environ['HF_HOME']='/tmp/jackie-pano-src/hf'
from huggingface_hub import hf_hub_download as h
from concurrent.futures import ThreadPoolExecutor as T
r='Lykon/dreamshaper-8-lcm'
j=[(r,'text_encoder/model.safetensors'),(r,'unet/diffusion_pytorch_model.safetensors'),(r,'vae/diffusion_pytorch_model.safetensors'),('lllyasviel/control_v11f1e_sd15_tile','diffusion_pytorch_model.bin')]
with T(4) as e: list(e.map(lambda x:h(*x),j))
print('DLDONE')
