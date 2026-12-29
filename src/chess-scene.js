import * as T from 'three';
import {Game} from 'js-chess-engine';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const ease=x=>x*x*(3-2*x);
const FILES='ABCDEFGH';
const square=(f,r)=>FILES[f]+(r+1),coords=sq=>[FILES.indexOf(sq[0]),Number(sq[1])-1];
const place=sq=>pos(...coords(sq));
// The game is kept while the reader is on other pages.
let saved=null;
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
function lathe(points,mat,parent){return mesh(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),64),mat,parent);}
function piece(type,mat){
 const g=new T.Group();lathe(profiles[type],mat,g);
 const ball=(r,x,y,z)=>mesh(new T.SphereGeometry(r,32,24),mat,g,x,y,z);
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
// The small folding chess set in the date photos: satin black frame,
 // pale silver and charcoal squares, coordinate marks and a central seam.
function boardTexture(){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
 const pad=48,s=(1024-pad*2)/8;
 g.fillStyle='#222323';g.fillRect(0,0,1024,1024);g.strokeStyle='#aaa9a3';g.lineWidth=3;g.strokeRect(pad-5,pad-5,1024-2*pad+10,1024-2*pad+10);
 for(let row=0;row<8;row++)for(let f=0;f<8;f++){
  g.fillStyle=(f+7-row)%2?'#c5c6c1':'#232323';g.fillRect(pad+f*s,pad+row*s,s,s);
 }
 g.fillStyle='#bcbcb9';g.font='bold 23px sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<8;i++){
  const x=pad+(i+.5)*s;g.fillText(String.fromCharCode(97+i),x,1001);g.save();g.translate(x,23);g.rotate(Math.PI);g.fillText(String.fromCharCode(97+i),0,0);g.restore();
  const y=pad+(i+.5)*s;g.fillText(String(8-i),22,y);g.fillText(String(8-i),1002,y);
 }
 g.strokeStyle='rgba(13,13,13,.67)';g.lineWidth=3;g.beginPath();g.moveTo(512,0);g.lineTo(512,1024);g.stroke();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function cafeEnvironment(renderer){
 const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');
 const ambient=g.createLinearGradient(0,0,0,64);ambient.addColorStop(0,'#ceb08a');ambient.addColorStop(.5,'#6b4b35');ambient.addColorStop(1,'#482f27');g.fillStyle=ambient;g.fillRect(0,0,128,64);
 for(const [x,y,r] of [[25,15,15],[72,11,13],[110,24,18]]){const a=g.createRadialGradient(x,y,1,x,y,r);a.addColorStop(0,'#fff7df');a.addColorStop(.35,'#fae3b3');a.addColorStop(1,'#f5c78b00');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;
 const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(t);pmrem.dispose();t.dispose();return env;
}
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.68,metalness:0});
// The reader plays gold against js-chess-engine, which has the silver side.
export class ChessScene{
 constructor(host,{motion}){
  this.host=host;this.motion=motion;this.alive=true;this.last=performance.now();this.clock=0;this.idle=0;this.tweens=[];this.objects=new Map();this.selected=null;this.drag=null;this.hint=null;this.dirty=true;
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  // Draw at twice the screen's resolution or more, so edges stay smooth.
  this.renderer.setPixelRatio(Math.min(2.5,Math.max(2,devicePixelRatio||1)));this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(36,1,.5,80);
  // Something for the gold and silver to reflect.
  const pmrem=new T.PMREMGenerator(this.renderer);this.environment=pmrem.fromScene(new RoomEnvironment(),.04);pmrem.dispose();this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.8;
  this.scene.add(new T.HemisphereLight(0xfff0d8,0x6c3d32,1.2));const lamp=new T.DirectionalLight(0xffe2b8,1.8);lamp.position.set(-4,12,6);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);Object.assign(lamp.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:24});lamp.shadow.normalBias=.025;lamp.shadow.radius=3;this.scene.add(lamp);
  const side=new T.DirectionalLight(0xefbc8c,.7);side.position.set(7,4,-6);this.scene.add(side);
  this.buildBoard();
  this.gold=mat(0xd8a12c,.3,.9);this.silver=mat(0xe4e8ee,.28,.85);
  this.newGame(saved);
  this.buildMarks();
  this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),-.2);
  const el=this.renderer.domElement;el.style.touchAction='none';
  this.down=e=>this.pointerDown(e);this.move=e=>this.pointerMove(e);this.up=e=>this.pointerUp(e);
  el.addEventListener('pointerdown',this.down);el.addEventListener('pointermove',this.move);el.addEventListener('pointerup',this.up);el.addEventListener('pointercancel',this.up);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 buildBoard(){
  // The travel set we played with: a black folding board, gold and silver men.
  const rim=mat(0x141417,.4),edge=mat(0x2a2a30,.35);
  const shadow=new T.Mesh(new T.PlaneGeometry(13,13),new T.ShadowMaterial({opacity:.27}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.145;shadow.receiveShadow=true;this.scene.add(shadow);
  mesh(new T.BoxGeometry(8.75,.27,8.75),rim,this.scene,0,0,0);mesh(new T.BoxGeometry(8.60,.065,8.60),edge,this.scene,0,.15,0);
  const light=mat(0x8d9196,.55),dark=mat(0x0c0c0e,.55),tile=new T.BoxGeometry(1,.04,1);
  for(let r=0;r<8;r++)for(let f=0;f<8;f++)mesh(tile,(f+r)%2?light:dark,this.scene,f-3.5,.18,3.5-r);
  // The hinge the board folds along.
  mesh(new T.BoxGeometry(.035,.012,8.6),rim,this.scene,0,.2,0);
 }
 buildMarks(){
  const glow=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});
  const flat=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.rotation.x=-Math.PI/2;o.position.y=.215;o.visible=false;this.scene.add(o);return o};
  const ring=new T.RingGeometry(.36,.47,48),dot=new T.CircleGeometry(.16,32);
  this.fromMark=flat(ring,glow(0xffc93c));this.toMark=flat(ring,glow(0xffc93c));this.checkMark=flat(ring,glow(0xff3b30));
  this.dots=Array.from({length:28},()=>flat(dot,glow(0xffc93c)));
 }
 newGame(state){
  this.game=state?new Game(state):new Game();saved=this.game.exportJson();
  for(const o of this.objects.values())this.scene.remove(o);this.objects.clear();this.tweens=[];this.selected=null;this.hint=null;this.clearGhost();this.idle=0;this.overFor=0;
  for(const [sq,letter] of Object.entries(saved.pieces))this.addPiece(sq,letter);
  this.thinking=saved.turn==='black'?.7:0;this.dirty=true;
 }
 addPiece(sq,letter){
  const white=letter===letter.toUpperCase(),o=piece(letter.toLowerCase(),white?this.gold:this.silver);
  o.position.copy(place(sq));if(!white)o.rotation.y=Math.PI;o.userData.letter=letter;this.scene.add(o);this.objects.set(sq,o);return o;
 }
 tween(obj,to,{arc=.2,time=.5,delay=0,done}={}){this.tweens.push({obj,from:null,to,arc,time:this.motion?time:.001,t:-delay,done});}
 // Apply a legal move to the engine, then bring the pieces on the table into line with it.
 play(from,to,dragged){
  const before=saved.pieces,mover=this.objects.get(from);
  this.game.move(from,to);saved=this.game.exportJson();const after=saved.pieces;
  const gone=Object.keys(before).filter(sq=>sq!==from&&(sq===to||!after[sq]));
  this.objects.delete(from);
  for(const sq of gone){
   const victim=this.objects.get(sq);if(!victim)continue;this.objects.delete(sq);
   // A castling rook moves; anything else that left its square was taken.
   const king=before[from].toLowerCase()==='k'&&Math.abs(coords(from)[0]-coords(to)[0])===2;
   const home=king&&Object.keys(after).find(s=>!before[s]&&s!==to&&after[s]===before[sq]);
   if(home){this.objects.set(home,victim);this.tween(victim,place(home),{arc:1.1,delay:.25});}
   else this.tween(victim,place(sq).setY(1.6),{arc:.4,delay:.2,time:.35,done:()=>this.scene.remove(victim)});
  }
  this.objects.set(to,mover);
  const knight=before[from].toLowerCase()==='n';
  this.tween(mover,place(to),{arc:dragged?0:knight?1.2:.2,time:dragged?.12:.55,done:()=>{
   if(after[to]!==mover.userData.letter){this.scene.remove(mover);this.objects.delete(to);this.addPiece(to,after[to]);}
  }});
  this.selected=null;this.hint=null;this.clearGhost();this.idle=0;
  this.thinking=saved.turn==='black'&&!saved.isFinished?1:0;
 }
 reply(){
  const answer=new Game(saved).ai({level:2}).move,[from,to]=Object.entries(answer)[0];this.play(from,to);
 }
 targets(from){return this.game.moves()[from]||[];}
 point(e){
  const r=this.renderer.domElement.getBoundingClientRect();
  this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera);
 }
 squareUnder(e){
  this.point(e);
  // A tall piece counts as its own square.
  const hit=this.ray.intersectObjects([...this.objects.values()],true)[0];
  if(hit){let o=hit.object;while(o.parent&&o.parent!==this.scene)o=o.parent;for(const [sq,x] of this.objects)if(x===o)return sq;}
  const p=this.ray.ray.intersectPlane(this.plane,new T.Vector3());
  if(!p||Math.abs(p.x)>=4||Math.abs(p.z)>=4)return null;
  return square(Math.floor(p.x+4),Math.floor(4-p.z));
 }
 pointerDown(e){
  const sq=this.squareUnder(e);if(!sq)return;
  e.stopPropagation();this.idle=0;
  if(saved.isFinished){this.newGame();return}
  if(saved.turn!=='white'||this.tweens.length)return;
  if(this.selected){
   // The flat square, not a tall neighbour in front of it, may be what was meant.
   const p=this.ray.ray.intersectPlane(this.plane,new T.Vector3()),under=p&&Math.abs(p.x)<4&&Math.abs(p.z)<4?square(Math.floor(p.x+4),Math.floor(4-p.z)):null;
   const goal=this.targets(this.selected).find(t=>t===sq)||this.targets(this.selected).find(t=>t===under);
   if(goal){this.play(this.selected,goal);return}
  }
  this.drop();
  if(this.targets(sq).length){
   this.selected=sq;this.hint=null;this.clearGhost();this.drag={sq,x:e.clientX,y:e.clientY,moved:false};
   this.renderer.domElement.setPointerCapture(e.pointerId);this.objects.get(sq).position.y=.55;
  }
  this.dirty=true;
 }
 pointerMove(e){
  if(!this.drag){const sq=this.squareUnder(e);this.renderer.domElement.style.cursor=sq&&saved.turn==='white'&&(this.targets(sq).length||this.selected&&this.targets(this.selected).includes(sq))?'pointer':'default';return}
  e.stopPropagation();
  if(Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)>6)this.drag.moved=true;
  if(this.drag.moved){this.point(e);const p=this.ray.ray.intersectPlane(this.plane,new T.Vector3());if(p){this.objects.get(this.drag.sq).position.set(T.MathUtils.clamp(p.x,-4,4),.7,T.MathUtils.clamp(p.z,-4,4));this.dirty=true}}
 }
 pointerUp(e){
  if(!this.drag)return;e.stopPropagation();const {sq,moved}=this.drag;this.drag=null;
  if(!moved)return;
  this.point(e);const p=this.ray.ray.intersectPlane(this.plane,new T.Vector3()),to=p&&Math.abs(p.x)<4&&Math.abs(p.z)<4?square(Math.floor(p.x+4),Math.floor(4-p.z)):null;
  if(e.type==='pointerup'&&to&&this.targets(sq).includes(to))this.play(sq,to,true);else this.drop();
 }
 drop(){if(this.selected){this.objects.get(this.selected)?.position.copy(place(this.selected));this.selected=null;this.dirty=true}}
 clearGhost(){if(this.ghost){this.scene.remove(this.ghost);this.ghost.traverse(o=>o.material?.dispose());this.ghost=null}}
 // Left alone, the table shows a move to try: a see-through piece keeps making it.
 suggest(){
  const move=new Game(saved).ai({level:2}).move,[from,to]=Object.entries(move)[0];
  this.hint={from,to,t:0};this.clearGhost();
  this.ghost=this.objects.get(from).clone();this.ghost.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.55;o.material.depthWrite=false;o.castShadow=false}});this.scene.add(this.ghost);
 }
 marks(){
  const beat=this.motion?Math.sin(this.clock*4.5):0,put=(m,sq)=>{m.visible=!!sq;if(sq){const p=place(sq);m.position.x=p.x;m.position.z=p.z}};
  const from=this.selected||this.hint?.from;put(this.fromMark,from);put(this.toMark,this.selected?null:this.hint?.to);
  for(const m of [this.fromMark,this.toMark]){m.scale.setScalar(1+beat*.08);m.material.opacity=.75+beat*.25}
  const list=this.selected?this.targets(this.selected):[];this.dots.forEach((d,i)=>{put(d,list[i]);d.scale.setScalar(this.objects.has(list[i])?2.4:1+beat*.1)});
  const king=saved.check?Object.keys(saved.pieces).find(sq=>saved.pieces[sq]===(saved.turn==='white'?'K':'k')):null;put(this.checkMark,king);
 }
 resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),aspect=w/h;this.renderer.setSize(w,h,false);this.camera.aspect=aspect;const fit=Math.max(1,1.25/aspect);this.camera.position.set(0,10.3*fit,12.2*fit);this.camera.lookAt(0,.25,0);this.camera.updateProjectionMatrix();this.dirty=true;}
 setMotion(motion){this.motion=motion;this.last=performance.now();this.dirty=true;}
 frame(now){
  if(!this.alive)return;const dt=Math.min(.1,(now-this.last)/1000);this.last=now;this.clock+=dt;
  if(this.tweens.length){
   for(const w of [...this.tweens]){
    w.t+=dt;if(w.t<0)continue;w.from||=w.obj.position.clone();const k=Math.min(1,w.t/w.time);
    w.obj.position.lerpVectors(w.from,w.to,ease(k));w.obj.position.y+=Math.sin(Math.PI*k)*w.arc;
    if(k===1){this.tweens.splice(this.tweens.indexOf(w),1);w.done?.()}
   }
   this.dirty=true;
  }else if(this.thinking>0){this.thinking-=dt;if(this.thinking<=0)this.reply();}
  else if(saved.turn==='white'&&!saved.isFinished&&!this.selected){
   this.idle+=dt;if(!this.hint&&this.idle>1.2){this.suggest();this.dirty=true}
  }else if(saved.isFinished){this.overFor+=dt;if(this.overFor>12)this.newGame();}
  if(this.hint&&this.ghost){
   this.hint.t=this.motion?(this.hint.t+dt/1.7)%1:.6;const k=ease(Math.min(1,this.hint.t/.7));
   this.ghost.position.lerpVectors(place(this.hint.from),place(this.hint.to),k);this.ghost.position.y+=Math.sin(Math.PI*k)*.9+.05;this.ghost.visible=this.hint.t<.9;this.dirty=true;
  }
  if(this.selected&&this.motion)this.dirty=true;
  if(this.dirty){this.marks();this.renderer.render(this.scene,this.camera);this.dirty=false;this.host.dataset.turn=saved.turn;this.host.dataset.fen=String(saved.fullMove);}
  this.raf=requestAnimationFrame(this.frame)
 }
 dispose(){
  this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();this.clearGhost();
  const el=this.renderer.domElement;el.removeEventListener('pointerdown',this.down);el.removeEventListener('pointermove',this.move);el.removeEventListener('pointerup',this.up);el.removeEventListener('pointercancel',this.up);
  const geo=new Set(),mats=new Set([this.gold,this.silver]);this.scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mats.add(o.material)});geo.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());this.environment.dispose();this.renderer.dispose();el.remove();
 }
}
