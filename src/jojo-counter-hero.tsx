import {useEffect,useState} from 'react';
import {JOJO_TAGLINE_LEAD,JOJO_TAGLINE_END} from './brand-copy';
import './jojo-counter-hero.css';

const hotspots=[
 {key:'order',label:'Cara pesan',href:'/how-to-order'},
 {key:'menu',label:'Lihat menu',href:'/menu'},
 {key:'drink',label:'Minuman JOJO',href:'#pilihan-jojo'}
];

export default function CounterHero(){
 const [intro,setIntro]=useState(false);
 const [loaded,setLoaded]=useState(false);
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{setReduced(preference.matches);if(preference.matches)setIntro(false)};
  sync();preference.addEventListener('change',sync);
  return()=>preference.removeEventListener('change',sync);
 },[]);
 function ready(){
  if(loaded)return;
  setLoaded(true);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setIntro(true);
 }
 return <section className={`jojo-counter-hero${intro?' is-intro':''}`} aria-labelledby="jojo-counter-title">
  <div className="counter-scene">
   <img className="counter-photo" src="/brands/jojo-counter-intro.webp" alt="Interior gerai JOJO dengan segelas jus mangga di tengah meja kasir, papan menu dan blender" width="2048" height="1152" fetchPriority="high" onLoad={ready} onAnimationEnd={()=>setIntro(false)}/>
   <nav className="counter-hotspots" aria-label="Jelajahi gerai JOJO">
    {hotspots.map(({key,label,href})=><a key={key} className={`counter-hotspot counter-hotspot-${key}`} href={href} onFocus={()=>setIntro(false)} onClick={()=>setIntro(false)}><span className="counter-hotspot-dot" aria-hidden="true"/><span className="counter-hotspot-label">{label}</span></a>)}
   </nav>
   {!reduced&&<button className="counter-intro-toggle" type="button" onClick={()=>setIntro(!intro)}>{intro?'Lewati intro':'Ulangi intro'}</button>}
  </div>
  <div className="counter-copy" onFocus={()=>setIntro(false)}>
   <div><h1 id="jojo-counter-title">{JOJO_TAGLINE_LEAD}<br/><em>{JOJO_TAGLINE_END}.</em></h1></div>
   <div className="counter-copy-actions"><p>Jus segar buat nemenin harimu.</p><div className="counter-buttons"><a href="/menu">Lihat menu</a><a href="/how-to-order">Cara pesan</a></div></div>
  </div>
 </section>;
}
