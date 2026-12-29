import * as T from 'three';
const TAU=2*Math.PI;
const mat=(color,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
function ring(radius,y,width,material,scene){
 const ring=new T.Mesh(new T.TorusGeometry(radius,width,8,96),material);ring.rotation.x=Math.PI/2;ring.position.y=y;scene.add(ring);return ring;
}
function beam(a,b,width,depth,material,scene){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start);
 const mesh=new T.Mesh(new T.BoxGeometry(width,diff.length(),depth),material);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());scene.add(mesh);
}
function disk(inner,outer,y,material,scene){
 const mesh=new T.Mesh(new T.RingGeometry(inner,outer,96),material);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;scene.add(mesh);
}
function grain(color){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);let seed=72;for(let i=0;i<4500;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%256,y=(seed>>>8)%256;g.fillStyle=i%2?'#ffffff12':'#352c2111';g.fillRect(x,y,2,1);}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
export class LookoutScene{
 constructor(host,{image,motion}){
  this.host=host;this.motion=motion;this.yaw=TAU*.66;this.last=performance.now();this.alive=true;this.dirty=true;
  this.renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));this.renderer.domElement.style.visibility='hidden';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(0x6dabe4);this.camera=new T.PerspectiveCamera(58,1,.1,220);this.scene.add(new T.HemisphereLight(0xffefce,0xa6b2c6,2.0));const sun=new T.DirectionalLight(0xffe3b0,2.15);sun.position.set(-5,9,7);this.scene.add(sun);
  new T.TextureLoader().load(image,t=>{if(!this.alive){t.dispose();return}this.texture=t;t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;
   // A true 360-degree cylindrical projection, not a horizontally sliding image.
   const pano=new T.Mesh(new T.CylinderGeometry(100,100,128,160,1,true),new T.MeshBasicMaterial({map:t,side:T.BackSide}));pano.position.y=-12;this.scene.add(pano);this.ready=true;this.dirty=true;},undefined,()=>{});
  const bronze=mat(0x453b35),gold=mat(0xbb9466),silver=mat(0x7e7765),ceiling=new T.MeshStandardMaterial({map:grain('#d1bb9c'),side:T.DoubleSide,roughness:1}),floor=new T.MeshStandardMaterial({map:grain('#8b7b6b'),side:T.DoubleSide,roughness:.94});
  // The radiating, outward-sloped window supports and curved rails are
  // independent of the city texture, so they cross it with real perspective.
  disk(.2,6.55,2.60,ceiling,this.scene);disk(.2,5.35,-2.55,floor,this.scene);
  ring(6.3,2.54,.07,silver,this.scene);ring(5.28,-2.46,.09,bronze,this.scene);ring(5.26,-2.29,.045,gold,this.scene);ring(5.34,-1.94,.045,bronze,this.scene);ring(5.34,-1.90,.018,gold,this.scene);
  for(let i=0;i<16;i++){
   const a=i*TAU/16,c=Math.cos(a),s=Math.sin(a);
   beam([5.28*c,-2.49,5.28*s],[6.34*c,2.59,6.34*s],.067,.145,bronze,this.scene);
   beam([5.22*c,-2.47,5.22*s],[6.28*c,2.57,6.28*s],.025,.07,gold,this.scene);
   beam([5.26*c,-2.45,5.26*s],[5.34*c,-1.91,5.34*s],.036,.036,silver,this.scene);
  }
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame)
 }
 resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.dirty=true;}
 setMotion(motion){this.motion=motion;this.last=performance.now();}
 frame(now){if(!this.alive)return;let dt=Math.min(.12,(now-this.last)/1000);this.last=now;if(this.motion){this.yaw=(this.yaw+dt*TAU/58)%TAU;this.dirty=true;}
  if(this.ready&&this.dirty){this.camera.position.set(0,0,0);this.camera.lookAt(Math.sin(this.yaw),-.09,Math.cos(this.yaw));this.renderer.render(this.scene,this.camera);this.renderer.domElement.style.visibility='visible';this.dirty=false;this.host.dataset.heading=(this.yaw/TAU*360).toFixed(1);}
  this.raf=requestAnimationFrame(this.frame)
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();const gs=new Set(),ms=new Set(),ts=new Set();this.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){ms.add(o.material);if(o.material.map)ts.add(o.material.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
