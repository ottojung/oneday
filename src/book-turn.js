import * as T from 'three';

const W=12,H=12*941/1672,HALF=W/2,PI=Math.PI;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const paper=0xe7d6b5;
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.92});
const loadTexture=async url=>{const texture=await new T.TextureLoader().loadAsync(url);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture};
function crop(texture,offset,repeat){const t=texture.clone();t.offset.x=offset;t.repeat.x=repeat;t.needsUpdate=true;return t}
function block(root,w,h,d,x,y,z,m){const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;root.add(obj);return obj}
function plane(root,w,h,x,y,z,m){const obj=new T.Mesh(new T.PlaneGeometry(w,h),m);obj.rotation.x=-PI/2;obj.position.set(x,y,z);obj.receiveShadow=true;root.add(obj);return obj}
function artMaterial(texture,side=T.FrontSide,vertexColors=false){return new T.MeshBasicMaterial({map:texture,side,vertexColors});}
function deskTexture(){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const c=canvas.getContext('2d');c.fillStyle='#47372c';c.fillRect(0,0,512,512);let seed=73;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let k=0;k<240;k++){const y=rand()*512;c.strokeStyle='rgba(219,170,116,'+(rand()*.09)+')';c.lineWidth=.4+rand()*1.7;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(145,y+rand()*6,340,y-rand()*6,512,y);c.stroke()}const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,5);return t}
export class BookTurnRenderer{
 constructor(host,{from,to,forward,onDone,onError}){
  this.host=host;this.onDone=onDone;this.onError=onError;this.forward=forward;this.alive=true;this.textures=[];this.start=null;
  this.renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.4,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.domElement.style.opacity='0';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(0x342921);this.camera=new T.OrthographicCamera(-8,8,5,-5,.1,100);
  this.scene.add(new T.HemisphereLight(0xffebcc,0x80716a,2));const key=new T.DirectionalLight(0xffe7c1,2.4);key.position.set(-7,12,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-11,right:11,top:8,bottom:-8,near:1,far:28});key.shadow.normalBias=.03;this.scene.add(key);
  const ground=plane(this.scene,65,65,0,-.38,0,new T.MeshStandardMaterial({map:deskTexture(),roughness:1}));ground.receiveShadow=true;
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  Promise.all([loadTexture(from),loadTexture(to)]).then(([a,b])=>{if(!this.alive){a.dispose();b.dispose();return}this.textures.push(a,b);this.setup(a,b);this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame)}).catch(e=>{if(this.alive)this.onError(e)});
 }
 resize(){this.w=Math.max(1,this.host.clientWidth);this.h=Math.max(1,this.host.clientHeight);this.aspect=this.w/this.h;this.renderer.setSize(this.w,this.h,false);}
 setup(a,b){
  const root=new T.Group();this.scene.add(root);
  block(root,W+.56,.15,H+.53,0,-.24,0,mat(0x233e41));
  block(root,W+.42,.07,H+.39,0,-.14,0,mat(0x354d4d));
  block(root,W+.08,.29,H+.11,0,.015,0,mat(paper));
  for(let i=0;i<6;i++)block(root,W+.07,.008,H+.12,0,-.11+i*.045,0,mat(i%2?0xc1ae8d:0xe0cba7));
  block(root,.10,.16,H+.44,0,-.13,0,mat(0x334c49));
  this.map=(t,off,rep)=>{const x=crop(t,off,rep);this.textures.push(x);return x};
  this.oldLeft=this.map(a,0,.5);this.oldRight=this.map(a,.5,.5);this.newLeft=this.map(b,0,.5);this.newRight=this.map(b,.5,.5);
  const leftMap=this.forward?this.oldLeft:this.newLeft,rightMap=this.forward?this.newRight:this.oldRight;
  this.left=plane(root,HALF,H,-HALF/2,.185,0,artMaterial(leftMap));this.right=plane(root,HALF,H,HALF/2,.185,0,artMaterial(rightMap));
  this.crease=plane(root,.032,H,0,.199,0,new T.MeshBasicMaterial({color:0x352d25,transparent:true,opacity:.42,depthWrite:false}));
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=512;shadeCanvas.height=128;const c=shadeCanvas.getContext('2d');const grad=c.createLinearGradient(0,0,512,0);grad.addColorStop(0,'rgba(0,0,0,0.34)');grad.addColorStop(.55,'rgba(0,0,0,0.09)');grad.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=grad;c.fillRect(0,0,512,128);const sTex=new T.CanvasTexture(shadeCanvas);this.textures.push(sTex);this.shade=plane(root,HALF,H,this.forward?HALF/2:-HALF/2,.203,0,new T.MeshBasicMaterial({map:sTex,transparent:true,opacity:0,depthWrite:false}));if(!this.forward)this.shade.rotation.z=PI;
  const geometry=new T.PlaneGeometry(HALF,H,44,12);const pos=geometry.attributes.position;this.coords=Array.from({length:pos.count},(_,i)=>[(pos.getX(i)+HALF/2)/HALF,-pos.getY(i)]);geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(pos.count*3).fill(1),3));
  const front=this.forward?this.map(a,.5,.5):this.map(a,.5,-.5);
  const back=this.forward?this.map(b,.5,-.5):this.map(b,.5,.5);
  this.leaf=new T.Group();root.add(this.leaf);this.leaf.position.y=.218;
  this.front=new T.Mesh(geometry,artMaterial(front,this.forward?T.FrontSide:T.BackSide,true));this.back=new T.Mesh(geometry,artMaterial(back,this.forward?T.BackSide:T.FrontSide,true));this.leaf.add(this.front,this.back);this.geometry=geometry;
  this.bend(0);this.switchDone=false;
 }
 bend(p){
  // The leading edge curls before it crosses the spine. The twist across the
  // height preserves the sense of turning a real, pliable sheet of paper.
  const phase=this.forward?p:1-p,theta=PI*phase,curl=(this.forward?1:-1)*1.50*Math.sin(PI*p),pos=this.geometry.attributes.position,col=this.geometry.attributes.color;
  for(let i=0;i<pos.count;i++){const [u,z]=this.coords[i],twist=.20*Math.sin(PI*p)*(z/(H/2)),a=theta-curl*.56+twist,b=a+curl*u;
   const x=Math.abs(curl)<.00001?HALF*u*Math.cos(theta):HALF*(Math.sin(b)-Math.sin(a))/curl;
   const y=Math.abs(curl)<.00001?HALF*u*Math.sin(theta):HALF*(Math.cos(a)-Math.cos(b))/curl;
   pos.setXYZ(i,x,Math.max(0,y),z);
   const l=1-.17*Math.sin(PI*p)*(.35+.65*Math.cos(b*.85)**2);col.setXYZ(i,l,l*.993,l*.978);
  }
  pos.needsUpdate=true;col.needsUpdate=true;this.geometry.computeVertexNormals();this.geometry.computeBoundingSphere();
  this.shade.material.opacity=Math.sin(PI*p)*.79;
 }
 frame(now){
  if(!this.alive)return;if(this.start===null)this.start=now;
  const p=Math.min(1,(now-this.start)/2900);
  const pull=p<.26?smooth(p/.26):p>.74?1-smooth((p-.74)/.26):1;
  // Start and end in the illustrated spread; only the middle shows the book.
  const close=Math.min(H,W/this.aspect)*.995;
  const far=Math.max(H+4.1,(W+2.8)/this.aspect);
  const span=mix(close,far,pull);
  this.camera.left=-span*this.aspect/2;this.camera.right=span*this.aspect/2;this.camera.top=span/2;this.camera.bottom=-span/2;
  this.camera.position.set(mix(0,.55,pull),mix(14,12,pull),mix(.001,7.3,pull));this.camera.up.set(0,0,-1);this.camera.lookAt(0,.20,0);this.camera.updateProjectionMatrix();
  const turn=smooth((p-.28)/.43);this.bend(turn);
  this.crease.material.opacity=.45*pull;
  if(p>.72&&!this.switchDone){this.switchDone=true;this.host.classList.add('reveal-next');this.left.material.map=this.newLeft;this.right.material.map=this.newRight;this.leaf.visible=false;this.shade.visible=false;}
  this.renderer.domElement.style.opacity=String(Math.min(1,p/.075,(1-p)/.085));
  this.renderer.render(this.scene,this.camera);
  if(p===1){this.onDone();return}this.raf=requestAnimationFrame(this.frame);
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();this.scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});this.textures.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
