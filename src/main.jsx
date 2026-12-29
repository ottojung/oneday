import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatedSurface} from './surface.js';
import {BookTurnRenderer} from './book-turn.js';
import {LookoutScene} from './lookout-scene.js';
import {ChessScene} from './chess-scene.js';
import {SteamScene} from './steam.js';
import {initMusic,playPage} from './music.js';
import './style.css';

const asset=name=>import.meta.env.BASE_URL+'scenes/'+name+'.webp';
const ceilingVideo=import.meta.env.BASE_URL+'scenes/ceiling.mp4';
const chapters=[
 {id:'lookout',place:'Vancouver Lookout',title:'Above Vancouver',body:'The day was clear enough to see all the way to the mountains. It was your first time up here.',image:'lookout',panorama:{cityA:'lookout-city-a',cityB:'lookout-city-b',mask:'lookout-mask'},room:{ceil:'lookout-ceil',floor:'lookout-floor',hatch:'lookout-hatch'},description:'Sunlit Vancouver Lookout windows opening onto the city, harbour and distant mountains.'},
 {id:'kozak',place:'Kozak · Gastown',title:'A little corner of Ukraine',body:'Good food, a familiar little piece of Ukraine, and the joy of sharing it with you.',image:'kozak-close',description:'Kozak’s back tables facing a charcoal-blue bench, Ukrainian folk paintings, a window-side table with borscht and mushroom potato pancakes, and warm linear lights.'},
 {id:'cittadella',place:'Caffè Cittadella',title:'A game of chess',body:'By then, night had fallen. In that wonderfully cosy little room, we played chess.',image:'cittadella-table',description:'The warmly lit café room with a peach plaid wingback chair, cane chair and gold-and-silver chess set on the red crocheted tablecloth of the left side table.'},
 {id:'seawall',place:'False Creek',title:'Along the water',body:'The city lights shimmered across the water. And for a while, we simply walked.',image:'seawall',description:'The southern False Creek waterfront at night, with illuminated downtown towers and reflected lights.'},
 {id:'ceiling',image:'ceiling',place:'Under a red sky',title:'A sky of our own',body:'We began the day looking down on Vancouver from the sky. We ended it beneath a little sky of our own.',description:'Actual footage of moving colored celestial projections on the ceiling.'}
];

