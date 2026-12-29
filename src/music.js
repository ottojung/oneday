// Music for each page, without any controls. Browsers only allow sound after the
// reader has touched the page, so it starts with the first click, tap or key.
const YT={lookout:'cw11meDvtLw',kozak:'Yh6JxuDijpo',ceiling:'zrkGUCVsDrA'};
// lookout: Bensound, "Elevator Bossa Nova"; ceiling: Kupla, "Lavender". The café
// is silent and the seawall walk is made here from noise, not streamed.
const LOUD={lookout:28,kozak:40,ceiling:45};
const FADE_IN=5,FADE_OUT=3.5;
let current=null,unlocked=false,api=null,sea=null,timer=null;
const tracks={};

function youtube(){
 return api||=new Promise((resolve,reject)=>{
  if(window.YT?.Player)return resolve(window.YT);
  window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{api=null;s.remove();reject(new Error('YouTube unavailable'))};document.head.append(s);
 });
}
function load(){
 youtube().then(Y=>{
  for(const [id,videoId] of Object.entries(YT)){
   if(tracks[id])continue;
   const box=document.createElement('div'),slot=document.createElement('div');box.className='music-player';box.setAttribute('aria-hidden','true');box.append(slot);document.body.append(box);
   const track=tracks[id]={volume:0,ready:false};
   track.player=new Y.Player(slot,{videoId,width:200,height:200,playerVars:{controls:0,disablekb:1,playsinline:1},events:{
    onReady:()=>{track.ready=true;track.player.setVolume(0);apply()},
    onStateChange:e=>{if(e.data===Y.PlayerState.ENDED){track.player.seekTo(0);track.player.playVideo()}}
   }});
  }
 }).catch(e=>console.warn('Music unavailable',e));
}

// Quiet water against the wall at night: slow swells of soft noise and a few crickets.
function makeSea(){
 const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return null;
 const ctx=new Ctx(),out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
 const buffer=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate),data=buffer.getChannelData(0);
 let last=0;for(let i=0;i<data.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;data[i]=last*3.2}
 const layer=(type,freq,level,period,depth)=>{
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=ctx.createGain();g.gain.value=level;
  const lfo=ctx.createOscillator(),amt=ctx.createGain();lfo.frequency.value=1/period;amt.gain.value=level*depth;lfo.connect(amt).connect(g.gain);lfo.start();
  src.connect(f).connect(g).connect(out);src.start(0,Math.random()*7);
 };
 layer('lowpass',420,.5,9.5,.75);layer('lowpass',900,.16,6.7,.9);layer('bandpass',2400,.035,9.5,.95);
 let next=0;
 const chirp=()=>{
  if(out.gain.value>.01){let t=ctx.currentTime+.05;for(let i=0;i<3;i++,t+=.055){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=4300;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.008);g.gain.linearRampToValueAtTime(0,t+.035);o.connect(g).connect(out);o.start(t);o.stop(t+.04)}}
  next=setTimeout(chirp,1400+Math.random()*2600);
 };
 chirp();
 return {ctx,fade(to,seconds){ctx.resume();const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(out.gain.value,t);out.gain.linearRampToValueAtTime(to,t+seconds)}};
}

function step(){
 let busy=false;
 for(const [id,t] of Object.entries(tracks)){
  if(!t.ready)continue;
  const goal=unlocked&&id===current?LOUD[id]:0;
  if(t.volume===goal)continue;
  const change=LOUD[id]*.1/(goal>t.volume?FADE_IN:FADE_OUT);
  t.volume=goal>t.volume?Math.min(goal,t.volume+change):Math.max(goal,t.volume-change);
  t.player.setVolume(Math.round(t.volume));
  if(t.volume===0)t.player.pauseVideo();
  if(t.volume!==goal)busy=true;
 }
 if(!busy){clearInterval(timer);timer=null}
}
function apply(){
 if(!unlocked)return;
 const t=tracks[current];if(t?.ready)t.player.playVideo();
 if(current==='seawall'){sea||=makeSea();sea?.fade(.55,FADE_IN)}else sea?.fade(0,FADE_OUT);
 timer||=setInterval(step,100);
}
export function playPage(id){if(current===id)return;current=id;apply()}
export function initMusic(){
 load();
 const unlock=()=>{
  load();
  // Repeat on later touches too, in case a browser refused the first attempt.
  const t=tracks[current],silent=t?.ready&&t.player.getPlayerState()!==1;
  if(!unlocked||silent||sea?.ctx.state==='suspended'){unlocked=true;apply()}
 };
 for(const type of ['pointerup','keydown'])window.addEventListener(type,unlock,true);
}
