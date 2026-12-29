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

float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
            mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y);
}
vec3 photograph(vec2 p){return texture2D(photo,vec2(clamp(p.x,.001,.999),1.-clamp(p.y,.001,.999))).rgb;}

// The illustrated waterline is traced in image coordinates. The land, boats,
// bridge piers and rocks never enter the animated part of the water.
float bank(float x){
 if(x<.15)return mix(.49,.535,smoothstep(.095,.15,x));
 if(x<.28)return mix(.535,.609,(x-.15)/.13);
 if(x<.47)return mix(.609,.706,(x-.28)/.19);
 if(x<.63)return mix(.706,.788,(x-.47)/.16);
 if(x<.82)return mix(.788,.882,(x-.63)/.19);
 return mix(.882,.979,(x-.82)/.18);
}
float waterMask(vec2 p){
 float upper=.504+ .017*smoothstep(.905,.945,p.x);
 float lower=bank(p.x)-.009;
 return smoothstep(.115,.145,p.x)*smoothstep(upper,upper+.016,p.y)*
  (1.-smoothstep(lower-.019,lower,p.y));
}
vec2 walkCamera(vec2 p){
 // Slow, unidirectional advance: more foreground travel than distant skyline.
 // Never starts a conspicuous zoom-out loop.
 float walk=1.-exp(-time*.065);
 vec2 center=vec2(.5-.023*walk,.5+.002*walk);
 p=center+(p-.5)/(1.022+.105*walk);
 float nearDepth=smoothstep(.52,.99,p.y);
 p.x+=(.18-p.x)*nearDepth*.026*walk;
 p.y+=(.54-p.y)*nearDepth*.018*walk;
 p.x+=sin(time*.65)*.0009*walk;
 return p;
}
float glint(vec2 p,vec2 at,float rx,float ry){
 vec2 q=(p-at)/vec2(rx,ry);return exp(-dot(q,q)*2.5);
}
vec3 bridgeCars(vec2 p){
 // Very small pairs of lights on the painted bridge deck, nothing below it.
 vec3 light=vec3(0.);
 for(int i=0;i<3;i++){
  float k=float(i);
  float progress=fract(time*(.047+k*.004)+.22+k*.372);
  float dir=mod(k,2.);
  float x=mix(.786,1.01,mix(progress,1.-progress,dir));
  float y=.445-(x-.786)*.69;
  float size=mix(.0008,.0018,smoothstep(.79,1.,x));
  float fade=smoothstep(.0,.09,progress)*(1.-smoothstep(.91,1.,progress));
  vec3 color=mix(vec3(1.,.73,.37),vec3(1.,.10,.025),dir);
  float intensity=glint(p,vec2(x,y),size,.0018)+.48*glint(p,vec2(x-.0025,y+.0015),size,.0015);
  light+=color*intensity*fade*.42;
 }
 return light;
}
void main(){
 float screenAspect=resolution.x/resolution.y,imageAspect=imageSize.x/imageSize.y;
 vec2 scale=screenAspect>imageAspect?vec2(1.,imageAspect/screenAspect):vec2(screenAspect/imageAspect,1.);
 vec2 uv=(vUv-.5)*scale+.5;
 uv.x-=.14*(1.-smoothstep(.45,1.,screenAspect));
 vec2 p=walkCamera(vec2(uv.x,1.-uv.y));
 vec3 original=photograph(p);
 // Wind moves the small leafy branches, not the trunk or buildings.
 float canopy=(1.-smoothstep(.16,.27,p.y))*(1.-smoothstep(.39,.53,p.x));
 float leaves=smoothstep(.015,.14,original.r-original.b)*canopy;
 vec2 leafBend=vec2(sin(time*.89+p.x*21.+p.y*29.)*.0017,
                     cos(time*.66+p.x*17.)*.0011)*leaves;
 vec3 col=mix(original,photograph(p+leafBend),leaves*.78);

 float mask=waterMask(p);
 if(mask>.001){
  float depth=clamp((p.y-.5)/.49,.0,1.);
  // Perspective: far wave crests are tight and fine; near waves are broad.
  // Logarithmic distance avoids aliasing at the horizon.
  float z=log(1.+depth*17.);
  float x=(p.x-.51)/(depth*.85+.22);
  float phase1=z*23.+x*5.2-time*1.45;
  float phase2=z*38.-x*12.8-time*1.01;
  float phase3=z*11.+x*18.2+time*.61;
  float n=noise(vec2(x*10.8,z*5.4-time*.1));
  float wave=.55*sin(phase1+n*1.7)+.28*sin(phase2)+.17*sin(phase3+n*2.);
  float cross=.62*cos(phase1+x*1.3+n)+.38*cos(phase2*.77);
  float amplitude=mix(.0003,.0062,pow(depth,.75));
  vec2 d=vec2(amplitude*wave,amplitude*.36*cross)*mask;
  // The existing painted brushstrokes and reflections move with local wave slopes.
  // Multiple samples prevent hard, uniformly sliding bands.
  vec3 water=photograph(p+d)*.68+photograph(p+d*1.33+vec2(amplitude*.22*cross,0.))*.20+
             photograph(p+d*.58-vec2(amplitude*.15*wave,0.))*.12;
  float luma=dot(water,vec3(.2126,.7152,.0722));
  float bright=smoothstep(.11,.5,luma);
  float crest=pow(max(0.,.5+.5*sin(phase1+n*2.)),4.);
  float broken=smoothstep(.42,.8,noise(vec2(x*22.+time*.15,z*17.)));
  // Only existing lit reflections catch the highlights; dark water stays dark.
  float shimmer=(crest*broken-.15)*bright*.32;
  water*=1.+shimmer;
  col=mix(col,water,mask);
 }
 col+=bridgeCars(p);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
export class AnimatedSurface{
 constructor(host,{kind,image,motion}){
  this.host=host;this.kind=kind;this.motion=motion;this.dirty=true;this.time=0;this.live=true;
  this.renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:kind==='seawall'});this.renderer.setPixelRatio(Math.min(1.3,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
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
