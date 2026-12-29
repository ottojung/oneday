import * as T from 'three';
// A soft puff of rooftop steam.
export function makePuff(){
 const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
 for(const [x,y,r] of [[40,52,30],[58,42,26],[56,60,24]]){const a=g.createRadialGradient(x,y,2,x,y,r);a.addColorStop(0,'rgba(255,250,240,.75)');a.addColorStop(.7,'rgba(255,248,236,.4)');a.addColorStop(1,'rgba(255,248,236,0)');g.fillStyle=a;g.fillRect(0,0,96,96)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
