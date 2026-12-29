import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatedSurface} from './surface.js';
import './style.css';

const asset=name=>import.meta.env.BASE_URL+'scenes/'+name+'.webp';
const chapters=[
 {id:'lookout',place:'Vancouver Lookout',title:'Above Vancouver',body:'The day was clear enough to see all the way to the mountains. It was your first time up here.',image:'lookout',description:'Sunlit Vancouver Lookout windows opening onto the city, harbour and distant mountains.'},
 {id:'kozak',place:'Kozak · Gastown',title:'A little corner of Ukraine',body:'Good food, a familiar little piece of Ukraine, and the joy of sharing it with you.',image:'kozak',detail:'kozak-food',description:'Kozak’s actual-style concrete wall, framed Ukrainian folk artwork, plants, warm timber tables and linear lights.'},
 {id:'cittadella',place:'Caffè Cittadella',title:'A game of chess',body:'By then, night had fallen. In that wonderfully cosy little room, we played chess.',image:'cittadella',detail:'cittadella-move',description:'The warmly lit café room with its chandeliers, framed pictures, blue armchairs and chessboard on a red tablecloth.'},
 {id:'seawall',place:'False Creek',title:'Along the water',body:'The city lights shimmered across the water. And for a while, we simply walked.',image:'seawall',description:'The southern False Creek waterfront at night, with illuminated downtown towers and reflected lights.'},
 {id:'ceiling',image:'ceiling',place:'Under a red sky',title:'A sky of our own',body:'We began the day looking down on Vancouver from the sky. We ended it beneath a little sky of our own.',description:'A dark ceiling illuminated only by slowly moving red celestial projections.'}
];

function Surface({chapter,motion}){
 const host=useRef(null),engine=useRef(null);
 useEffect(()=>{
  if(chapter.id!=='ceiling'&&chapter.id!=='seawall')return;
  try{engine.current=new AnimatedSurface(host.current,{kind:chapter.id,image:chapter.image?asset(chapter.image):null,motion})}catch(e){console.warn('Animated surface unavailable',e)}
  return()=>{engine.current?.dispose();engine.current=null}
 },[chapter.id]);
 useEffect(()=>{engine.current?.setMotion(motion)},[motion]);
 return <div className={'art scene-'+chapter.id} role="img" aria-label={chapter.description}>
   <div className="photograph">
    {chapter.image&&<img className="base-image" src={asset(chapter.image)} alt="" draggable="false"/>}
    {chapter.detail&&<img className="detail-image" src={asset(chapter.detail)} alt="" draggable="false"/>}
   </div>
   {(chapter.id==='ceiling'||chapter.id==='seawall')&&<div ref={host} className="animated-surface" aria-hidden="true"/>}
   <div className="scene-vignette"/>
 </div>
}

function Page({index,motion,leaving,direction,onEnd}){
 const ch=chapters[index];
 return <article className={'page chapter-'+ch.id+' '+(leaving?'leaving '+direction:'current')} aria-hidden={leaving||undefined} onAnimationEnd={leaving?onEnd:undefined}>
  <div className="page-front">
   <Surface chapter={ch} motion={motion&&!leaving}/>
   <div className="story">
    <div className="location">{ch.place}</div>
    <h1>{ch.title}</h1>
    <p>{ch.body}</p>
   </div>
   {leaving&&<div className="curl-shadow"/>}
  </div>
  {leaving&&<div className="page-back"/>}
 </article>
}

function App(){
 const [page,setPage]=useState(0),[old,setOld]=useState(null),[direction,setDirection]=useState('forward'),[motion,setMotion]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches),[quiet,setQuiet]=useState(false);
 const pageRef=useRef(0),transitionRef=useRef(false),timer=useRef(null),touch=useRef(null),motionRef=useRef(motion);
 const finish=()=>{clearTimeout(timer.current);transitionRef.current=false;setOld(null)};
 useEffect(()=>{motionRef.current=motion;if(!motion&&transitionRef.current)finish()},[motion]);
 useEffect(()=>{const images=chapters.flatMap(c=>[c.image,c.detail]).filter(Boolean).map(name=>{const image=new Image();image.src=asset(name);return image});return()=>{clearTimeout(timer.current);images.length=0}},[]);
 function go(n){
  n=Math.max(0,Math.min(chapters.length-1,n));const from=pageRef.current;
  if(n===from||transitionRef.current)return;
  if(motionRef.current){transitionRef.current=true;setDirection(n>from?'forward':'backward');setOld(from);timer.current=setTimeout(finish,1200)}
  pageRef.current=n;setPage(n);
 }
 useEffect(()=>{const key=e=>{if(e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;switch(e.key){case 'ArrowRight':case 'PageDown':e.preventDefault();go(pageRef.current+1);break;case 'ArrowLeft':case 'PageUp':e.preventDefault();go(pageRef.current-1);break;case 'Home':e.preventDefault();go(0);break;case 'End':e.preventDefault();go(chapters.length-1);break;case 'Escape':setQuiet(false);break}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
 const down=e=>{if(e.target.closest('button'))return;touch.current={x:e.clientX,y:e.clientY}};
 const up=e=>{if(!touch.current)return;const dx=e.clientX-touch.current.x,dy=e.clientY-touch.current.y;touch.current=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(pageRef.current+(dx<0?1:-1))};
 const views=[page,...(old!==null?[old]:[])];
 return <main className={'experience '+(motion?'motion-on':'motion-off')+(quiet?' quiet':'')} onPointerDown={down} onPointerUp={up} onPointerCancel={()=>touch.current=null}>
  <div className="pages">{views.map(index=><Page key={index} index={index} motion={motion} leaving={index===old} direction={direction} onEnd={e=>{if(e.target===e.currentTarget)finish()}}/>)}</div>
  <header className="topbar">
   <div className="book-title"><span>From One Sky to Another</span><small>December 28, 2026</small></div>
   <div className="top-actions"><button type="button" className="icon-button" aria-label={quiet?'Show story text':'Hide story text'} aria-pressed={quiet} onClick={()=>setQuiet(q=>!q)} title={quiet?'Show text':'Hide text'}>{quiet?'Show text':'Hide text'}</button><button type="button" className="icon-button" aria-label={motion?'Pause animation':'Resume animation'} aria-pressed={!motion} onClick={()=>setMotion(m=>!m)} title={motion?'Pause animation':'Resume animation'}>{motion?'Ⅱ':'▷'}</button></div>
  </header>
  <nav className="navigation" aria-label="Turn pages">
   <button className="arrow" onClick={()=>go(page-1)} disabled={page===0||old!==null} aria-label="Previous page">←</button>
   <div className="progress"><div className="dots">{chapters.map((c,i)=><button key={c.id} aria-label={c.place} aria-current={page===i?'page':undefined} className={page===i?'selected':''} onClick={()=>go(i)} disabled={old!==null}/>)}</div><span>{String(page+1).padStart(2,'0')} / 05</span></div>
   <button className="arrow next" disabled={old!==null} onClick={()=>go(page===chapters.length-1?0:page+1)} aria-label={page===chapters.length-1?'Read again':'Next page'} title={page===chapters.length-1?'Read again':'Next page'}>{page===chapters.length-1?'↺':'→'}</button>
  </nav>
  <span className="sr-only" aria-live="polite">{chapters[page].place}: {chapters[page].body}</span>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
