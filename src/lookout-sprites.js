import * as T from 'three';
// Little ink-and-gouache cut-outs that live in the panorama. They face right.
const INK='#4a4f5e';
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=2.2;draw(g,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const shape=(g,fill,path,stroke=true)=>{g.beginPath();path(g);g.fillStyle=fill;g.fill();if(stroke)g.stroke()};
const poly=(...p)=>g=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()};
export function makeSprites(){
 const seabus=paint(256,104,g=>{
  shape(g,'#d9654a',poly(8,72,248,72,236,98,22,98));
  shape(g,'#fff6e4',poly(16,38,240,38,248,72,8,72));
  g.fillStyle='#5f8fb0';for(let i=0;i<9;i++)g.fillRect(29+i*23,46,15,14);
  shape(g,'#f3e3c6',poly(84,16,172,16,182,38,74,38));
  g.fillStyle='#5f8fb0';g.fillRect(92,22,72,9);
  g.beginPath();g.moveTo(128,16);g.lineTo(128,3);g.stroke();
 });
 const wake=paint(256,48,g=>{
  g.strokeStyle='rgba(255,250,238,.9)';g.lineWidth=5;
  for(const [x,y,l] of [[14,24,70],[46,11,60],[52,38,64],[116,18,58],[122,31,52]]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-5,x+l,y);g.stroke()}
 });
 const sail=paint(96,128,g=>{
  shape(g,'#fffaf0',poly(50,8,50,94,88,94));shape(g,'#f3b99a',poly(43,22,43,94,14,94));
  shape(g,'#8a4f3a',g=>{g.moveTo(8,102);g.lineTo(90,102);g.quadraticCurveTo(82,122,66,122);g.lineTo(26,122);g.quadraticCurveTo(14,120,8,102)});
 });
 const plane=paint(256,128,g=>{
  shape(g,'#e9b24c',g=>{g.moveTo(22,28);g.lineTo(48,28);g.lineTo(66,54);g.lineTo(28,56);g.closePath()});
  shape(g,'#fff6e4',g=>{g.moveTo(24,52);g.quadraticCurveTo(110,40,196,44);g.quadraticCurveTo(230,50,232,64);g.quadraticCurveTo(222,82,180,82);g.quadraticCurveTo(96,82,24,58);g.closePath()});
  g.fillStyle='#d9654a';g.fillRect(70,60,140,6);
  g.fillStyle='#5f8fb0';for(let i=0;i<4;i++)g.fillRect(112+i*22,49,14,10);
  shape(g,'#e9b24c',poly(96,30,182,30,176,40,102,40));
  g.beginPath();g.moveTo(120,40);g.lineTo(126,96);g.moveTo(178,80);g.lineTo(184,98);g.moveTo(234,46);g.lineTo(234,84);g.stroke();
  shape(g,'#f3e3c6',g=>{g.moveTo(82,98);g.lineTo(212,96);g.quadraticCurveTo(226,98,216,106);g.lineTo(104,110);g.closePath()});
 });
 const gull=up=>paint(128,72,g=>{
  const y=up?20:54;
  shape(g,'#fffdf6',g=>{g.moveTo(64,44);g.quadraticCurveTo(42,up?18:30,6,y);g.quadraticCurveTo(34,up?34:40,54,50);g.quadraticCurveTo(64,56,74,50);g.quadraticCurveTo(94,up?34:40,122,y);g.quadraticCurveTo(86,up?18:30,64,44)});
  g.fillStyle='#7d8794';for(const s of [-1,1]){g.beginPath();g.ellipse(64+s*50,y+(up?6:-4),7,3,s*(up?-.6:.6),0,7);g.fill()}
  shape(g,'#fffdf6',g=>g.ellipse(64,46,8,7,0,0,7));g.fillStyle='#e9a23c';g.fillRect(61,50,6,6);
 });
 const puff=paint(96,96,g=>{
  for(const [x,y,r] of [[40,52,30],[58,42,26],[56,60,24]]){const a=g.createRadialGradient(x,y,2,x,y,r);a.addColorStop(0,'rgba(255,250,240,.75)');a.addColorStop(.7,'rgba(255,248,236,.4)');a.addColorStop(1,'rgba(255,248,236,0)');g.fillStyle=a;g.fillRect(0,0,96,96)}
 });
 return {seabus,wake,sail,plane,gullUp:gull(true),gullDown:gull(false),puff};
}
