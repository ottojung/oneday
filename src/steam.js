// A faint, continuously evolving plume above each hot plate.
export class SteamScene{
 constructor(host,{motion}){this.host=host;this.motion=motion;this.time=0;this.last=performance.now();this.canvas=document.createElement('canvas');this.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';host.append(this.canvas);this.ctx=this.canvas.getContext('2d');this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);}
 resize(){this.canvas.width=Math.max(1,this.host.clientWidth);this.canvas.height=Math.max(1,this.host.clientHeight);}
 setMotion(motion){this.motion=motion;}
 frame(now){const dt=Math.min(.08,(now-this.last)/1000);this.last=now;const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);if(this.motion){this.time+=dt;
  for(const [k,x,y,strength] of [[0,.30,.654,.17],[1,.255,.855,.095]])for(let i=0;i<4;i++){
   const a=(this.time*.23+i*.25+k*.11)%1,alpha=Math.sin(Math.PI*a)*strength,base=h*(y-a*.13),wave=w*.012;
   c.save();c.strokeStyle='rgba(255,235,207,'+alpha+')';c.lineWidth=Math.max(1,w*.002*(1+a*2));c.lineCap='round';c.filter='blur('+Math.max(1,w*.0017)+'px)';c.beginPath();
   for(let j=0;j<=20;j++){const q=j/20,xx=w*x+Math.sin(q*4.8+a*6+i*1.7)*wave*(.5+a)+Math.sin(a*5+i)*wave*.8,yy=base-q*h*.055;if(j===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.stroke();c.restore();
  }}
  this.raf=requestAnimationFrame(this.frame)
 }
 dispose(){cancelAnimationFrame(this.raf);this.observer.disconnect();this.canvas.remove();}
}
