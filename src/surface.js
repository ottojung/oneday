import * as T from 'three';
const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const ceilingShader=`
varying vec2 vUv;
uniform sampler2D photo;
uniform float time;
uniform vec2 resolution;
uniform vec2 imageSize;
void main(){
 float screenAspect=resolution.x/resolution.y;
 float imageAspect=imageSize.x/imageSize.y;
 vec2 scale=screenAspect>imageAspect?vec2(1.,imageAspect/screenAspect):vec2(screenAspect/imageAspect,1.);
 vec2 p=(vUv-.5)*scale*.86;
 float angle=.035*sin(time*.075);
 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
 float t=time*.38;
 vec2 shift=vec2(.044*sin(p.y*7.+t)+.020*sin(p.x*13.-t*.62),.034*sin(p.x*8.-t*.8)+.021*cos(p.y*12.+t));
 vec2 uv=p+.5+shift;
 vec4 col=texture2D(photo,clamp(uv,.001,.999));
 float breath=.92+.08*sin(time*.48+uv.x*7.+uv.y*4.);
 gl_FragColor=vec4(col.rgb*breath,1.);
 #include <colorspace_fragment>
}`;
const waterShader=`
varying vec2 vUv;
uniform sampler2D photo;
uniform float time;
uniform vec2 resolution;
uniform vec2 imageSize;
void main(){
 float screenAspect=resolution.x/resolution.y;
 float imageAspect=imageSize.x/imageSize.y;
 vec2 scale=screenAspect>imageAspect?vec2(1.,imageAspect/screenAspect):vec2(screenAspect/imageAspect,1.);
 vec2 uv=(vUv-.5)*scale+.5;
 // Keep the city and the path absolutely still; only bend the reflected light in the water.
 float shoreline=.16+.80*pow(clamp(1.-uv.y/.49,0.,1.),1.0);
 float mask=smoothstep(shoreline,shoreline+.055,uv.x)*(1.-smoothstep(.43,.49,uv.y));
 float xwave=sin(uv.y*160.+time*1.9+sin(uv.x*32.-time*.58))*.0052;
 float yWave=sin(uv.x*85.+time*.9+uv.y*30.)*.0015;
 vec4 col=texture2D(photo,uv+vec2(xwave,yWave)*mask);
 float glimmer=sin(uv.y*86.+time*3.+sin(uv.x*41.))*sin(uv.x*105.-time*.7);col.rgb*=1.+mask*.065*glimmer;
 gl_FragColor=col;
 #include <colorspace_fragment>
}`;
export class AnimatedSurface{
 constructor(host,{kind,image,motion}){
  this.host=host;this.kind=kind;this.motion=motion;this.dirty=true;this.time=0;this.live=true;
  this.renderer=new T.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.3,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.domElement.style.visibility=image?'hidden':'visible';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.camera=new T.Camera();this.uniforms={time:{value:0},resolution:{value:new T.Vector2(1,1)},photo:{value:null},imageSize:{value:new T.Vector2(1,1)}};
  this.material=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader,fragmentShader:kind==='ceiling'?ceilingShader:waterShader,depthTest:false,depthWrite:false});
  this.geometry=new T.PlaneGeometry(2,2);this.scene.add(new T.Mesh(this.geometry,this.material));
  if(image){new T.TextureLoader().load(image,texture=>{if(!this.live){texture.dispose();return}texture.colorSpace=T.SRGBColorSpace;this.uniforms.photo.value=texture;this.uniforms.imageSize.value.set(texture.image.width,texture.image.height);this.ready=true;this.dirty=true;this.renderer.domElement.style.visibility='visible';},undefined,()=>{});}
  else this.ready=true;
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.last=performance.now();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame)
 }
 resize(){let w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.renderer.setSize(w,h,false);this.uniforms.resolution.value.set(w,h);this.dirty=true}
 setMotion(motion){this.motion=motion;this.dirty=true}
 frame(now){if(!this.live)return;if(this.motion)this.time+=Math.min(.06,(now-this.last)/1000);this.last=now;
  if(this.ready&&(this.dirty||this.motion)){this.uniforms.time.value=this.time;this.renderer.render(this.scene,this.camera);this.dirty=false}
  this.raf=requestAnimationFrame(this.frame)
 }
 dispose(){this.live=false;cancelAnimationFrame(this.raf);this.observer.disconnect();this.uniforms.photo.value?.dispose();this.geometry.dispose();this.material.dispose();this.renderer.dispose();this.renderer.domElement.remove()}
}
