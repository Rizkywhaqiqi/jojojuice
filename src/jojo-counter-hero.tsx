import {useEffect,useRef,useState} from 'react';
import {JOJO_TAGLINE_LEAD,JOJO_TAGLINE_END} from './brand-copy';
import './jojo-counter-hero.css';
import type {CounterControls} from './jojo-counter-scene';

const hotspots=[
 {key:'order',label:'Cara pesan',href:'/how-to-order'},
 {key:'menu',label:'Lihat menu',href:'/menu'},
 {key:'drink',label:'Minuman JOJO',href:'#pilihan-jojo'},
 {key:'story',label:'Cerita JOJO',href:'/story'}
];

export default function CounterHero(){
 const [intro,setIntro]=useState(false);
 const [mode,setMode]=useState<'loading'|'live'|'photo'>('loading');
 const canvas=useRef<HTMLCanvasElement>(null),anchors=useRef<Record<string,HTMLElement|null>>({}),api=useRef<CounterControls|null>(null);
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{setReduced(preference.matches);if(preference.matches)setIntro(false)};
  sync();preference.addEventListener('change',sync);
  return()=>preference.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
  const abort=new AbortController();let timer:ReturnType<typeof setTimeout>;
  if(!canvas.current)return;
  const fallback=()=>{api.current=null;setMode('photo');setIntro(false);Object.values(anchors.current).forEach(node=>{if(node){node.style.removeProperty('left');node.style.removeProperty('top')}})};
  timer=setTimeout(()=>{abort.abort();fallback()},12000);
  import('./jojo-counter-scene').then(({createCounterScene})=>{
   if(abort.signal.aborted||!canvas.current)return;
   return createCounterScene({canvas:canvas.current,anchors:anchors.current,signal:abort.signal,onReady:controls=>{clearTimeout(timer);api.current=controls;setMode('live')},onMotion:setIntro,onFailure:()=>{clearTimeout(timer);fallback()}});
  }).catch(()=>{clearTimeout(timer);fallback()});
  return()=>{clearTimeout(timer);abort.abort()};
 },[]);
 function stop(){api.current?.stop();setIntro(false)}
 function replay(){if(api.current){intro?api.current.stop():api.current.replay()}else setIntro(!intro)}
 return <section className={`jojo-counter-hero${intro?' is-intro':''}${mode==='live'?' is-live':''}`} aria-labelledby="jojo-counter-title">
  <div className="counter-scene">
   <img className="counter-photo" src="/brands/jojo-counter-intro.webp" alt="Interior gerai JOJO dengan segelas jus mangga di tengah meja kasir, papan menu dan blender" width="2048" height="1152" fetchPriority="high" onAnimationEnd={()=>{if(mode!=='live')setIntro(false)}}/>
   <canvas ref={canvas} className="counter-live-canvas" tabIndex={mode==='live'?0:-1} aria-label="Eksplorasi kasir 3D, geser atau gunakan panah kiri dan kanan" />
   <nav className="counter-hotspots" aria-label="Jelajahi gerai JOJO">
    {hotspots.map(({key,label,href})=><a key={key} className={`counter-hotspot counter-hotspot-${key}`} href={href} ref={node=>{anchors.current[key]=node}} onFocus={stop} onClick={stop}><span className="counter-hotspot-dot" aria-hidden="true"/><span className="counter-hotspot-label">{label}</span></a>)}
   </nav>
   {mode==='live'&&<div className="counter-explore-controls" aria-label="Kontrol kamera"><button type="button" onClick={()=>api.current?.left()} aria-label="Lihat kiri">‹</button><button type="button" onClick={()=>api.current?.reset()}>Tengah</button><button type="button" onClick={()=>api.current?.right()} aria-label="Lihat kanan">›</button><span>Geser untuk melihat sekitar</span></div>}
   {!reduced&&mode!=='loading'&&<button className="counter-intro-toggle" type="button" onClick={replay}>{intro?'Lewati intro':'Ulangi intro'}</button>}
  </div>
  <div className="counter-copy" onFocus={stop}>
   <div><h1 id="jojo-counter-title">{JOJO_TAGLINE_LEAD}<br/><em>{JOJO_TAGLINE_END}.</em></h1></div>
   <div className="counter-copy-actions"><p>Jus segar buat nemenin harimu.</p><div className="counter-buttons"><a href="/menu">Lihat menu</a><a href="/how-to-order">Cara pesan</a></div></div>
  </div>
 </section>;
}
