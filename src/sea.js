// A sheltered bay at night: barely-there water and now and then a soft lap
// against the wall. Made from noise, so there is nothing to download.
export function makeSea(ctx,out){
 const buffer=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate),data=buffer.getChannelData(0);
 let last=0;for(let i=0;i<data.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;data[i]=last*3.2}
 const noise=(type,freq,q=.7)=>{
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ctx.createGain();g.gain.value=0;
  src.connect(f).connect(g).connect(out);return {src,f,g};
 };
 const bed=noise('lowpass',260);bed.g.gain.value=.022;bed.src.start();
 // One little wave: it gathers slowly, touches, and drains away more slowly still.
 return function lap(at=ctx.currentTime+.05){
  const w=noise('lowpass',380),peak=.035+Math.random()*.03,rise=1.3+Math.random()*.8,fall=2.4+Math.random()*1.4;
  w.f.frequency.setValueAtTime(320,at);w.f.frequency.linearRampToValueAtTime(1000+Math.random()*500,at+rise);w.f.frequency.linearRampToValueAtTime(300,at+rise+fall);
  w.g.gain.setValueAtTime(0,at);w.g.gain.linearRampToValueAtTime(peak,at+rise);w.g.gain.setTargetAtTime(0,at+rise,fall/3);
  w.src.start(at,Math.random()*8);w.src.stop(at+rise+fall*1.6);
  return rise+fall*(.6+Math.random()*.9);
 };
}
