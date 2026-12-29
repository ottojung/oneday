import * as T from 'three';

const PI=Math.PI, E=Math.sin;
const palette={paper:0xe9d9b8,ink:0x44362c,gold:0xd1aa63,navy:0x263c50};
const rng=(seed)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
function grain(ctx,w,h,seed=12,amount=.12){const r=rng(seed);for(let i=0;i<Math.floor(w*h/8);i++){ctx.fillStyle=r()>.48?'rgba(255,255,255,'+amount+')':'rgba(0,0,0,'+(amount*.7)+')';ctx.fillRect(r()*w,r()*h,1+r()*2,1)}}
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.88,metalness:0,...extra});
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function box(g,w,h,d,x,y,z,color,extra){return mesh(g,new T.BoxGeometry(w,h,d),typeof color==='number'?mat(color,extra):color,x,y,z)}
function cylinder(g,r1,r2,h,x,y,z,color,seg=20){return mesh(g,new T.CylinderGeometry(r1,r2,h,seg),typeof color==='number'?mat(color):color,x,y,z)}
function sphere(g,r,x,y,z,color,sx=1,sy=1,sz=1){const o=mesh(g,new T.SphereGeometry(r,16,12),typeof color==='number'?mat(color):color,x,y,z);o.scale.set(sx,sy,sz);return o}
function plane(g,w,h,m,x,y,z,flat=false){const o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);if(flat)o.rotation.x=-PI/2;return o}
function group(root,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);root.add(g);return g}
function line(g,points,color){const geo=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));const o=new T.Line(geo,new T.LineBasicMaterial({color}));g.add(o);return o}
function paperShape(g,pts,color,x=0,y=0,z=0,depth=.035){const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();return mesh(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),mat(color),x,y,z)}
function surface(color,seed=1){return mat(0xffffff,{map:tex(256,256,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);grain(c,w,h,seed,.17);for(let i=0;i<90;i++){const r=rng(seed+i);c.strokeStyle='rgba(95,65,35,.04)';c.beginPath();c.moveTo(0,r()*h);c.lineTo(w,r()*h);c.stroke()}})})}
function labelTexture(text,fg='#d7b473',bg='#25394a'){return tex(768,160,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);grain(c,w,h,7,.14);c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(10,10,w-20,h-20);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold 60px Georgia';c.fillText(text,w/2,h/2)})}
function label(g,text,w,h,x,y,z,fg,bg){return plane(g,w,h,mat(0xffffff,{map:labelTexture(text,fg,bg),side:T.DoubleSide}),x,y,z)}
function coverArt(){return tex(1024,1280,(c,w,h)=>{
 c.fillStyle='#283d47';c.fillRect(0,0,w,h);grain(c,w,h,76,.20);
 c.strokeStyle='#c8a96d';c.lineWidth=5;c.strokeRect(45,45,w-90,h-90);c.lineWidth=1.7;c.strokeRect(63,63,w-126,h-126);
 for(const x of [90,w-90])for(const y of [90,h-90]){c.beginPath();c.arc(x,y,13,0,2*PI);c.stroke();c.fillStyle='#c8a96d';c.fillRect(x-3,y-3,6,6)}
 c.textAlign='center';c.fillStyle='#d6b87e';c.font='25px Georgia';c.fillText('J A C K I E   &   V I T A L I K',w/2,145);
 c.font='80px Georgia';c.fillText('From One Sky',w/2,272);c.fillText('to Another',w/2,365);
 c.strokeStyle='#b89458';c.lineWidth=3;c.beginPath();c.arc(w/2,690,255,0,2*PI);c.stroke();c.lineWidth=1;c.beginPath();c.arc(w/2,690,240,0,2*PI);c.stroke();
 c.save();c.beginPath();c.arc(w/2,690,237,0,2*PI);c.clip();
 const gradient=c.createLinearGradient(0,455,0,930);gradient.addColorStop(0,'#3e5569');gradient.addColorStop(.56,'#283d47');gradient.addColorStop(1,'#65283c');c.fillStyle=gradient;c.fillRect(275,450,480,480);
 const r=rng(112);for(let i=0;i<65;i++){let x=282+r()*460,y=465+r()*440;c.fillStyle='rgba(230,197,130,'+(r()*.7+.12)+')';c.fillRect(x,y,2+r()*3,2+r()*3)}
 c.fillStyle='#9aabac';c.beginPath();c.moveTo(265,737);c.lineTo(360,620);c.lineTo(435,704);c.lineTo(545,576);c.lineTo(645,690);c.lineTo(720,625);c.lineTo(770,745);c.closePath();c.fill();
 c.fillStyle='#1d303a';for(let i=0;i<14;i++){const x=275+i*37,h=45+r()*100;c.fillRect(x,842-h,30,h)}c.fillRect(495,642,25,200);c.fillRect(476,640,63,18);c.fillRect(505,590,4,50);
 c.fillStyle='#d6b87e';for(let i=0;i<36;i++)c.fillRect(286+r()*445,795+r()*44,3,4);
 c.restore();c.fillStyle='#d6b87e';c.font='28px Georgia';c.fillText('28  DECEMBER  2026',w/2,1050);c.font='italic 29px Georgia';c.fillText('A little pop-up book',w/2,1105);
 })}
function facadeTexture(color,seed,night=false){return tex(128,256,(c,w,h)=>{let r=rng(seed);c.fillStyle=color;c.fillRect(0,0,w,h);grain(c,w,h,seed,.14);for(let y=10;y<h-4;y+=24)for(let x=8;x<w-12;x+=23){c.fillStyle=night?(r()>.65?'#f0c278':'#283d51'):(r()>.45?'#87a3b3':'#5e849a');c.fillRect(x,y,13,16);c.fillStyle='rgba(245,226,187,.5)';c.fillRect(x+6,y,1,16);c.fillRect(x,y+7,13,1)}c.strokeStyle='rgba(255,245,226,.26)';c.strokeRect(2,2,w-4,h-4)})}
function building(g,x,z,w,d,h,seed,night=false){const colors=night?['#33495a','#273b4e','#4b5562','#515668']:['#d4d3c5','#9ab4bf','#c0ad96','#7b9eae','#b1b8ae'];const color=colors[seed%colors.length];const m=mat(0xffffff,{map:facadeTexture(color,seed,night)});const side=mat(new T.Color(color).multiplyScalar(.83));const top=mat(new T.Color(color).multiplyScalar(1.05));const o=mesh(g,new T.BoxGeometry(w,h,d),[side,side,top,side,m,m],x,h/2,z);if(seed%4===0)box(g,w*.6,.11,d*.65,x,h+.05,z,0xb4b5a3);return o}
function mountain(g,x,z,w,h,col){return paperShape(g,[[-w/2,0],[-w*.25,h*.55],[-w*.11,h*.37],[w*.05,h],[w*.22,h*.68],[w*.31,h*.72],[w/2,0]],col,x,0,z,.055)}
function tree(g,x,z,s=1,c=0x446c60){const a=group(g,x,0,z);a.scale.setScalar(s);cylinder(a,.043,.06,.65,0,.32,0,0x594437,8);for(let i=0;i<3;i++){const o=cylinder(a,0,.42-i*.07,.63,0,.48+i*.29,0,c,6);o.rotation.y=i*.4}return a}
function person(g,x,z,coat=0x8a4e47,head=0xd3b18e,scale=1){const a=group(g,x,0,z);a.scale.setScalar(scale);const dark=0x30333a;box(a,.13,.33,.13,-.085,.2,0,dark);box(a,.13,.33,.13,.085,.2,0,dark);box(a,.15,.08,.23,-.085,.055,.035,0x332a27);box(a,.15,.08,.23,.085,.055,.035,0x332a27);const body=cylinder(a,.18,.24,.43,0,.52,0,coat,9);body.scale.z=.65;sphere(a,.16,0,.87,0,head,.88,1,.82);for(const dir of [-1,1]){const arm=box(a,.11,.30,.11,dir*.23,.51,0,coat);arm.rotation.z=dir*.16}return a}
function harbor(g,anim){
 const sky=group(g,0,0,-3.1);
 mountain(sky,-3.4,0,5.2,2.25,0x8ca9b7);mountain(sky,.6,.08,5.6,2.7,0x7798a9);mountain(sky,3.5,.12,4.7,2.1,0x9fb5bb);
 for(const [x,y] of [[-3.14,2.25],[.88,2.7],[3.74,2.1]])paperShape(sky,[[-.48,0],[0,.64],[.48,0],[.13,.13],[-.05,.05],[-.24,.17]],0xf5f0dc,x,y-.64,.065,.012);
 const water=plane(g,11.5,2.3,mat(0x779dad,{roughness:.67}),0,.02,-1.9,true);
 const r=rng(71);for(let i=0;i<46;i++){const x=r()*10.8-5.4,z=-2.9+r()*1.75;const o=box(g,.12+r()*.55,.009,.025,x,.037,z,0xb6d0d2);anim.push(t=>o.scale.x=.7+.3*E(t*.6+i))}
 box(g,11.45,.04,3.8,0,.026,.9,0xb7bdad);
 for(let i=0;i<19;i++){const row=i<10?0:1;const j=i%10,x=-5.1+j*1.11+(row?.26:0),z=row?.94:-.35;if(Math.abs(x)<1.32&&row)continue;building(g,x,z,.55+r()*.3,.55+r()*.30,.6+r()*(row?1.5:1.8),i,false)}
 for(let i=0;i<9;i++){const x=-5.2+i*1.28;tree(g,x,2.38,.53)}
 const tower=group(g,0,0,.65);
 box(tower,1.65,1.1,1.3,0,.55,0,0xb3a996);box(tower,.92,2.45,.82,0,1.98,0,0xddd3bb);
 for(let i=0;i<7;i++)box(tower,.52,.03,.02,0,1.07+i*.29,.421,0x7793a2);
 cylinder(tower,.72,.53,.23,0,3.32,0,0xc5c2af);cylinder(tower,1.05,.78,.21,0,3.55,0,0x9da6a1);
 cylinder(tower,1.05,1.05,.36,0,3.84,0,0x446983,32);
 for(let i=0;i<24;i++){let a=i*2*PI/24;let b=box(tower,.043,.38,.045,Math.cos(a)*1.056,3.84,Math.sin(a)*1.056,0xe3d5b8);b.rotation.y=-a}
 cylinder(tower,.86,1.08,.12,0,4.08,0,0xe6dac1);cylinder(tower,.055,.09,.58,0,4.42,0,0xa1aaa4);
 sphere(tower,.07,0,4.74,0,0xe9dbb0);
 const lift=box(tower,.21,.32,.23,.47,1.25,.44,0x769bad);anim.push(t=>lift.position.y=1.25+(1+E(t*.75-PI/2))*.86);
 const a=person(tower,-.32,1.03,0x8c5047,0xd3b08d,.5);a.position.y=3.67;const b=person(tower,.30,1.03,0x496875,0xd0aa86,.5);b.position.y=3.67;
 // Small paper sun and daylight halo.
 const sun=mesh(sky,new T.CircleGeometry(.35,40),mat(0xffe8ae,{emissive:0x765020,emissiveIntensity:.22}),4.7,2.86,.25);sun.castShadow=false;
 label(g,'VANCOUVER LOOKOUT',3.6,.34,0,.38,2.68,'#393a32','#ebd9ad').rotation.x=-PI/3;
}
function woodFloor(g,kind='light'){const color=kind==='dark'?'#9b6c4b':'#b88b62';const t=tex(1024,640,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);const r=rng(90);for(let i=0;i<28;i++){let x=i*w/28;c.fillStyle='rgba('+(i%2?'255,238,186,':'67,36,24,')+(r()*.12)+')';c.fillRect(x,0,w/28,h);c.strokeStyle='#77523b';c.lineWidth=2;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();for(let j=0;j<4;j++){let y=r()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+w/28,y);c.stroke()}}grain(c,w,h,46,.08)});plane(g,11.2,6.25,mat(0xffffff,{map:t}),0,.025,0,true);}
function rug(g,x,z,w,d,col='#6e332d'){const t=tex(512,512,(c,W,H)=>{c.fillStyle=col;c.fillRect(0,0,W,H);c.strokeStyle='#d7b58c';c.lineWidth=4;for(let i=14;i<40;i+=8)c.strokeRect(i,i,W-2*i,H-2*i);for(let x=50;x<W-40;x+=48)for(let y=50;y<H-40;y+=48){c.fillStyle='#c9a274';c.beginPath();c.moveTo(x,y-15);c.lineTo(x+13,y);c.lineTo(x,y+15);c.lineTo(x-13,y);c.closePath();c.fill();c.fillStyle=col;c.fillRect(x-4,y-4,8,8)}grain(c,W,H,78,.15)});plane(g,w,d,mat(0xffffff,{map:t}),x,.034,z,true)}
function chair(g,x,z,angle=0,color=0x694b36,seat=0x9a443f){const a=group(g,x,0,z);a.rotation.y=angle;for(let dx of [-.22,.22])for(let dz of [-.22,.22])box(a,.07,.48,.07,dx,.25,dz,color);box(a,.53,.09,.53,0,.52,0,seat);for(let dx of [-.22,.22])box(a,.075,.56,.07,dx,.77,-.23,color);box(a,.52,.11,.08,0,1.02,-.23,color);for(let i=-1;i<=1;i++)box(a,.065,.31,.05,i*.13,.78,-.23,color);return a}
function table(g,x,z,w=2.35,d=1.15,cloth=null){let a=group(g,x,0,z);for(let dx of [-w*.42,w*.42])for(let dz of [-d*.39,d*.39])box(a,.10,.77,.10,dx,.4,dz,0x52382a);box(a,w,.11,d,0,.83,0,0x694931);if(cloth){box(a,w+.03,.035,d+.03,0,.906,0,cloth);for(const q of [-1,1]){box(a,.04,.24,d+.04,q*w/2,.78,0,cloth);box(a,w+.04,.24,.035,0,.78,q*d/2,cloth)}}return a}
function seated(g,x,z,angle,coat,head=0xd4b08c){const a=group(g,x,.51,z);a.rotation.y=angle;cylinder(a,.18,.22,.47,0,.31,0,coat,9).scale.z=.68;sphere(a,.16,0,.7,0,head,.9,1,.83);for(const s of [-1,1]){box(a,.13,.13,.31,s*.10,-.03,.16,0x3b3835);box(a,.11,.13,.35,s*.2,.27,.23,coat)}return a}
function picture(g,x,y,z,w,h,seed){let r=rng(seed);box(g,w+.07,h+.07,.08,x,y,z,0x604431);box(g,w,h,.09,x,y,z+.008,0xcebd99);const a=tex(128,128,(c,W,H)=>{c.fillStyle='#e0c597';c.fillRect(0,0,W,H);grain(c,W,H,seed,.2);c.fillStyle='#9b7c5a';c.fillRect(0,82,W,46);for(let i=0;i<5;i++){let q=r()*95;c.fillStyle=['#514e48','#aa6b46','#7c6751'][i%3];c.fillRect(q,40+r()*35,13+r()*15,38+r()*10)}c.fillStyle='#cda877';c.beginPath();c.arc(101,26,12,0,2*PI);c.fill()});plane(g,w*.83,h*.83,mat(0xffffff,{map:a}),x,y,z+.06)}
function windowPanel(g,x,y,z,w,h,night=true){box(g,w+.14,h+.15,.11,x,y,z,0x705643);box(g,w,h,.115,x,y,z+.01,night?0x182a3e:0x92b7bb);for(const k of [-1,1])box(g,.045,h,.055,x+k*w*.16,y,z+.09,0xe4d6b9);box(g,w,.05,.055,x,y,z+.09,0xe4d6b9);box(g,w+.19,.075,.19,x,y-h/2-.045,z+.07,0xc7ae87)}
function chandelier(g,x,z,height=3.8){const a=group(g,x,height,z);cylinder(a,.018,.018,.59,0,-.29,0,0x9e8450,8);sphere(a,.11,0,-.58,0,0xc39b55);for(let i=0;i<5;i++){let q=2*PI*i/5;const xx=.25*Math.cos(q),zz=.25*Math.sin(q);line(a,[[0,-.57,0],[xx,-.70,zz],[xx,-.56,zz]],0xa8895b);const glow=mat(0xffe5b6,{emissive:0xffbd65,emissiveIntensity:.75});sphere(a,.065,xx,-.48,zz,glow,.65,1.3,.65);sphere(a,.045,xx,-.76,zz,0xe7ddc8,.65,1.4,.65)}return a}
function cup(g,x,y,z,color=0xece1c7){cylinder(g,.10,.075,.13,x,y+.065,z,color,16);cylinder(g,.09,.09,.012,x,y+.132,z,0x593b2b,16);const handle=mesh(g,new T.TorusGeometry(.065,.018,8,18),mat(color),x+.10,y+.07,z);return handle}
function plate(g,x,z,y=.93){cylinder(g,.24,.19,.037,x,y,z,0xf3e5c9,24);cylinder(g,.18,.18,.014,x,y+.023,z,0xcab89c,24)}
function folk(g,x,y,z,w,h){const t=tex(512,128,(c,W,H)=>{c.fillStyle='#e6d9b9';c.fillRect(0,0,W,H);const u=8;for(let i=0;i<10;i++)for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){if(Math.abs(dx)+Math.abs(dy)===5||Math.abs(dx)+Math.abs(dy)===3||(!dx&&!dy)){c.fillStyle=(i%2?'#672d2c':'#a23d3b');c.fillRect(i*51+25+dx*u/2,64+dy*u/2,u/2,u/2)}}c.fillStyle='#343735';c.fillRect(0,11,W,3);c.fillRect(0,H-14,W,3);grain(c,W,H,26,.12)});return plane(g,w,h,mat(0xffffff,{map:t}),x,y,z)}
function kozak(g,anim){
 woodFloor(g);rug(g,0,.7,6,3.6,'#665b48');box(g,11.35,3.55,.12,0,1.78,-3.03,0xe6d3b2);box(g,11.35,.2,.18,0,.12,-2.94,0x674d3b);box(g,11.35,.12,.17,0,3.45,-2.93,0x886e53);
 folk(g,0,2.9,-2.94,10.7,.36);label(g,'KOZAK',3.2,.58,0,2.16,-2.91,'#f2dca6','#303f34');
 for(const x of [-4.2,4.2]){windowPanel(g,x,1.8,-2.92,1.55,1.6,false);box(g,1.5,.09,.38,x,.88,-2.7,0x694631)}
 for(const x of [-3.25,3.25]){const a=group(g,x,0,-1.85);table(a,0,0,1.35,.75);chair(a,-.92,0,-PI/2,0x634537,0x647268);chair(a,.92,0,PI/2,0x634537,0x647268)}
 for(let i=0;i<3;i++)chandelier(g,-3+i*3,-.7,3.5);
 const a=table(g,0,.95,2.9,1.65);chair(g,-1.8,.95,-PI/2,0x634537,0x46615b);chair(g,1.8,.95,PI/2,0x634537,0x46615b);
 seated(g,-1.8,.95,PI/2,0x8e5148);seated(g,1.8,.95,-PI/2,0x446874);
 for(const x of [-.85,.85]){plate(a,x,0);for(let i=0;i<4;i++){const q=i*PI/2;const o=sphere(a,.085,x+Math.cos(q)*.12,.97,Math.sin(q)*.12,0xdca972,1.25,.55,.65);o.rotation.y=q}}
 const bowl=cylinder(a,.26,.14,.16,0,.99,-.28,0xe6d8bd,24);cylinder(a,.235,.235,.012,0,1.076,-.28,0x9d4540,24);sphere(a,.058,.02,1.09,-.27,0xe9dbc1,1,.2,1);cup(a,-1.03,.9,-.53);cup(a,1.03,.9,-.53);
 const steam=group(a,0,1.13,-.28);for(let i=0;i<8;i++){const m=mat(0xfaf4e6,{transparent:true,opacity:.17,depthWrite:false});const p=sphere(steam,.058,0,0,0,m,1.3,1.6,1);anim.push(t=>{let q=(t*.36+i/8)%1;p.position.set(.1*E(q*8+i),q*.55,.065*E(q*4));p.scale.setScalar(.6+q);m.opacity=.16*(1-q)})}
 folk(g,0,.35,2.72,5.3,.38).rotation.x=-PI/3;
}
function chess(g,x,y,z){const a=group(g,x,y,z);const size=.11;box(a,1,.055,1,0,0,0,0x704e35);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)box(a,size,.014,size,(i-3.5)*size,.035,(j-3.5)*size,(i+j)%2?0x79583f:0xe4d3ad);
 const positions=[[0,0,2],[2,0,3],[4,0,4],[7,0,2],[1,1,1],[2,2,1],[3,3,1],[5,1,1],[6,1,1],[0,7,2],[3,7,4],[5,7,3],[7,7,2],[0,6,1],[2,6,1],[4,4,1],[6,5,1],[7,6,1]];
 for(const [i,j,k] of positions){const xx=(i-3.5)*size,zz=(j-3.5)*size,c=j<4?0xe2d4b8:0x37302d,h=.06+k*.025;cylinder(a,.038,.043,.019,xx,.052,zz,c,12);cylinder(a,.021,.031,h,xx,.066+h/2,zz,c,10);sphere(a,.023+k*.003,xx,.07+h,zz,c,.9,1,.9);if(k===4)box(a,.012,.035,.012,xx,.103+h,zz,c)}
 return a}
