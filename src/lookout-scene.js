import * as T from 'three';
import {makePuff} from './lookout-sprites.js';

// The view is a real 360-degree panorama, stitched from photos taken on the
// Lookout deck and repainted. Everything is placed in panorama pixels, so
// steam at PX=2990 rises exactly from that column of the painting.
const TAU=2*Math.PI,PW=6144,FOCAL=PW/TAU,TOP=440,BOTTOM=1208,HORIZON=640,R=100;
const azimuth=px=>(px/PW-.5)*TAU;
const height=(py,r=R)=>(HORIZON-py)/FOCAL*r;
const place=(px,py,r=R)=>{const a=azimuth(px);return new T.Vector3(Math.sin(a)*r,height(py,r),-Math.cos(a)*r)};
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
  c+=vec3(1.,.87,.64)*smoothstep(.46,.64,dab)*(.02+.14*patches)*m.g;
 }
 gl_FragColor=vec4(c,1.-m.r);
 #include <colorspace_fragment>
}`;
// The room is a ring of leaning windows. We stand just inside the glass, a
// little turned along it, and are carried round: frames stream past while the
// city, being far away, only turns. Every surface is painted with strips cut
// from the book's Lookout drawing.
const STAND=8.2,SILL=10,HEAD=11.15,LOW=-1.15,HIGH=1.3,FLOOR=-2.4,PANES=36,TURN=110;
const direction=a=>new T.Vector3(Math.sin(a),0,-Math.cos(a));
// Painted metalwork: soft stripes of colour across the face, a little paper
// grain and brush wear, in the manner of the book's earlier Lookout drawing.
function painted(w,h,stops,{grain=1,across=true,glints=0}={}){
 return gradient(w,h,g=>{
  const f=g.createLinearGradient(0,0,across?w:0,across?0:h);stops.forEach(([p,c])=>f.addColorStop(p,c));g.fillStyle=f;g.fillRect(0,0,w,h);
  let seed=41;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<w*h/90*grain;i++){const x=rand()*w,y=rand()*h,l=3+rand()*26;g.fillStyle=rand()<.55?'rgba(255,233,190,'+(rand()*.11)+')':'rgba(30,16,8,'+(rand()*.13)+')';g.fillRect(x,y,across?1+rand()*1.6:l,across?l:1+rand()*1.6)}
  for(let i=0;i<glints;i++){const y=rand()*h,v=g.createRadialGradient(w*.3,y,0,w*.3,y,w*.5);v.addColorStop(0,'rgba(255,246,214,.55)');v.addColorStop(1,'rgba(255,246,214,0)');g.fillStyle=v;g.fillRect(0,y-w,w,w*2)}
 });
}
// A box with its edges inked.
function inked(w,h,d,materials,ink){
 const g=new T.BoxGeometry(w,h,d),o=new T.Mesh(g,materials);o.add(new T.LineSegments(new T.EdgesGeometry(g),ink));return o;
}
// A post leaning out with the glass: a bronze mullion with a raised brass rib,
// held in a shoe at the sill and another at the ceiling.
function mullion(a,b,m,scene){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start),length=diff.length();
 const post=new T.Group();post.position.copy(start).add(end).multiplyScalar(.5);
 const up=diff.normalize(),side=new T.Vector3(-start.z,0,start.x).normalize(),out=new T.Vector3().crossVectors(side,up);
 post.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,out));scene.add(post);
 // The face turned to the room is the box's -z side.
 const add=(w,h,d,x,y,z,mats)=>{const o=inked(w,h,d,mats,m.ink);o.position.set(x,y,z);post.add(o)};
 add(.2,length,.18,0,0,.02,[m.side,m.side,m.dark,m.dark,m.face,m.dark]);
 add(.05,length-.2,.06,0,0,-.095,[m.brass,m.brass,m.dark,m.dark,m.brass,m.dark]);
 for(const end of [-1,1]){
  add(.3,.13,.26,0,end*(length/2-.075),-.005,[m.side,m.side,m.brass,m.brass,m.shoe,m.dark]);
  add(.25,.035,.24,0,end*(length/2-.165),-.01,[m.brass,m.brass,m.brass,m.brass,m.brass,m.brass]);
 }
}
function level(object,y,scene){object.rotation.x=-Math.PI/2;object.position.y=y;scene.add(object);return object}
function hoop(radius,y,width,material,scene){level(new T.Mesh(new T.TorusGeometry(radius,width,10,240),material),y,scene)}
function band(rTop,rBottom,top,bottom,material,scene){const o=new T.Mesh(new T.CylinderGeometry(rTop,rBottom,top-bottom,PANES*6,1,true),material);o.position.y=(top+bottom)/2;scene.add(o)}
function gradient(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
// The clear December sky, matched to the photographs at the horizon.
const skyTexture=()=>gradient(4,512,g=>{const f=g.createLinearGradient(0,0,0,512);[[0,'#5e93d8'],[.5,'#8db6e6'],[.8,'#bcd5ee'],[.91,'#f1e6da'],[1,'#f3e3d2']].forEach(([p,c])=>f.addColorStop(p,c));g.fillStyle=f;g.fillRect(0,0,4,512)});
// Faint slanting reflections, one set to a pane.
const glassTexture=()=>gradient(256,256,g=>{for(const [x,w,a] of [[40,34,.05],[92,8,.07],[190,20,.03]]){const f=g.createLinearGradient(x,0,x+w,0);f.addColorStop(0,'rgba(255,255,255,0)');f.addColorStop(.5,'rgba(255,250,240,'+a+')');f.addColorStop(1,'rgba(255,255,255,0)');g.save();g.transform(1,0,-.35,1,60,0);g.fillStyle=f;g.fillRect(x,0,w,256);g.restore()}});

export class LookoutScene{
 constructor(host,{images,room,motion}){
  this.host=host;this.motion=motion;this.yaw=azimuth(3560);this.time=0;this.last=performance.now();this.alive=true;this.dirty=true;this.textures=[];
  this.renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));this.renderer.domElement.style.visibility='hidden';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(0x8fbdea);this.camera=new T.PerspectiveCamera(58,1,.1,300);
  this.city=new T.Group();this.scene.add(this.city);this.deck(room);this.load(images);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 deck(room){
  const loader=new T.TextureLoader(),s=this.scene;
  const paint=(url,x=1,y=1)=>{const t=loader.load(url,()=>{this.dirty=true});t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(x,y);this.textures.push(t);return t};
  const made=(t,x=1,y=1)=>{t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);this.textures.push(t);return t};
  const flat=o=>new T.MeshBasicMaterial({side:T.DoubleSide,...o});
  const metal=(stops,options,x,y)=>flat({map:made(painted(128,512,stops,options),x,y)});
  const bronze=[[0,'#2b1c14'],[.07,'#8a6240'],[.16,'#f3cd84'],[.24,'#9a6c42'],[.46,'#6b4a33'],[.5,'#2f1f17'],[.54,'#7a553a'],[.82,'#8d6645'],[.93,'#d8ac6c'],[1,'#36241a']];
  const ink=new T.LineBasicMaterial({color:0x2a1a12,transparent:true,opacity:.85});
  const m={ink,face:metal(bronze,{glints:3}),side:metal([[0,'#3b2a20'],[.5,'#5c432f'],[1,'#33231a']]),dark:flat({color:0x2a1d16}),
   brass:metal([[0,'#7c5526'],[.35,'#ffe2a0'],[.6,'#c99648'],[1,'#6d4a22']],{glints:4}),shoe:metal([[0,'#4a3323'],[.3,'#c49560'],[.7,'#7d593b'],[1,'#3c291d']])};
  // Rails run sideways, so their stripes go up and down.
  const rail=(stops,x,glints=0)=>flat({map:made(painted(256,128,stops,{across:false,glints}),x)});
  level(new T.Mesh(new T.CircleGeometry(HEAD,144),flat({map:paint(room.ceil,4,6)})),HIGH+.16,s);
  level(new T.Mesh(new T.CircleGeometry(SILL+.05,144),flat({map:paint(room.floor,7,7),color:0xd8cfc8})),FLOOR,s);
  const hatch=flat({map:paint(room.hatch),transparent:true,depthWrite:false});
  for(let i=0;i<9;i++){const a=i*TAU/9,o=new T.Mesh(new T.PlaneGeometry(2.3,.47),hatch);o.position.copy(direction(a)).multiplyScalar(9.6);o.position.y=HIGH+.15;o.rotation.set(Math.PI/2,0,a);s.add(o)}
  // Small warm lamps set into the ceiling.
  const lamp=flat({map:made(gradient(128,128,g=>{const f=g.createRadialGradient(64,64,4,64,64,62);f.addColorStop(0,'#fffdf2');f.addColorStop(.22,'#ffe6ac');f.addColorStop(.3,'rgba(255,205,120,.55)');f.addColorStop(1,'rgba(255,190,100,0)');g.fillStyle=f;g.fillRect(0,0,128,128)})),transparent:true,depthWrite:false});
  for(let i=0;i<PANES/2;i++){const d=direction((i*2+1)*TAU/PANES).multiplyScalar(10.35);const o=level(new T.Mesh(new T.PlaneGeometry(.62,.62),lamp),HIGH+.14,s);o.position.x=d.x;o.position.z=d.z}
  const timber=rail([[0,'#4a2f20'],[.18,'#a8743f'],[.3,'#f0c585'],[.45,'#a06b3b'],[.85,'#5f3c26'],[1,'#2c1b12']],36,2);
  const stone=rail([[0,'#8b7c70'],[.5,'#6f6158'],[1,'#4b403a']],PANES);
  const panel=rail([[0,'#2f211b'],[.08,'#d0a266'],[.11,'#3a2a22'],[.2,'#6a5248'],[.75,'#4b3a35'],[.9,'#2f231f'],[1,'#1e1613']],PANES);
  const beam=rail([[0,'#2a1b13'],[.25,'#7a5538'],[.55,'#4a3222'],[.7,'#e0b472'],[.8,'#5a3d28'],[1,'#20140e']],PANES);
  // The head of the window and the foot it stands on.
  band(HEAD,HEAD,HIGH+.18,HIGH-.14,beam,s);hoop(HEAD-.05,HIGH+.17,.028,m.brass,s);hoop(HEAD-.06,HIGH-.13,.045,m.dark,s);
  band(SILL-.04,SILL-.08,LOW+.15,LOW,beam,s);hoop(SILL-.05,LOW+.15,.022,m.brass,s);
  level(new T.Mesh(new T.RingGeometry(SILL-.42,SILL+.14,PANES*6),stone),LOW,s);
  // A rounded wooden handrail on little brass brackets.
  hoop(SILL-.46,LOW+.02,.1,timber,s);hoop(SILL-.43,LOW-.11,.022,m.brass,s);
  hoop(SILL+.1,LOW+.005,.03,m.dark,s);
  band(SILL-.1,SILL-.1,LOW,FLOOR,panel,s);
  const glass=flat({map:glassTexture(),transparent:true,depthWrite:false});glass.map.wrapS=T.RepeatWrapping;glass.map.repeat.x=PANES;this.textures.push(glass.map);
  band(HEAD+.02,SILL+.02,HIGH,LOW,glass,s);
  for(let i=0;i<PANES;i++){
   const d=direction(i*TAU/PANES);
   mullion([d.x*(SILL-.05),LOW,d.z*(SILL-.05)],[d.x*(HEAD-.06),HIGH-.08,d.z*(HEAD-.06)],m,s);
  }
 }
 async load({cityA,cityB,mask}){
  const loader=new T.TextureLoader();
  try{
   const [a,b,m]=await Promise.all([cityA,cityB,mask].map(url=>loader.loadAsync(url)));
   if(!this.alive){[a,b,m].forEach(t=>t.dispose());return}
   this.textures.push(a,b,m);[a,b].forEach(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8});m.wrapS=T.RepeatWrapping;
   this.sky=new T.Mesh(wall(0,1,82,-8,130),new T.MeshBasicMaterial({map:skyTexture(),side:T.DoubleSide,depthWrite:false}));this.sky.renderOrder=-3;this.city.add(this.sky);
   this.time0={value:0};
   [[a,0],[b,.5]].forEach(([texture,start])=>{
    const material=new T.ShaderMaterial({vertexShader,fragmentShader:cityShader,uniforms:{city:{value:texture},mask:{value:m},time:this.time0,start:{value:start}},transparent:true,depthWrite:false,side:T.DoubleSide});
    const o=new T.Mesh(wall(start,start+.5,height(TOP),height(BOTTOM),R),material);o.renderOrder=-2;this.city.add(o);
   });
   this.steamRising(makePuff());this.ready=true;this.dirty=true;
  }catch(e){if(this.alive)console.warn('Panorama unavailable',e)}
 }
 sprite(texture){
  const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide}));o.renderOrder=-1;o.ratio=texture.image.width/texture.image.height;this.city.add(o);return o;
 }
 // Put a sprite on the painting. size is its width in panorama pixels.
 put(o,px,py,size,{flip=1,tilt=0,opacity=1,r=R-2}={}){
  o.position.copy(place(px,py,r));o.rotation.set(0,-azimuth(px),0);o.rotateZ(tilt);
  const w=size/FOCAL*r;o.scale.set(w*flip,w/o.ratio,1);o.material.opacity=opacity;o.visible=opacity>.004;
 }
 steamRising(puff){
  this.textures.push(puff);
  this.steam=[[590,905],[1475,800],[1790,945],[2340,935],[2990,820],[5190,860],[5560,890]].flatMap(([x,y],k)=>Array.from({length:4},(_,j)=>({x,y,k,j,o:this.sprite(puff)})));
 }
 animate(){
  const t=this.time;this.time0.value=t;
  for(const {x,y,k,j,o} of this.steam){const a=(t*.085+j/4+k*.13)%1;this.put(o,x+Math.sin(a*4+k)*6+a*26,y-a*74,15+a*42,{tilt:a*1.2+k,opacity:Math.sin(Math.PI*Math.min(1,a*1.04))*.42});}
 }
 resize(){
  const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),aspect=w/h;this.renderer.setSize(w,h,false);this.camera.aspect=aspect;
  this.camera.fov=aspect<1?64:56;this.pitch=-.05;this.along=aspect<1?.62:.9;this.camera.updateProjectionMatrix();this.dirty=true;
 }
 setMotion(motion){this.motion=motion;this.last=performance.now();}
 frame(now){
  if(!this.alive)return;const dt=Math.min(.12,(now-this.last)/1000);this.last=now;
  if(this.motion&&this.ready){this.time+=dt;this.yaw=(this.yaw-dt*TAU/TURN+TAU)%TAU;this.dirty=true;}
  if(this.ready&&this.dirty){
   this.animate();
   // Turned along the glass; the city is carried with us because it is far off.
   const ahead=direction(this.yaw),eye=direction(this.yaw+this.along).multiplyScalar(STAND);
   this.camera.position.copy(eye);this.camera.lookAt(eye.x+ahead.x,this.pitch,eye.z+ahead.z);this.city.position.copy(eye);
   this.renderer.render(this.scene,this.camera);this.renderer.domElement.style.visibility='visible';this.dirty=false;this.host.dataset.heading=((this.yaw/TAU*360+360)%360).toFixed(1);
  }
  this.raf=requestAnimationFrame(this.frame);
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();const gs=new Set(),ms=new Set(),ts=new Set(this.textures);this.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);if(m.map)ts.add(m.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
