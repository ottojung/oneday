import * as T from 'three';

const W=12,H=12*941/1672,HALF=W/2,PI=Math.PI;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const paper=0xe7d6b5;
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.92});
const loadTexture=async url=>{const texture=await new T.TextureLoader().loadAsync(url);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;return texture};
function crop(texture,offset,repeat){const t=texture.clone();t.offset.x=offset;t.repeat.x=repeat;t.needsUpdate=true;return t}
function block(root,w,h,d,x,y,z,m){const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;root.add(obj);return obj}
function plane(root,w,h,x,y,z,m){const obj=new T.Mesh(new T.PlaneGeometry(w,h),m);obj.rotation.x=-PI/2;obj.position.set(x,y,z);obj.receiveShadow=true;root.add(obj);return obj}
function artMaterial(texture,side=T.FrontSide,vertexColors=false){return new T.MeshBasicMaterial({map:texture,side,vertexColors});}
export class BookTurnRenderer{
 constructor(host,{from,to,desk,forward,onDone,onError}){
  this.views=[from.view,to.view];
  this.host=host;this.onDone=onDone;this.onError=onError;this.forward=forward;this.alive=true;this.textures=[];this.start=null;
  this.renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;this.renderer.domElement.style.opacity='0';host.appendChild(this.renderer.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(0x342921);this.camera=new T.OrthographicCamera(-8,8,5,-5,.1,100);
  this.scene.add(new T.HemisphereLight(0xffebcc,0x80716a,2));const key=new T.DirectionalLight(0xffe7c1,2.4);key.position.set(-7,12,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-11,right:11,top:8,bottom:-8,near:1,far:28});key.shadow.normalBias=.03;this.scene.add(key);
  // The table: a painted still life, mirrored outwards for tall screens, with the book's shadow over it.
  const table=new T.MeshBasicMaterial({color:0x6b4a35,toneMapped:false});plane(this.scene,84,84*941/1672,0,-.39,0,table).receiveShadow=false;
  plane(this.scene,84,84*941/1672,0,-.38,0,new T.ShadowMaterial({opacity:.38}));
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  Promise.all([loadTexture(from.url),loadTexture(to.url),loadTexture(desk).catch(()=>null)]).then(([a,b,d])=>{if(!this.alive){a.dispose();b.dispose();d?.dispose();return}this.textures.push(a,b);if(d){d.wrapS=d.wrapT=T.MirroredRepeatWrapping;d.repeat.set(3,3);d.offset.set(1,1);this.textures.push(d);table.map=d;table.color.set(0xffffff);table.needsUpdate=true}this.setup(a,b);this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame)}).catch(e=>{if(this.alive)this.onError(e)});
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
  // The view is exactly on the page whenever the canvas is fading in or out.
  const pull=p<.28?smooth((p-.08)/.20):p>.72?1-smooth((p-.72)/.19):1;
  // Start and end exactly as the page is framed on screen; only the middle shows the book.
  const view=this.views[p<.5?0:1]||{x:0,y:0,height:Math.min(1,W/this.aspect/H)};
  const far=Math.max(H+5.2,(W+3.7)/this.aspect);
  const span=mix(view.height*H,far,pull),x=view.x*W*(1-pull),z=view.y*H*(1-pull);
  this.camera.left=-span*this.aspect/2;this.camera.right=span*this.aspect/2;this.camera.top=span/2;this.camera.bottom=-span/2;
  this.camera.position.set(x+mix(0,.55,pull),mix(14,12,pull),z+mix(.001,7.3,pull));this.camera.up.set(0,0,-1);this.camera.lookAt(x,.20,z);this.camera.updateProjectionMatrix();
  const turn=smooth((p-.28)/.43);this.bend(turn);
  this.crease.material.opacity=.45*pull;
  if(p>.72&&!this.switchDone){this.switchDone=true;this.host.classList.add('reveal-next');this.left.material.map=this.newLeft;this.right.material.map=this.newRight;this.leaf.visible=false;this.shade.visible=false;}
  this.renderer.domElement.style.opacity=String(Math.min(1,p/.075,(1-p)/.08));
  this.renderer.render(this.scene,this.camera);
  if(p===1){this.onDone();return}this.raf=requestAnimationFrame(this.frame);
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();this.scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});this.textures.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();}
}