function bookcase(g,x,z){box(g,1.17,2.1,.36,x,1.05,z,0x694a36);box(g,1.03,1.94,.04,x,1.05,z+.205,0x3e2f26);let r=rng(90);for(let i=0;i<4;i++){let y=.23+i*.47;box(g,1.03,.05,.37,x,y,z+.03,0x9a6b49);for(let j=0;j<7;j++){let h=.19+r()*.18;box(g,.10,h,.18,x-.44+j*.14,y+.026+h/2,z+.10,[0x8c6449,0xa0895d,0x6d7b72,0xb59777,0x9a5350][Math.floor(r()*5)])}}}
function armchair(g,x,z,angle=0){const a=group(g,x,0,z);a.rotation.y=angle;box(a,.66,.2,.58,0,.28,0,0x5d829b);box(a,.67,.63,.17,0,.52,-.28,0x658da6);for(const s of [-1,1]){box(a,.13,.35,.61,s*.29,.47,0,0x668aa2);box(a,.08,.21,.08,s*.24,.12,.22,0x594434)}box(a,.36,.31,.085,0,.55,-.16,0xbd7350);return a}
function cittadella(g,anim){
 woodFloor(g,'dark');rug(g,-.25,.35,7.9,4.4,'#713f38');
 // Cutaway room based on the supplied interior photo: framed cream walls,
 // dark windows, timber furniture, red table runner and blue upholstered seating.
 box(g,11.15,3.65,.13,0,1.825,-3.05,0xf0dfbe);box(g,.14,3.65,4.45,-5.53,1.825,-.82,0xf0dfbe);box(g,.14,3.65,2.1,5.53,1.825,-2.05,0xead7b6);
 for(const y of [.17,3.49])box(g,11.1,.075,.05,0,y,-2.96,0xc8af83);
 windowPanel(g,-3.0,1.99,-2.95,1.35,1.72,true);windowPanel(g,4.22,1.99,-2.95,.95,1.55,true);
 box(g,1.4,2.65,.13,5.15,1.34,-2.86,0xd5c7aa);windowPanel(g,5.11,1.97,-2.76,.69,.86,true);sphere(g,.047,5.59,1.05,-2.71,0xa98a58);
 picture(g,-4.5,2.22,-2.84,.74,.98,10);picture(g,-4.51,1.30,-2.84,.53,.45,11);picture(g,-1.84,2.38,-2.84,.47,.65,12);picture(g,-1.84,1.65,-2.84,.45,.56,13);
 const frame=picture;frame(g,.04,2.40,-2.84,.44,.48,14);
 bookcase(g,1.22,-2.78);bookcase(g,2.48,-2.78);
 const cabinet=group(g,4.20,0,-1.92);box(cabinet,1.12,1.2,.57,0,.6,0,0x6c5039);box(cabinet,1.16,.08,.64,0,1.23,0,0xb1875d);
 for(let i=0;i<5;i++){cylinder(cabinet,.036,.055,.34,-.38+i*.19,1.45,0,[0x5b7759,0x927e5c,0x9b5a48][i%3],10)}
 armchair(g,-4.26,.1,PI/2);armchair(g,-3.45,1.52,PI*1.4);const side=table(g,-4.44,1.25,.72,.66);cup(side,0,.9,0);
 const a=table(g,0,.15,3.5,1.48,0x8b2e39);
 for(const x of [-1.18,0,1.18]){chair(g,x,-.92,PI,0x6e4d36,0x8b3438);chair(g,x,1.22,0,0x6e4d36,0x8b3438)}
 seated(g,-.15,-.92,0,0x8e5148);seated(g,.12,1.22,PI,0x446874);
 const board=chess(a,0,.965,0);board.rotation.y=.10;cup(a,-1.26,.93,-.38);cup(a,1.25,.93,.43);
 for(const x of [-3.8,0,3.8])chandelier(g,x,-.39,3.75);
 // Under the chandelier, very subtle glints on its hanging crystals.
 const p=mat(0xffe8c0,{emissive:0xda8c3d,emissiveIntensity:.3});const dot=sphere(g,.035,0,3.22,-.39,p);anim.push(t=>p.emissiveIntensity=.27+.12*E(t*1.1));
 label(g,'CAFFÈ CITTADELLA',3.7,.32,0,.32,2.67,'#533c31','#ead4b1').rotation.x=-PI/3;
}
function seawall(g,anim){
 // South shore of False Creek, facing downtown; no public artwork sign.
 const w=plane(g,11.5,3.9,mat(0x253b50,{roughness:.5}),0,.02,-1.08,true);
 const land=box(g,11.5,.065,2.2,0,.036,2.0,0x8d8e82);
 box(g,11.5,.11,.11,0,.079,.9,0x555d60);box(g,11.5,.075,.15,0,.09,3.06,0x656c5f);
 let r=rng(155);
 for(let i=0;i<21;i++){let x=-5.4+i*.52,z=-2.92-r()*.18,h=.72+r()*2.0;building(g,x,z,.47,.49,h,i,true);
  for(let j=0;j<6;j++){let zz=-2.57+j*.39+r()*.1;const ref=box(g,.10+r()*.12,.01,.03,x+(r()-.5)*.2,.042,zz,[0xa89063,0x607e92,0xc8a26e][i%3]);anim.push(t=>{ref.scale.x=.6+.4*(.5+.5*E(t*1.1+i+j));})}
 }
 // A distant bridge profile and a few small boats.
 const bridge=group(g,4.28,0,-1.85);box(bridge,1.8,.08,.33,0,.65,0,0x77828a);for(let x of [-.72,.72])box(bridge,.085,.66,.11,x,.33,0,0x797a72);
 for(let i=0;i<4;i++){const a=group(g,-3.7+i*.9,.045,-1.53+i*.13);paperShape(a,[[-.32,.10],[-.22,0],[.25,0],[.34,.1]],0xc4b8a2,0,0,0,.17);box(a,.28,.09,.19,0,.15,.06,0xe4d7b6);if(i%2===0){box(a,.025,.64,.025,0,.37,.06,0xaea995);line(a,[[0,.64,.06],[-.28,.12,.06],[0,.12,.06]],0x8f9ca4)}anim.push(t=>a.position.y=.045+.012*E(t+i))}
 for(let i=0;i<6;i++){let x=-5.05+i*2.02;const pole=group(g,x,0,1.07);cylinder(pole,.032,.038,1.45,0,.73,0,0x3e4548,8);box(pole,.22,.06,.13,.061,1.45,0,0x525953);sphere(pole,.085,.067,1.40,0,mat(0xffdf9c,{emissive:0xffb760,emissiveIntensity:.8}),1.2,.45,.7);const gl=plane(g,.48,.38,new T.MeshBasicMaterial({color:0xeac77f,transparent:true,opacity:.12,depthWrite:false}),x+.06,.084,1.07,true);gl.castShadow=false}
 for(const x of [-5.0,-3.8,4.5,5.1])tree(g,x,2.75,.67,0x3e554f);
 for(let i=0;i<37;i++){let x=-5.6+r()*11.2,z=-2.6+r()*3.35;let o=box(g,.19+r()*.39,.008,.016,x,.044,z,0x5e7c8d);anim.push(t=>o.scale.x=.62+.38*E(t*.9+i))}
 const a=person(g,-.43,1.8,0x8e5047,0xd3b18c,1.15),b=person(g,.30,1.8,0x476879,0xd3b18c,1.15);a.rotation.y=PI/5;b.rotation.y=-PI/5;
 anim.push(t=>{const drift=.16*E(t*.54);a.position.x=-.43+drift;b.position.x=.30+drift;a.position.y=.025*(1+E(t*3.2));b.position.y=.025*(1+E(t*3.2+1))});
}
function redSky(g,anim){
 // A ceiling projection, not a recreation of a room. Shader renders drifting
 // overlapping crimson caustics and tiny stars across the full paper spread.
 const uniforms={time:{value:0}};const m=new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 varying vec2 vUv;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
 float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.07+vec2(19.1,7.2);a*=.51;}return v;}
 void main(){vec2 p=(vUv-.5)*vec2(2.0,1.12);float t=time*.055;
 vec2 q=vec2(fbm(p*2.+vec2(t,-t*.4)),fbm(p*2.1+vec2(10.,t*.5)));
 float cloud=fbm(p*3.2+q*3.2+vec2(-t,t*.31));float ribbons=pow(.5+.5*sin((cloud+q.x*.35)*17.+t*2.),5.);
 float g=smoothstep(.37,.79,cloud)*.82+ribbons*.17;float vign=1.-smoothstep(.18,1.08,length(p*vec2(.76,.94)));
 vec3 col=vec3(.020,.006,.014)+vec3(.75,.023,.052)*g*g*vign+vec3(.52,.055,.023)*ribbons*g*vign;
 vec2 cells=vUv*vec2(144.,87.);vec2 k=floor(cells);float h=hash(k);float star=1.-smoothstep(.025,.105,length(fract(cells)-vec2(.5)));float blink=.54+.46*sin(time*.5+h*30.);col+=vec3(1.,.25,.18)*star*step(.981,h)*blink*vign;
 gl_FragColor=vec4(col,1.);
 }
 `});const art=plane(g,11.5,6.5,m,0,.055,0,true);art.castShadow=false;art.receiveShadow=false;anim.push(t=>uniforms.time.value=t);
}
function pageArt(g,color,night=false){const page=surface(color,4);box(g,5.79,.13,6.77,-2.94,.16,0,page);box(g,5.79,.13,6.77,2.94,.16,0,page);
 for(const x of [-2.94,2.94]){const border=tex(512,640,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle=night?'rgba(178,162,128,.3)':'rgba(128,99,55,.42)';c.lineWidth=1.5;c.strokeRect(11,11,w-22,h-22);c.strokeRect(17,17,w-34,h-34)});const o=plane(g,5.76,6.74,new T.MeshBasicMaterial({map:border,transparent:true,depthWrite:false}),x,.23,0,true);o.castShadow=false}
 box(g,.055,.045,6.76,0,.221,0,night?0x52413d:0x9c8062);
}
function openBook(root){const base=group(root);box(base,12.1,.19,7.12,0,-.16,0,0x283b42);for(let i=0;i<6;i++){box(base,11.82,.026,6.86,0,-.045+i*.025,0,i%2?0xc6b494:0xe1ceb0)}box(base,.16,.21,7.08,0,-.11,0,0x30424a);return base;}
function closedBook(root){const c=group(root);box(c,6.03,.18,7.1,0,-.09,0,0x253a43);for(let i=0;i<8;i++)box(c,5.85,.035,6.89,0,.025+i*.035,0,i%2?0xc0b092:0xe8d9ba);box(c,6.05,.15,7.1,0,.38,0,0x2b424b);box(c,.18,.59,7.15,-3.04,.15,0,0x253640);const art=plane(c,5.98,7.03,mat(0xffffff,{map:coverArt()}),0,.465,0,true);art.castShadow=false;return c;}
function disposeGroup(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){if(!m)continue;for(const key of ['map','emissiveMap','normalMap','roughnessMap'])m[key]?.dispose();m.dispose()}})}
export class BookStage{
 constructor(host,{motion=true,onBusy=()=>{}}={}){
  this.host=host;this.motion=motion;this.onBusy=onBusy;this.busy=false;this.page=0;this.alive=true;this.t=0;this.dirty=true;
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-8,8,5,-5,.1,100);this.camera.position.set(0,10.7,13);this.camera.lookAt(0,.75,0);
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;host.appendChild(this.renderer.domElement);
  this.scene.add(new T.HemisphereLight(0xffeed5,0x686b74,2.1));const key=new T.DirectionalLight(0xffe5b7,2.5);key.position.set(-6,11,6);key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.5,far:35});key.shadow.bias=-.00045;key.shadow.normalBias=.025;key.shadow.radius=3;this.scene.add(key);
  const fill=new T.DirectionalLight(0x9cb4df,.65);fill.position.set(7,4,-5);this.scene.add(fill);
  const shadow=mesh(this.scene,new T.PlaneGeometry(70,70),new T.ShadowMaterial({opacity:.24}),0,-.31,0);shadow.rotation.x=-PI/2;shadow.castShadow=false;
  this.root=group(this.scene);this.create(0);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  this.last=performance.now();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
 }
 resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),a=w/h;const extent=Math.max(8.7,13.4/a);this.camera.left=-extent*a/2;this.camera.right=extent*a/2;this.camera.top=extent/2;this.camera.bottom=-extent/2;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.dirty=true}
 create(index){if(this.model){this.root.remove(this.model);disposeGroup(this.model)}this.model=group(this.root);this.anim=[];this.pop=null;this.dirty=true;
  if(index===0){closedBook(this.model);return}
  openBook(this.model);pageArt(this.model,index===5?'#4b252a':index===4?'#8b8d84':'#e8d7b3',index>=4);
  this.pop=group(this.model,0,.235,0);
  [null,harbor,kozak,cittadella,seawall,redSky][index](this.pop,this.anim);
 }
 setMotion(value){this.motion=value;this.dirty=true;if(!value&&this.transition)this.finish();}
 finish(){if(!this.transition)return;const n=this.transition.to;this.removeLeaf();if(this.transition.swapped!==true)this.create(n);if(this.pop)this.pop.scale.set(1,1,1);this.page=n;this.transition=null;this.busy=false;this.onBusy(false)}
 removeLeaf(){if(this.leaf){this.root.remove(this.leaf);disposeGroup(this.leaf);this.leaf=null}}
 turn(to,from){if(this.busy||to===from)return;if(!this.motion){this.create(to);this.page=to;return}
  this.busy=true;this.onBusy(true);this.transition={to,from,start:performance.now(),swapped:false,forward:to>from};
  this.leaf=group(this.root,0,.26,0);const paper=surface('#ead8b6',88);paper.side=T.DoubleSide;this.leafMesh=mesh(this.leaf,new T.PlaneGeometry(5.88,6.77,32,1),paper);const pos=this.leafMesh.geometry.attributes.position;this.leafCoords=Array.from({length:pos.count},(_,i)=>[(pos.getX(i)+2.94)/5.88,-pos.getY(i)]);this.bendLeaf(to>from?0:1);this.leaf.visible=false;
 }
 bendLeaf(f){
  const theta=f*PI,curl=.92*Math.sin(PI*f),p=this.leafMesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){const [u,z]=this.leafCoords[i],a=theta-curl*.5,b=a+curl*u;
   const x=Math.abs(curl)<.0001?5.88*u*Math.cos(theta):5.88*(Math.sin(b)-Math.sin(a))/curl;
   const y=Math.abs(curl)<.0001?5.88*u*Math.sin(theta):5.88*(Math.cos(a)-Math.cos(b))/curl;
   p.setXYZ(i,x,Math.max(0,y),z);
  }
  p.needsUpdate=true;this.leafMesh.geometry.computeVertexNormals();this.leafMesh.geometry.computeBoundingSphere();
 }
 frame(now){if(!this.alive)return;const dt=Math.min(.06,(now-this.last)/1000);this.last=now;if(this.motion)this.t+=dt;
  if(this.transition){const tr=this.transition,p=clamp((now-tr.start)/1300);if(!tr.swapped&&p<.45&&this.pop)this.pop.scale.y=1-.995*ease(p/.36);
   if(p>=.12&&p<=.88){this.leaf.visible=true;let f=ease((p-.12)/.76);this.bendLeaf(tr.forward?f:1-f);}else this.leaf.visible=false;
   if(p>=.5&&!tr.swapped){this.create(tr.to);tr.swapped=true;if(this.pop)this.pop.scale.y=.005}
   if(tr.swapped&&this.pop)this.pop.scale.y=.005+.995*ease((p-.58)/.42);
   if(p>=1)this.finish();
  }
  if(this.motion||this.dirty){for(const f of this.anim)f(this.t);this.renderer.render(this.scene,this.camera);this.dirty=false;}this.raf=requestAnimationFrame(this.frame);
 }
 dispose(){this.alive=false;cancelAnimationFrame(this.raf);this.observer.disconnect();disposeGroup(this.scene);this.renderer.dispose();this.renderer.domElement.remove()}
}
