import * as T from 'three';
import {makeSprites} from './lookout-sprites.js';

// The view is a real 360-degree panorama, stitched from photos taken on the
// Lookout deck and repainted. Everything is placed in panorama pixels, so a
// boat at PX=3800 sits exactly where that column of the painting is.
const TAU=2*Math.PI,PW=6144,FOCAL=PW/TAU,TOP=440,BOTTOM=1208,HORIZON=640,R=100;
const azimuth=px=>(px/PW-.5)*TAU;
const height=(py,r=R)=>(HORIZON-py)/FOCAL*r;
const place=(px,py,r=R)=>{const a=azimuth(px);return new T.Vector3(Math.sin(a)*r,height(py,r),-Math.cos(a)*r)};
const mat=(color,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};

// A slice of cylinder seen from the inside, running left to right as the eye
// reads it (CylinderGeometry would show the city mirrored).
function wall(from,to,top,bottom,r){
 const n=96,pos=[],uv=[],index=[];
 for(let i=0;i<=n;i++){
  const u=i/n,a=(from+(to-from)*u-.5)*TAU,x=Math.sin(a)*r,z=-Math.cos(a)*r;
  pos.push(x,top,z,x,bottom,z);uv.push(u,1,u,0);
  if(i<n){const k=i*2;index.push(k,k+1,k+2,k+2,k+1,k+3)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);return g;
}
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const cityShader=`
varying vec2 vUv;
uniform sampler2D city,mask;
uniform float time,start;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.35);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 vec2 muv=vec2(start+vUv.x*.5,vUv.y);
 vec4 m=texture2D(mask,muv);
 vec3 c=texture2D(city,vUv).rgb;
 // Only the water moves: small swells bend the paint, then sunlight glitters.
 if(m.g>.01){
  float x=muv.x*6144.,y=(1.-vUv.y)*768.,depth=clamp((y-200.)/420.,.12,1.);
  float ry=y/(1.6+7.*depth),drift=time*.32;
  float swell=noise(vec2(x/(16.+46.*depth)+drift,ry-time*.5))-.5;
  vec2 bend=vec2(swell*5.*depth/3072.,(noise(vec2(x/(20.+40.*depth)-drift,ry*.7+time*.4))-.5)*3.*depth/768.)*m.g;
  c=textureLod(city,vUv+bend,0.).rgb;
  // Short horizontal dabs of light that appear and fade, like brush marks.
  float dab=noise(vec2(x/(5.+17.*depth)+drift,ry))*noise(vec2(x/(7.+21.*depth)-drift*1.3,ry*1.27+time*.55));
  float patches=smoothstep(.34,.8,noise(vec2(x/210.+time*.03,y/46.-time*.05)));
  c+=vec3(1.,.87,.64)*smoothstep(.46,.64,dab)*(.06+.34*patches)*m.g;
 }
 gl_FragColor=vec4(c,1.-m.r);
 #include <colorspace_fragment>
}`;
function ring(radius,y,width,material,scene){const o=new T.Mesh(new T.TorusGeometry(radius,width,8,128),material);o.rotation.x=Math.PI/2;o.position.y=y;scene.add(o)}
function beam(a,b,width,depth,material,scene){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start);
 const o=new T.Mesh(new T.BoxGeometry(width,diff.length(),depth),material);o.position.copy(start).add(end).multiplyScalar(.5);
 // Square each post to the glass before leaning it outwards.
 const up=diff.normalize(),side=new T.Vector3(-start.z,0,start.x).normalize(),out=new T.Vector3().crossVectors(side,up);
 o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,out));scene.add(o);
}
function disk(inner,outer,y,material,scene){const o=new T.Mesh(new T.RingGeometry(inner,outer,96),material);o.rotation.x=-Math.PI/2;o.position.y=y;scene.add(o)}
function grain(color){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);let seed=72;for(let i=0;i<4500;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%256,y=(seed>>>8)%256;g.fillStyle=i%2?'#ffffff12':'#352c2111';g.fillRect(x,y,2,1);}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}