// Take what is on screen (panorama heading, chess position and all) into the
// paper turn, at screen resolution, so the page does not change when it lands.
function capturePage(art){
 if(!art)return null;
 try{
  const photo=art.querySelector('.photograph'),img=photo.querySelector('.base-image');
  if(!img.complete||!img.naturalWidth)return null;
  const p=photo.getBoundingClientRect(),a=art.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=Math.round(Math.max(1672,Math.min(2560,p.width*(window.devicePixelRatio||1))));canvas.height=Math.round(canvas.width*941/1672);
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  // The ceiling is footage: take the frame it is showing, cropped as on screen.
  const video=art.querySelector('.ceiling-video');
  if(video&&video.readyState>=2&&video.videoWidth){
   const r=video.getBoundingClientRect(),aspect=r.width/r.height,sw=Math.min(video.videoWidth,video.videoHeight*aspect),sh=Math.min(video.videoHeight,video.videoWidth/aspect);
   ctx.drawImage(video,(video.videoWidth-sw)/2,(video.videoHeight-sh)/2,sw,sh,(r.left-p.left)/p.width*canvas.width,(r.top-p.top)/p.height*canvas.height,r.width/p.width*canvas.width,r.height/p.height*canvas.height);
  }
  for(const layer of art.querySelectorAll('canvas')){
   if(!layer.width||!layer.height||getComputedStyle(layer).visibility!=='visible')continue;
   const r=layer.getBoundingClientRect();
   ctx.drawImage(layer,(r.left-p.left)/p.width*canvas.width,(r.top-p.top)/p.height*canvas.height,r.width/p.width*canvas.width,r.height/p.height*canvas.height);
  }
  // Where the screen sits on the picture: its centre's offset and its height.
  const view={x:(a.left+a.width/2-p.left-p.width/2)/p.width,y:(a.top+a.height/2-p.top-p.height/2)/p.height,height:a.height/p.height};
  return {url:canvas.toDataURL('image/jpeg',.94),view};
 }catch{return null}
}
const still=image=>({url:asset(image),view:null});
// True once the page's moving parts have drawn their first frame.
function drawn(art){
 if(!art)return false;
 const img=art.querySelector('.base-image'),chess=art.querySelector('.chess-table');
 const video=art.querySelector('.ceiling-video');
 return img.complete&&(!video||video.readyState>=2)&&(!chess||!!chess.dataset.turn)&&[...art.querySelectorAll('canvas')].every(c=>getComputedStyle(c).visibility==='visible');
}
function CeilingVideo({motion}){
 const ref=useRef(null);
 useEffect(()=>{
  const video=ref.current;
  if(!video)return;
  if(motion)video.play().catch(()=>{});else video.pause();
 },[motion]);
 return <video ref={ref} className="ceiling-video" src={ceilingVideo} poster={asset('ceiling')} autoPlay={motion} controls={false} loop muted playsInline preload="auto" disablePictureInPicture disableRemotePlayback aria-hidden="true"/>;
}
function Surface({chapter,motion}){
 const host=useRef(null),engine=useRef(null);
 useEffect(()=>{
  try{
   if(chapter.id==='lookout')engine.current=new LookoutScene(host.current,{images:Object.fromEntries(Object.entries(chapter.panorama).map(([k,name])=>[k,asset(name)])),room:Object.fromEntries(Object.entries(chapter.room).map(([k,name])=>[k,asset(name)])),motion});
   else if(chapter.id==='cittadella')engine.current=new ChessScene(host.current,{motion});
   else if(chapter.id==='kozak')engine.current=new SteamScene(host.current,{motion});
   else if(chapter.id==='seawall')engine.current=new AnimatedSurface(host.current,{kind:chapter.id,image:asset(chapter.image),motion});
  }catch(e){console.warn('Animated scene unavailable',e)}
  return()=>{engine.current?.dispose();engine.current=null}
 },[chapter.id]);
 useEffect(()=>{engine.current?.setMotion(motion)},[motion]);
 return <div className={'art scene-'+chapter.id} role="img" aria-label={chapter.description}>
   <div className="photograph">
    <img className="base-image" src={asset(chapter.image)} alt="" draggable="false"/>
    {chapter.id==='kozak'&&<div ref={host} className="kozak-steam" aria-hidden="true"/>}
    {chapter.id==='cittadella'&&<div ref={host} className="chess-table" aria-hidden="true"/>}
   </div>
   {chapter.id==='lookout'&&<div ref={host} className="lookout-view" aria-hidden="true"/>}
   {chapter.id==='seawall'&&<div ref={host} className="animated-surface" aria-hidden="true"/>}
   {chapter.id==='ceiling'&&<CeilingVideo motion={motion}/>}
   <div className="scene-vignette"/>
 </div>
}
function Page({index,motion,leaving}){
 const ch=chapters[index];
 return <article className={'page chapter-'+ch.id+' '+(leaving?'waiting':'current')} aria-hidden={leaving||undefined}>
  <div className="page-front">
   <Surface chapter={ch} motion={motion&&!leaving}/>
  </div>
 </article>
}
function BookTransition({from,to,direction,onDone,fromImage}){
 const host=useRef(null),done=useRef(onDone);done.current=onDone;
 useEffect(()=>{
  let renderer,timer,waited=0;
  const start=()=>{
   const art=document.querySelector('.current .art');
   if(!drawn(art)&&waited<2500){waited+=60;timer=setTimeout(start,60);return}
   try{renderer=new BookTurnRenderer(host.current,{from:fromImage||still(chapters[from].image),to:capturePage(art)||still(chapters[to].image),desk:asset('desk'),forward:direction==='forward',onDone:()=>done.current(),onError:e=>{console.warn('Book transition unavailable',e);done.current()}});}
   catch(e){console.warn('Book transition unavailable',e);done.current()}
  };
  timer=setTimeout(start,180);
  return()=>{clearTimeout(timer);renderer?.dispose()};
 },[from,to,direction]);
 return <div ref={host} className="book-transition" aria-hidden="true"/>;
}

