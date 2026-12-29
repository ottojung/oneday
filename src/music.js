import {makeSea} from './sea.js';
// Music for each page, without any controls. Browsers only allow sound after the
// reader has touched the page, so it starts with the first click, tap or key.
// lookout: Kevin MacLeod, "Local Forecast - Elevator" (CC BY 4.0, served here);
// kozak and ceiling ("Lavender", Kupla) stream from YouTube; the café is silent;
// the seawall's water is made in sea.js.
const YT={kozak:'Yh6JxuDijpo',ceiling:'zrkGUCVsDrA'};
const LOUD={lookout:.45,kozak:40,seawall:1.2,ceiling:45};
const FADE_IN=11,FADE_OUT=2.4,TICK=.1;
const sources={};
let current=null,unlocked=false,ctx=null,api=null,timer=null;

function gain(){const g=ctx.createGain();g.gain.value=0;g.connect(ctx.destination);return g}
// Sources made here need no network beyond this site, and work wherever sound does.
function local(){
 const Ctx=window.AudioContext||window.webkitAudioContext;if(ctx||!Ctx)return;ctx=new Ctx();
 const audio=new Audio(import.meta.env.BASE_URL+'music/elevator.mp3');audio.loop=true;audio.preload='auto';
 const music=gain();ctx.createMediaElementSource(audio).connect(music);
 sources.lookout={level:0,playing:()=>!audio.paused,set:v=>{music.gain.value=v*LOUD.lookout},start:()=>{if(audio.paused)audio.play().catch(()=>{})},stop:()=>audio.pause()};
 const water=gain(),lap=makeSea(ctx,water);let next=null;
 const waves=()=>{next=setTimeout(waves,lap()*1000)};
 sources.seawall={level:0,playing:()=>true,set:v=>{water.gain.value=v*LOUD.seawall},start:()=>{if(!next)waves()},stop:()=>{clearTimeout(next);next=null}};
}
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
   if(sources[id])continue;
   const box=document.createElement('div'),slot=document.createElement('div');box.className='music-player';box.setAttribute('aria-hidden','true');box.append(slot);document.body.append(box);
   let ready=false;
   // Some browsers will not let a script start another site's player. There the
   // unseen player is laid over the page, so that the reader's next tap is on it.
   const source=sources[id]={level:0,box,set:v=>ready&&player.setVolume(Math.round(v*LOUD[id])),
    playing:()=>ready&&player.getPlayerState()===1,
    start:()=>ready&&!source.playing()&&player.playVideo(),
    // Ready, wanted, and neither playing nor loading: the browser is refusing.
    refused:()=>ready&&![1,3].includes(player.getPlayerState()),
    stop:()=>ready&&player.pauseVideo()};
   const player=new Y.Player(slot,{videoId,width:200,height:200,playerVars:{controls:0,disablekb:1,playsinline:1},events:{
    onReady:()=>{ready=true;player.setVolume(0);apply()},
    onError:e=>console.warn('YouTube would not play',id,e.data),
    onStateChange:e=>{
     if(e.data===Y.PlayerState.ENDED){player.seekTo(0);player.playVideo()}
     // Give the keys back to the book once a tap has started the music.
     if(e.data===Y.PlayerState.PLAYING&&box.classList.contains('needs-tap')){box.classList.remove('needs-tap');document.activeElement?.blur();window.focus();if(current===id)apply();else player.pauseVideo()}
    }
   }});
   source.player=player;
  }
 }).catch(e=>console.warn('Music unavailable',e));
}
// level runs from 0 to 1; squaring it makes the rise begin almost unheard.
function step(){
 let busy=false;
 for(const [id,s] of Object.entries(sources)){
  const goal=unlocked&&id===current?1:0;
  if(s.level===goal)continue;
  // The rise starts only once there is something to hear.
  if(goal&&!s.playing()){busy=true;continue}
  s.level=goal?Math.min(1,s.level+TICK/FADE_IN):Math.max(0,s.level-TICK/FADE_OUT);
  s.set(s.level*s.level);
  if(s.level===0)s.stop();
  if(s.level!==goal)busy=true;
 }
 if(!busy){clearInterval(timer);timer=null}
}
// A page that stays silent for two seconds gets its player put under the next tap.
// Looked at repeatedly, because a browser may start a player and then stop it.
let silent=0;
function watch(){
 const s=unlocked&&sources[current];
 silent=s?.refused?.()?silent+1:0;
 if(silent>=4)s.box.classList.add('needs-tap');
}
function apply(){
 if(!unlocked)return;
 ctx?.resume();sources[current]?.start();
 timer||=setInterval(step,TICK*1000);
}
// null means no page is showing yet (the book is turning): fade to silence.
export function playPage(id){
 if(current===id)return;current=id;silent=0;
 for(const s of Object.values(sources))s.box?.classList.remove('needs-tap');
 apply();
}
export function initMusic(){
 load();
 const unlock=()=>{unlocked=true;local();load();apply()};
 // Every later touch tries again, in case a browser refused the first attempt.
 setInterval(watch,500);
 for(const type of ['pointerup','keydown'])window.addEventListener(type,unlock,true);
}
