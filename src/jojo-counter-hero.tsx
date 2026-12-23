import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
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
 const [progress,setProgress]=useState(0);
 const [stage,setStage]=useState('Menyiapkan pengalaman JOJO');
 const [slow,setSlow]=useState(false);
 const skip=useRef<()=>void>(()=>{});
 const [mode,setMode]=useState<'loading'|'live'|'photo'>('loading');
 const canvas=useRef<HTMLCanvasElement>(null),anchors=useRef<Record<string,HTMLElement|null>>({}),api=useRef<CounterControls|null>(null);
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{if(preference.matches)setIntro(false)};
  sync();preference.addEventListener('change',sync);
  return()=>preference.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
  const abort=new AbortController();let timer:ReturnType<typeof setTimeout>, reveal:ReturnType<typeof setTimeout>;
  if(!canvas.current)return;
  let active=true;
  const fallback=()=>{if(!active)return;abort.abort();clearTimeout(timer);clearTimeout(reveal);api.current=null;setMode('photo');setIntro(false);Object.values(anchors.current).forEach(node=>{if(node){node.style.removeProperty('left');node.style.removeProperty('top')}})};
  skip.current=fallback;
  const slowTimer=setTimeout(()=>setSlow(true),6500);
  timer=setTimeout(fallback,25000);
  import('./jojo-counter-scene').then(({createCounterScene})=>{
   if(abort.signal.aborted||!canvas.current)return;
   return createCounterScene({canvas:canvas.current,anchors:anchors.current,signal:abort.signal,
    onProgress:(value,label)=>{if(active&&!abort.signal.aborted){setProgress(value);setStage(label)}},
    onReady:controls=>{if(!active||abort.signal.aborted)return;clearTimeout(timer);clearTimeout(slowTimer);api.current=controls;
      setProgress(100);setIntro(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);setMode('live');
      reveal=setTimeout(()=>{if(active&&!abort.signal.aborted)controls.replay()},350)},
    onMotion:setIntro,onFailure:fallback});
  }).catch(fallback);
  return()=>{active=false;clearTimeout(timer);clearTimeout(slowTimer);clearTimeout(reveal);abort.abort()};
 },[]);
 useEffect(()=>{
  if(mode!=='loading')return;
  const before=document.body.style.overflow;document.body.style.overflow='hidden';
  const root=document.getElementById('root');const previousInert=root?.inert??false;if(root)root.inert=true;
  return()=>{document.body.style.overflow=before;if(root)root.inert=previousInert};
 },[mode]);
 function stop(){api.current?.stop();setIntro(false)}
 return <section className={`jojo-counter-hero${intro?' is-intro':''}${mode==='live'?' is-live':''}`} aria-labelledby="jojo-counter-title">
  {createPortal(<div className={`jojo-preloader${mode==='loading'?'':' is-dismissed'}`} aria-hidden={mode!=='loading'} role="status" aria-live="polite">
   <div className="jojo-preloader-content">
    <img src="/brands/jojo-loader.webp" alt="JOJO" width="112" height="112" fetchPriority="high" />
    <div className="jojo-preloader-track" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{width:`${progress}%`}}/></div>
    <p>{stage} <span>{progress}%</span></p>
    {slow&&mode==='loading'&&<button type="button" onClick={()=>skip.current()}>Lanjut tanpa 3D</button>}
   </div>
  </div>,document.body)}
  <div className="counter-scene">
   <img className="counter-photo" src="/brands/jojo-counter-intro.webp" alt="Interior gerai JOJO dengan segelas jus mangga di tengah meja kasir, papan menu dan blender" width="2048" height="1152" fetchPriority="high"/>
   <canvas ref={canvas} className="counter-live-canvas" tabIndex={mode==='live'?0:-1} aria-label="Eksplorasi kasir 3D, geser atau gunakan panah kiri dan kanan" />
   <nav className="counter-hotspots" aria-label="Jelajahi gerai JOJO">
    {hotspots.map(({key,label,href})=><a key={key} className={`counter-hotspot counter-hotspot-${key}`} href={href} ref={node=>{anchors.current[key]=node}} onFocus={stop} onClick={stop}><span className="counter-hotspot-dot" aria-hidden="true"/><span className="counter-hotspot-label">{label}</span></a>)}
   </nav>
   {mode==='live'&&!intro&&<p className="counter-drag-hint">Geser untuk melihat sekitar</p>}
  </div>
  <div className="counter-copy" onFocus={stop}>
   <div><h1 id="jojo-counter-title">{JOJO_TAGLINE_LEAD}<br/><em>{JOJO_TAGLINE_END}.</em></h1></div>
   <div className="counter-copy-actions"><p>Jus segar buat nemenin harimu.</p><div className="counter-buttons"><a href="/menu">Lihat menu</a><a href="/how-to-order">Cara pesan</a></div></div>
  </div>
 </section>;
}

