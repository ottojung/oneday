import * as T from 'three';
import {initialPieces,buildReplay} from './chess-game.js';
const ease=x=>x*x*(3-2*x);
const pos=(f,r)=>new T.Vector3(f-3.5,.20,3.5-r);
const profiles={
 p:[[0,0],[.23,0],[.26,.045],[.25,.10],[.17,.14],[.13,.24],[.11,.38],[.18,.41],[.15,.47],[.12,.50],[0,.50]],
 r:[[0,0],[.31,0],[.33,.06],[.30,.14],[.21,.19],[.19,.55],[.30,.60],[.30,.76],[0,.76]],
 n:[[0,0],[.30,0],[.32,.07],[.29,.14],[.20,.20],[.20,.33],[.24,.38],[0,.38]],
 b:[[0,0],[.29,0],[.31,.06],[.28,.14],[.20,.19],[.15,.33],[.12,.63],[.23,.68],[.20,.75],[.17,.76],[0,.76]],
 q:[[0,0],[.31,0],[.34,.06],[.31,.14],[.21,.21],[.15,.42],[.12,.74],[.24,.78],[.24,.86],[.18,.9],[.23,.99],[0,.99]],
 k:[[0,0],[.33,0],[.35,.07],[.32,.15],[.22,.22],[.16,.45],[.14,.79],[.25,.83],[.22,.92],[.15,.96],[0,.96]]
};
function mesh(geo,mat,parent,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat);o.castShadow=true;o.receiveShadow=true;o.position.set(x,y,z);parent.add(o);return o;
}
function lathe(points,mat,parent){return mesh(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),32),mat,parent);}
function piece(type,mat){
 const g=new T.Group();lathe(profiles[type],mat,g);
 const ball=(r,x,y,z)=>mesh(new T.SphereGeometry(r,20,14),mat,g,x,y,z);
 if(type==='p')ball(.158,0,.59,0);
 if(type==='r')for(let i=0;i<6;i++){const a=i*Math.PI/3;const m=mesh(new T.BoxGeometry(.17,.16,.16),mat,g,Math.sin(a)*.231,.78,Math.cos(a)*.231);m.rotation.y=a;}
 if(type==='b'){const o=ball(.19,0,.84,0);o.scale.y=1.42;ball(.055,0,1.11,0);}
 if(type==='q'){for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(.055,Math.sin(a)*.185,.99,Math.cos(a)*.185);}ball(.085,0,1.09,0);}
 if(type==='k'){mesh(new T.BoxGeometry(.095,.35,.09),mat,g,0,1.08,0);mesh(new T.BoxGeometry(.31,.095,.09),mat,g,0,1.15,0);}
 if(type==='n'){
  // A sculpted horse-head silhouette: neck, brow, muzzle and ears.
  const s=new T.Shape();s.moveTo(-.21,.26);s.lineTo(-.17,.61);s.quadraticCurveTo(-.26,.81,-.14,.96);s.lineTo(-.12,1.13);s.lineTo(-.025,.99);s.lineTo(.065,1.09);s.lineTo(.10,.94);s.quadraticCurveTo(.24,.85,.28,.74);s.lineTo(.33,.66);s.quadraticCurveTo(.31,.57,.18,.57);s.lineTo(.05,.62);s.lineTo(.16,.29);s.closePath();
  const o=mesh(new T.ExtrudeGeometry(s,{depth:.20,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,steps:1}),mat,g,0,0,-.10);
  o.rotation.y=Math.PI/2;
 }
 return g;
}
function woodTexture(light){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 g.fillStyle=light?'#d6ad73':'#633a27';g.fillRect(0,0,128,128);
 let seed=light?831:186;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<115;i++){g.strokeStyle=light?'rgba(88,47,26,'+(rand()*.13)+')':'rgba(235,163,91,'+(rand()*.17)+')';g.lineWidth=.3+rand()*1.7;const y=rand()*128;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(40,y+rand()*8,85,y-rand()*5,128,y);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.68,metalness:0});