function App(){
 const [page,setPage]=useState(0),[old,setOld]=useState(null),[direction,setDirection]=useState('forward'),[motion,setMotion]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const pageRef=useRef(0),transitionRef=useRef(false),timer=useRef(null),touch=useRef(null),motionRef=useRef(motion),snapshotRef=useRef(null);
 const finish=()=>{clearTimeout(timer.current);transitionRef.current=false;setOld(null)};
 useEffect(()=>{motionRef.current=motion;if(!motion&&transitionRef.current)finish()},[motion]);
 useEffect(()=>{const images=chapters.flatMap(c=>[c.image,...Object.values(c.panorama||{}),...Object.values(c.room||{})]).concat('desk').filter(Boolean).map(name=>{const image=new Image();image.src=asset(name);return image});return()=>{clearTimeout(timer.current);images.length=0}},[]);
 function go(n){
  n=Math.max(0,Math.min(chapters.length-1,n));const from=pageRef.current;
  if(n===from||transitionRef.current)return;
  if(motionRef.current){snapshotRef.current=capturePage(document.querySelector('.current .art'));transitionRef.current=true;setDirection(n>from?'forward':'backward');setOld(from);timer.current=setTimeout(finish,9000)}
  pageRef.current=n;setPage(n);
 }
 useEffect(()=>{const key=e=>{if(e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;switch(e.key){case 'ArrowRight':case 'PageDown':e.preventDefault();go(pageRef.current+1);break;case 'ArrowLeft':case 'PageUp':e.preventDefault();go(pageRef.current-1);break;case 'Home':e.preventDefault();go(0);break;case 'End':e.preventDefault();go(chapters.length-1);break}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
 useEffect(initMusic,[]);
 // Silence while the book turns; the new page's sound begins 0.3 s after it settles.
 useEffect(()=>{
  if(old!==null){playPage(null);return}
  const wait=setTimeout(()=>playPage(chapters[page].id),300);
  return()=>clearTimeout(wait);
 },[page,old]);
 const down=e=>{if(e.target.closest('button'))return;touch.current={x:e.clientX,y:e.clientY}};
 const up=e=>{if(!touch.current)return;const dx=e.clientX-touch.current.x,dy=e.clientY-touch.current.y;touch.current=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(pageRef.current+(dx<0?1:-1))};
 const views=[page,...(old!==null?[old]:[])];
 return <main className={'experience '+(motion?'motion-on':'motion-off')+(old!==null?' turning':'')} onPointerDown={down} onPointerUp={up} onPointerCancel={()=>touch.current=null}>
  <div className="pages">{views.map(index=><Page key={index} index={index} motion={motion&&old===null} leaving={index===old}/>)}</div>
  {old!==null&&<BookTransition from={old} to={page} direction={direction} fromImage={snapshotRef.current} onDone={finish}/>}
  <nav className="navigation" aria-label="Turn pages">
   <button className="arrow" onClick={()=>go(page-1)} disabled={page===0||old!==null} aria-label="Previous page">←</button>
   {chapters.map((c,i)=><button key={c.id} className="dot" aria-label={c.place} aria-current={page===i?'page':undefined} onClick={()=>go(i)} disabled={old!==null}/>)}
   <button className="arrow" disabled={old!==null} onClick={()=>go(page===chapters.length-1?0:page+1)} aria-label={page===chapters.length-1?'Read again':'Next page'}>→</button>
  </nav>
  <span className="sr-only" aria-live="polite">{chapters[page].place}: {chapters[page].body}</span>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
