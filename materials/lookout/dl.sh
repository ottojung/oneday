uv pip install -q --python venv/v/bin/python torch --index-url https://download.pytorch.org/whl/cpu
uv pip install -q --python venv/v/bin/python "diffusers<0.36" "transformers<5" accelerate safetensors peft
export HF_HOME=/tmp/jackie-pano-src/hf
venv/v/bin/python - <<'P'
from huggingface_hub import snapshot_download as d
from concurrent.futures import ThreadPoolExecutor as T
j=[('Lykon/dreamshaper-8-lcm',['*.json','*.txt','tokenizer/*','unet/*fp16.safetensors','vae/*fp16.safetensors','text_encoder/*fp16.safetensors','scheduler/*']),
('lllyasviel/control_v11f1e_sd15_tile',['config.json','diffusion_pytorch_model.fp16.*']),
('lllyasviel/control_v11p_sd15_lineart',['config.json','diffusion_pytorch_model.fp16.*'])]
with T(3) as e: print(list(e.map(lambda x:d(x[0],allow_patterns=x[1]),j)))
P
echo DLDONE