export class ChessScene{
 constructor(host,{motion}){
  this.host=host;this.motion=motion;this.alive=true;this.time=0;this.last=performance.now();this.moveIndex=0;this.frames=buildReplay();this.pieces=initialPieces();this.objects=new Map();this.dirty=true;
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(36,1,.5,80);
  this.scene.add(new T.HemisphereLight(0xffe4b9,0x6c3d32,2.1));const lamp=new T.DirectionalLight(0xffddaa,2.35);lamp.position.set(-4,12,6);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);Object.assign(lamp.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:24});lamp.shadow.normalBias=.025;this.scene.add(lamp);
  const side=new T.DirectionalLight(0xefbc8c,.7);side.position.set(7,4,-6);this.scene.add(side);
  const rim=mat(0x49291e),edge=mat(0xb08251);
  const shadow=new T.Mesh(new T.PlaneGeometry(13,13),new T.ShadowMaterial({opacity:.27}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.145;shadow.receiveShadow=true;this.scene.add(shadow);
  mesh(new T.BoxGeometry(8.75,.27,8.75),rim,this.scene,0,0,0);mesh(new T.BoxGeometry(8.60,.065,8.60),edge,this.scene,0,.15,0);
  const light=new T.MeshStandardMaterial({map:woodTexture(true),roughness:.84}),dark=new T.MeshStandardMaterial({map:woodTexture(false),roughness:.84});
  const square=new T.BoxGeometry(1,.04,1);
  for(let r=0;r<8;r++)for(let f=0;f<8;f++)mesh(square,(f+r)%2?light:dark,this.scene,f-3.5,.18,3.5-r);
  const ivory=mat(0xd8af78),ebony=mat(0x3e281c);
  for(const p of this.pieces){const obj=piece(p.type,p.color==='w'?ivory:ebony);obj.position.copy(pos(p.file,p.rank));if(p.color==='b')obj.rotation.y=Math.PI;this.scene.add(obj);this.objects.set(p.id,obj);}
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),aspect=w/h;this.renderer.setSize(w,h,false);this.camera.aspect=aspect;const fit=Math.max(1,1.25/aspect);this.camera.position.set(0,11.6*fit,13.8*fit);this.camera.lookAt(0,.25,0);this.camera.updateProjectionMatrix();this.dirty=true;}
 setMotion(motion){this.motion=motion;this.last=performance.now();}
 setPosition(frame){const current=new Map(frame.pieces.map(p=>[p.id,p]));for(const [id,obj] of this.objects){const p=current.get(id);obj.visible=!!p;if(p){obj.position.copy(pos(p.file,p.rank));obj.scale.setScalar(1)}}}
 reset(){this.setPosition({pieces:this.pieces});this.moveIndex=0;this.time=0;}
 animateMove(m,t){
  const obj=this.objects.get(m.id),a=pos(...m.from),b=pos(...m.to);
  const travel=m.castle?Math.min(1,t/.54):m.capture?Math.min(1,t/.94):t;
  obj.position.lerpVectors(a,b,ease(travel));obj.position.y+=Math.sin(Math.PI*travel)*(m.knight?1.2:.16);
  if(m.capture){
   const target=this.objects.get(m.capture),v=Math.max(0,Math.min(1,(t-.28)/.63)),origin=pos(...m.to),off=origin.clone();
   off.x=origin.x<0?-5.6:5.6;off.z+=.35;target.position.lerpVectors(origin,off,ease(v));target.position.y+=Math.sin(Math.PI*v)*2.1;target.visible=v<.99;
  }
  if(m.castle){
   const rook=this.objects.get(m.castle.id),r=Math.max(0,Math.min(1,(t-.46)/.54));rook.position.lerpVectors(pos(...m.castle.from),pos(...m.castle.to),ease(r));rook.position.y+=Math.sin(Math.PI*r)*1.35;
  }
 }
 frame(now){
  if(!this.alive)return;const dt=Math.min(.1,(now-this.last)/1000);this.last=now;
  if(this.motion){this.time+=dt;const interval=1.45,start=1.45;const elapsed=this.time-start;
   if(elapsed>=0&&this.moveIndex<this.frames.length){
    const m=this.frames[this.moveIndex],t=Math.max(0,Math.min(1,(elapsed-this.moveIndex*interval)/.86));
    this.animateMove(m,t);this.dirty=true;
    if(elapsed>=(this.moveIndex+1)*interval){this.setPosition(m);this.moveIndex++;this.host.dataset.move=String(this.moveIndex);if(this.moveIndex===this.frames.length)this.host.dataset.finished='checkmate';}
   }
  }
  if(this.dirty){this.renderer.render(this.scene,this.camera);this.dirty=false;}
  this.raf=requestAnimationFrame(this.frame)
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();const geo=new Set(),mats=new Set(),maps=new Set();this.scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material){mats.add(o.material);if(o.material.map)maps.add(o.material.map)}});geo.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());maps.forEach(x=>x.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
