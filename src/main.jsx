import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BookStage} from './stage.js';
import './style.css';

const chapters=[
 {title:'From One Sky to Another',body:'A little memory of December 28, 2026.',label:'The cover'},
 {title:'Above Vancouver',body:'On a remarkably clear December day, Jackie saw Vancouver from above for the very first time.',label:'Vancouver Lookout'},
 {title:'A little piece of Ukraine',body:'From high above Vancouver, we went to a little corner of Ukraine. There was delicious food, and time to enjoy it together.',label:'Kozak'},
 {title:'A battle of minds',body:'Night had fallen by the time we reached a little old house. Inside, a game of chess turned into one of the lovely moments of the evening.',label:'Caffè Cittadella'},
 {title:'Along the water',body:'The lights of Vancouver shimmered across False Creek. And then, for a while, we simply walked.',label:'False Creek'},
 {title:'A sky of our own',body:'We began the day looking down upon Vancouver from the sky. We ended it beneath a little sky of our own.',label:'The ceiling'}
];
function App(){
 const target=useRef(null), engine=useRef(null), pageRef=useRef(0), touch=useRef(null);
 const [page,setPage]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false),[motion,setMotion]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{try{engine.current=new BookStage(target.current,{motion,onBusy:setBusy});}catch(e){setError('This device could not start the 3D book. You can still read the story.');console.error(e)}return()=>{engine.current?.dispose();engine.current=null}},[]);
 useEffect(()=>{engine.current?.setMotion(motion)},[motion]);
 const go=(n)=>{n=Math.min(chapters.length-1,Math.max(0,n));if(n===pageRef.current||engine.current?.busy)return;const previous=pageRef.current;pageRef.current=n;setPage(n);engine.current?.turn(n,previous);};
 useEffect(()=>{const key=e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;if(e.key==='ArrowRight'){e.preventDefault();go(pageRef.current+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(pageRef.current-1)}if(e.key==='Home'){e.preventDefault();go(0)}if(e.key==='End'){e.preventDefault();go(5)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
 const chapter=chapters[page];
 return <main className={'experience page-'+page}>
  <header className="masthead"><div className="monogram" aria-label="Jackie and Vitalik">J <span>✦</span> V</div><span className="date">28 DECEMBER 2026</span><button className="motion" type="button" aria-pressed={!motion} onClick={()=>setMotion(v=>!v)}>{motion?'Pause motion':'Resume motion'}</button></header>
  <section className="stage" aria-label="Animated three-dimensional pop-up book" onPointerDown={e=>{touch.current={x:e.clientX,y:e.clientY}}} onPointerUp={e=>{if(touch.current){const dx=e.clientX-touch.current.x,dy=e.clientY-touch.current.y;if(Math.abs(dx)>60&&Math.abs(dy)<Math.abs(dx)*.7)go(pageRef.current+(dx<0?1:-1));touch.current=null}}} onPointerCancel={()=>touch.current=null}>
   <div ref={target} className="viewport"/>{error&&<div className="fallback" role="status">{error}</div>}
  </section>
  <section className="caption" aria-live="polite" aria-atomic="true"><div className="eyebrow">{page===0?'A POP-UP STORY FOR JACKIE':chapter.label}</div><h1 key={page}>{chapter.title}</h1><p>{chapter.body}</p></section>
  <nav className="navigation" aria-label="Book pages"><button className="arrow" onClick={()=>go(page-1)} disabled={page===0||busy} aria-label="Previous page">←</button><div className="dots">{chapters.map((c,i)=><button key={i} onClick={()=>go(i)} aria-label={c.label} aria-current={page===i?'page':undefined} disabled={busy} className={page===i?'selected':''}/>)}</div><button className="next" disabled={busy} onClick={()=>go(page===5?0:page+1)}>{page===0?'Open the book':page===5?'Close the book':'Turn the page'} <span aria-hidden="true">{page===5?'↺':'→'}</span></button></nav>
  <footer>{page===0?'A small story, kept just as it was.':`${page} / ${chapters.length-1}`}</footer>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
