import * as T from 'three';
const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const ceilingShader=`
varying vec2 vUv;
uniform float time;
uniform vec2 resolution;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.52;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(.80,.60,-.60,.80)*p*2.02+vec2(7.1,4.2);a*=.49;}return v;}
void main(){
 vec2 p=(vUv-.5)*vec2(resolution.x/max(resolution.y,1.),1.);
 float t=time*.035;
 vec2 drift=vec2(t*.47,-t*.26);
 vec2 warp=vec2(fbm(p*2.1+drift),fbm(p*2.15+vec2(8.2,5.7)-drift));
 float n=fbm(p*2.8+warp*3.4+vec2(t*.4,t*.21));
 float n2=fbm(p*5.+warp*3.2-vec2(t*.26,t*.1));
 float cloud=smoothstep(.30,.74,n)*(.48+.52*n2);
 float caustic=pow(.5+.5*cos((n+warp.y*.3)*24.+t*.8),3.4)*smoothstep(.36,.65,n);
 float radial=exp(-.52*dot(p,p));
 float glow=(cloud*.82+caustic*.2)*radial;
 vec3 raw=vec3(.012,.003,.009)+vec3(.70,.018,.044)*pow(glow,1.45)+vec3(.37,.035,.015)*pow(caustic*radial,2.2);
 vec2 cells=vUv*vec2(170.,100.);vec2 id=floor(cells);
 float h=hash(id);
 vec2 center=vec2(hash(id+3.),hash(id+9.))*.62+.19;
 float star=1.-smoothstep(.015,.115,length(fract(cells)-center));
 float blink=.70+.30*sin(time*.24+h*55.);
 raw+=vec3(.92,.21,.12)*star*step(.992,h)*blink*radial;
 float grain=(hash(gl_FragCoord.xy)-.5)*.008;
 gl_FragColor=vec4(max(raw+grain,0.),1.);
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
 float shoreline=.20+.39*pow(clamp(1.-uv.y/.45,0.,1.),.75);
 float mask=smoothstep(shoreline,shoreline+.055,uv.x)*(1.-smoothstep(.36,.445,uv.y));
 float xwave=sin(uv.y*160.+time*1.9+sin(uv.x*32.-time*.58))*.0014;
 float yWave=sin(uv.x*85.+time*.9+uv.y*30.)*.00042;
 vec4 col=texture2D(photo,uv+vec2(xwave,yWave)*mask);
 gl_FragColor=col;
 #include <colorspace_fragment>
}`;
export class AnimatedSurface{
 constructor(host,{kind,image,motion}){
  this.host=host;this.kind=kind;this.motion=motion;this.dirty=true;this.time=0;this.live=true;
  this.renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.3,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.domElement.style.visibility=kind==='seawall'?'hidden':'visible';host.appendChild(this.renderer.domElement);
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