export class LookoutScene{
 constructor(host,{images,motion}){
  this.host=host;this.motion=motion;this.yaw=azimuth(3560);this.time=0;this.last=performance.now();this.alive=true;this.dirty=true;this.textures=[];
  this.renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));this.renderer.domElement.style.visibility='hidden';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(0x8fbdea);this.camera=new T.PerspectiveCamera(58,1,.1,300);
  this.scene.add(new T.HemisphereLight(0xffefce,0xa6b2c6,2));const sun=new T.DirectionalLight(0xffe3b0,2.15);sun.position.set(-5,9,7);this.scene.add(sun);
  this.deck();this.load(images);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 deck(){
  const bronze=mat(0x4b3e36),gold=mat(0xc79f6c),silver=mat(0x857c69),ceiling=new T.MeshStandardMaterial({map:grain('#d8c3a4'),side:T.DoubleSide,roughness:1}),floor=new T.MeshStandardMaterial({map:grain('#8b7b6b'),side:T.DoubleSide,roughness:.94}),s=this.scene;
  disk(.2,6.55,2.6,ceiling,s);disk(.2,5.35,-2.55,floor,s);
  ring(6.3,2.54,.07,silver,s);ring(5.28,-2.46,.09,bronze,s);ring(5.26,-2.29,.045,gold,s);ring(5.34,-1.94,.045,bronze,s);ring(5.34,-1.9,.018,gold,s);
  for(let i=0;i<16;i++){
   const a=(i+.5)*TAU/16,c=Math.cos(a),d=Math.sin(a);
   beam([5.28*c,-2.49,5.28*d],[6.34*c,2.59,6.34*d],.1,.12,bronze,s);
   beam([5.21*c,-2.47,5.21*d],[6.27*c,2.57,6.27*d],.034,.03,gold,s);
   beam([5.26*c,-2.45,5.26*d],[5.34*c,-1.91,5.34*d],.036,.036,silver,s);
  }
 }
 async load({cityA,cityB,mask,sky}){
  const loader=new T.TextureLoader();
  try{
   const [a,b,m,k]=await Promise.all([cityA,cityB,mask,sky].map(url=>loader.loadAsync(url)));
   if(!this.alive){[a,b,m,k].forEach(t=>t.dispose());return}
   this.textures.push(a,b,m,k);[a,b,k].forEach(t=>{t.colorSpace=T.SRGBColorSpace});[a,b].forEach(t=>{t.anisotropy=4});m.wrapS=k.wrapS=T.RepeatWrapping;
   // The sky turns on its own, so the clouds drift behind the towers.
   this.sky=new T.Mesh(wall(0,1,82,-8,130),new T.MeshBasicMaterial({map:k,side:T.DoubleSide,depthWrite:false}));this.sky.renderOrder=-3;this.scene.add(this.sky);
   this.time0={value:0};
   [[a,0],[b,.5]].forEach(([texture,start])=>{
    const material=new T.ShaderMaterial({vertexShader,fragmentShader:cityShader,uniforms:{city:{value:texture},mask:{value:m},time:this.time0,start:{value:start}},transparent:true,depthWrite:false,side:T.DoubleSide});
    const o=new T.Mesh(wall(start,start+.5,height(TOP),height(BOTTOM),R),material);o.renderOrder=-2;this.scene.add(o);
   });
   this.actors(makeSprites());this.ready=true;this.dirty=true;
  }catch(e){if(this.alive)console.warn('Panorama unavailable',e)}
 }
 sprite(texture,order=-1){
  const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide}));o.renderOrder=order;o.ratio=texture.image.width/texture.image.height;this.scene.add(o);return o;
 }
 // Put a sprite on the painting. size is its width in panorama pixels.
 put(o,px,py,size,{flip=1,tilt=0,opacity=1,r=R-2}={}){
  o.position.copy(place(px,py,r));o.rotation.set(0,-azimuth(px),0);o.rotateZ(tilt);
  const w=size/FOCAL*r;o.scale.set(w*flip,w/o.ratio,1);o.material.opacity=opacity;o.visible=opacity>.004;
 }
 actors(art){
  this.textures.push(...Object.values(art));
  this.seabus=[0,.5].map(phase=>({phase,wake:this.sprite(art.wake),boat:this.sprite(art.seabus)}));
  this.sails=[[4075,752,27,.9],[3905,728,20,-.7],[4185,800,36,.6]].map(([x,y,s,v],i)=>({x,y,s,v,i,o:this.sprite(art.sail)}));
  this.plane=this.sprite(art.plane,0);
  this.gulls=Array.from({length:7},(_,i)=>({i,up:this.sprite(art.gullUp,1),down:this.sprite(art.gullDown,1)}));
  this.steam=[[590,905],[1475,800],[1790,945],[2340,935],[2990,820],[5190,860],[5560,890]].flatMap(([x,y],k)=>Array.from({length:4},(_,j)=>({x,y,k,j,o:this.sprite(art.puff)})));
 }
 animate(){
  const t=this.time;this.time0.value=t;this.sky.rotation.y=-t*TAU/900;
  // The SeaBus crosses to the North Shore and back, shrinking with distance.
  for(const {phase,wake,boat} of this.seabus){
   const cycle=(t/64+phase+.16)%1,out=cycle<.5,run=smooth(out?cycle/.46:(1-cycle)/.46),far=Math.pow(run,.55);
   const x=3895-150*run+18*Math.sin(run*3),y=935-222*far,size=84-60*far,bob=Math.sin(t*1.7+phase*9)*.012;
   const moving=Math.min(1,Math.min(run,1-run)*14);
   this.put(boat,x,y-size*.17,size,{flip:out?-1:1,tilt:bob});this.put(wake,x,y+size*.07,size*1.75,{flip:out?-1:1,opacity:.75*moving});
  }
  for(const {x,y,s,v,i,o} of this.sails)this.put(o,x+Math.sin(t*.028*v+i*2)*55,y-s*.5,s,{flip:Math.cos(t*.028*v+i*2)*v>0?1:-1,tilt:Math.sin(t*1.1+i)*.05});
  // A floatplane climbs out of the harbour and leaves over Stanley Park.
  const f=(t%46)/30,on=f<1?Math.min(1,f*12,(1-f)*10):0;
  this.put(this.plane,4330-1500*f,795-330*smooth((f-.12)/.88),72-20*f,{flip:-1,tilt:.02-.16*smooth((f-.1)*5)*(1-f),opacity:on,r:R-4});
  for(const {i,up,down} of this.gulls){
   const lap=t*(13+i%3)+i*760+(i>3?2400:0),x=((lap%PW)+PW)%PW,y=610+Math.sin(t*.23+i*1.9)*48+i%4*34,s=36+i%3*12;
   const beat=Math.sin(t*(6.4+i*.37)+i),glide=Math.sin(t*.41+i*2.3)>.35,flap=!glide&&beat>0;
   const pose={tilt:Math.sin(t*.5+i)*.1,r:40};this.put(up,x,y,s,{...pose,opacity:flap?1:0});this.put(down,x,y,s,{...pose,opacity:flap?0:1});
  }
  for(const {x,y,k,j,o} of this.steam){const a=(t*.085+j/4+k*.13)%1;this.put(o,x+Math.sin(a*4+k)*6+a*26,y-a*74,15+a*42,{tilt:a*1.2+k,opacity:Math.sin(Math.PI*Math.min(1,a*1.04))*.42});}
 }
 resize(){
  const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),aspect=w/h;this.renderer.setSize(w,h,false);this.camera.aspect=aspect;
  this.camera.fov=aspect<1?66:58;this.pitch=aspect<1?-.1:-.055;this.camera.updateProjectionMatrix();this.dirty=true;
 }
 setMotion(motion){this.motion=motion;this.last=performance.now();}
 frame(now){
  if(!this.alive)return;const dt=Math.min(.12,(now-this.last)/1000);this.last=now;
  if(this.motion&&this.ready){this.time+=dt;this.yaw=(this.yaw+dt*TAU/84)%TAU;this.dirty=true;}
  if(this.ready&&this.dirty){
   this.animate();this.camera.position.set(0,0,0);this.camera.lookAt(Math.sin(this.yaw),this.pitch,-Math.cos(this.yaw));
   this.renderer.render(this.scene,this.camera);this.renderer.domElement.style.visibility='visible';this.dirty=false;this.host.dataset.heading=((this.yaw/TAU*360+360)%360).toFixed(1);
  }
  this.raf=requestAnimationFrame(this.frame);
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();const gs=new Set(),ms=new Set(),ts=new Set(this.textures);this.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){ms.add(o.material);if(o.material.map)ts.add(o.material.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
