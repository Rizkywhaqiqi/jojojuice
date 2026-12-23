import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {format, type Group} from './menu-data';
import './refresher-series.css';

const refresherProfiles=[
 {title:'Fruity & Tropical', tagline:'Your fruity kind of goodness.', description:'Buat kamu yang suka rasa buah yang familiar dan segar.', drinks:[
  {id:'tropical-twist',tagline:'A taste of tropical goodness.',name:'Tropical Twist', ingredients:'Nanas, jeruk Sunkist, kelapa', taste:'Nanas dan jeruk membuka dengan rasa segar, lalu kelapa memberi sentuhan tropis.'},
  {id:'inner-glow',tagline:'Nourish from within.',name:'Inner Glow',ingredients:'Wortel, apel, jeruk Sunkist, jahe',taste:'Wortel dan apel memberi rasa manis, disusul jeruk dan hangatnya jahe.'},
 ]},
 {title:'Fresh & Green', tagline:'A greener kind of freshness.', description:'Buat kamu yang ingin coba perpaduan buah dan sayur dengan rasa segar.', drinks:[
  {id:'green-n-glow',tagline:'A greener kind of freshness.',name:'Green N Glow',ingredients:'Apel, bayam, nanas, timun',taste:'Bayam dan timun memberi karakter hijau. Apel dan nanas menambah rasa manis-asam.'},
  {id:'vitablends',tagline:'Naturally vibrant, freshly juiced.',name:'Vitablends',ingredients:'Jeruk, apel, bit, seledri',taste:'Bit memberi warna merah pekat. Jeruk dan apel menyeimbangkan karakter bit dan seledri.'},
 ]},
 {title:'Boost & Bold', tagline:'A little boost, a lot of character.', description:'Buat kamu yang suka rasa jeruk yang kuat dengan sentuhan jahe.', drinks:[
  {id:'boost-immunity',tagline:'Bright citrus, a little ginger taste.',name:'Boost Immunity',ingredients:'Jeruk Sunkist, jahe, madu',taste:'Jeruk membuka dengan rasa cerah. Jahe memberi hangat dan madu memberi manis.'},
 ]},
 {title:'Crisp & Refreshing', tagline:'Keep it fresh, keep it fruity.', description:'Buat kamu yang cari minuman buah yang segar dan ringan.', drinks:[
  {id:'detoxify',tagline:'Light, fruity, and refreshing.',name:'Detoxify',ingredients:'Semangka, jeruk nipis, seledri, jahe',taste:'Semangka jadi rasa utamanya. Jeruk nipis memberi asam segar, dengan sentuhan seledri dan jahe.'},
 ]},
];

const refresherDrinks=refresherProfiles.flatMap(profile=>
 profile.drinks.map(drink=>({...drink, profile:profile.title, profileTagline:profile.tagline, description:profile.description}))
);
type RefresherDrink=(typeof refresherDrinks)[number];

const themes=[
 {id:'boost-immunity',displayWord:'IMMUNITY',theme:'#b96a1c',accent:'#ffd166'},
 {id:'detoxify',displayWord:'DETOX',theme:'#2f6f4e',accent:'#b7e4c7'},
 {id:'green-n-glow',displayWord:'GREENGLOW',theme:'#3e6b2b',accent:'#d8f3dc'},
 {id:'inner-glow',displayWord:'INNERGLOW',theme:'#9e3b4b',accent:'#ffc2d1'},
 {id:'tropical-twist',displayWord:'TROPICAL',theme:'#c85a17',accent:'#ffbe0b'},
 {id:'vitablends',displayWord:'VITABLEND',theme:'#3b4d9c',accent:'#bde0fe'},
] as const;
const slides=themes.map(theme=>{
 const drink=refresherDrinks.find(item=>item.id===theme.id);
 if(!drink)throw new Error('Missing Refresher profile: '+theme.id);
 return {...drink,...theme};
});
const orderHref='/how-to-order#order-platforms';
const pad=(number:number)=>String(number).padStart(2,'0');
type Direction=1|-1;
type SlideState={index:number;previous:number;direction:Direction};

export default function RefresherSeries({group}:{group:Group}){
 const [slide,setSlide]=useState<SlideState>({index:0,previous:0,direction:1});
 const active=slides[slide.index];
 const item=group.items.find(product=>product.name===active.name);
 const [selected,setSelected]=useState<RefresherDrink|null>(null);
 const selectedPrice=selected?group.items.find(product=>product.name===selected.name)?.price:undefined;
 const stageRef=useRef<HTMLDivElement>(null);
 const dialogRef=useRef<HTMLDialogElement>(null);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const originalHash=useRef('');
 const swipeStart=useRef<{id:number;x:number;y:number}|null>(null);
 const wheelLock=useRef(0);

 function choose(index:number,direction?:Direction){
  if(index===slide.index)return;
  setSlide({index,previous:slide.index,direction:direction??(index>slide.index?1:-1)});
  window.history.replaceState(window.history.state,'','#'+slides[index].id+'-poster');
 }
 function step(direction:Direction){
  choose((slide.index+direction+slides.length)%slides.length,direction);
 }

 // Preserve existing homepage and catalogue deep links, including the detail dialog.
 useEffect(()=>{
  const syncHash=()=>{
   const hash=window.location.hash.slice(1);
   const index=slides.findIndex(product=>hash===product.id||hash===product.id+'-poster'||hash==='cerita-'+product.id);
   if(index<0)return;
   setSlide(previous=>previous.index===index?previous:{index,previous:previous.index,direction:index>previous.index?1:-1});
   if(hash===slides[index].id){
    originalHash.current='#'+slides[index].id+'-poster';
    setSelected(slides[index]);
   }else dialogRef.current?.close();
  };
  syncHash();
  window.addEventListener('hashchange',syncHash);
  return()=>window.removeEventListener('hashchange',syncHash);
 },[]);
 useEffect(()=>{
  if(selected&&!dialogRef.current?.open)dialogRef.current?.showModal();
 },[selected]);

 // Restrict wheel interception to the focused/hovered stage; release scrolling at either edge.
 // A native non-passive listener is required because React wheel listeners are passive.
 useEffect(()=>{
  const stage=stageRef.current;
  if(!stage)return;
  const onWheel=(event:WheelEvent)=>{
   if(event.ctrlKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX)||Math.abs(event.deltaY)<4||
    (event.target instanceof Element&&event.target.closest('a,button')))return;
   const direction:Direction=event.deltaY>0?1:-1;
   const next=slide.index+direction;
   if(next<0||next>=slides.length)return;
   event.preventDefault();
   const now=performance.now();
   if(now<wheelLock.current)return;
   wheelLock.current=now+400;
   setSlide({index:next,previous:slide.index,direction});
   window.history.replaceState(window.history.state,'','#'+slides[next].id+'-poster');
  };
  stage.addEventListener('wheel',onWheel,{passive:false});
  return()=>stage.removeEventListener('wheel',onWheel);
 },[slide.index]);

 function openDetails(trigger:HTMLButtonElement){
  triggerRef.current=trigger;
  originalHash.current=window.location.hash||'#'+active.id+'-poster';
  window.history.replaceState(window.history.state,'','#'+active.id);
  setSelected(active);
 }
 function closeDetails(){
  if(selected&&window.location.hash==='#'+selected.id){
   window.history.replaceState(window.history.state,'',originalHash.current);
  }
  (triggerRef.current??stageRef.current)?.focus({preventScroll:true});
  triggerRef.current=null;
  setSelected(null);
 }

 return <>
  <section className="refresher-showcase" id="cerita-refresher" aria-labelledby="refresher-series-title"
   style={{'--rs-theme':active.theme,'--rs-accent':active.accent} as CSSProperties}>
   <div className="rs-stage" ref={stageRef} tabIndex={0} role="region" aria-roledescription="carousel"
    aria-label="Enam varian Refresher Series. Gunakan panah atas atau bawah untuk mengganti varian."
    data-direction={slide.direction===1?'next':'previous'}
    onKeyDown={event=>{
     if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
     event.preventDefault();
     step(event.key==='ArrowDown'?1:-1);
    }}>
    <div className="rs-heading">
     <a href="/menu#pilihan-menu" className="rs-back">← Katalog menu</a>
     <h1 id="refresher-series-title">{group.title}</h1>
    </div>

    <div className="rs-art"
     onPointerDown={event=>{
      if(!event.isPrimary||event.button!==0)return;
      swipeStart.current={id:event.pointerId,x:event.clientX,y:event.clientY};
      event.currentTarget.setPointerCapture(event.pointerId);
     }}
     onPointerCancel={()=>{swipeStart.current=null}}
     onPointerUp={event=>{
      const start=swipeStart.current;
      swipeStart.current=null;
      if(!start||start.id!==event.pointerId)return;
      const dx=event.clientX-start.x,dy=event.clientY-start.y;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.2)step(dx<0?1:-1);
     }}>
     {slides.map((product,index)=><div key={product.id} className="rs-visual"
      data-state={index===slide.index?'active':index===slide.previous?'leaving':'hidden'}
      aria-hidden={index!==slide.index} style={{'--rs-letters':product.displayWord.length} as CSSProperties}>
      <span className="rs-word" aria-hidden="true">{product.displayWord}</span>
      <img className="rs-ingredients" src={'/brands/refresher/ingredients-'+product.id+'.webp'}
       width="480" height="480" alt="" decoding="async" draggable={false}/>
      <img className="rs-cup" src={'/brands/refresher/'+product.id+'.webp'}
       width="360" height="600" alt={'Cup JOJO '+product.name} draggable={false}
       fetchPriority={index===0?'high':'low'} decoding="async"/>
     </div>)}
    </div>

    <div className="rs-info">
     <div className="rs-product" key={active.id} aria-live="polite" aria-atomic="true">
      <h2>{active.name}</h2>
      <p>{item?.description??active.taste}</p>
     </div>
     <div className="rs-selectors" role="group" aria-label="Pilih varian">
      {slides.map((product,index)=><button type="button" key={product.id}
       aria-pressed={index===slide.index} onClick={()=>choose(index)}>{product.name}</button>)}
     </div>
     <div className="rs-actions">
      <a className="rs-order" href={orderHref}>Pesan sekarang{item&&<strong>{format(item.price)}</strong>}<svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg></a>
      <button type="button" className="rs-details" aria-haspopup="dialog" onClick={event=>openDetails(event.currentTarget)}>Cek profil rasa</button>
     </div>
    </div>

    <div className="rs-navigation" role="group" aria-label="Navigasi slide">
     <button type="button" aria-label="Varian sebelumnya" onClick={()=>step(-1)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
     </button>
     <button type="button" aria-label="Varian berikutnya" onClick={()=>step(1)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>
     </button>
     <span className="rs-count" aria-label={`Slide ${slide.index+1} dari ${slides.length}`}>{pad(slide.index+1)} / {pad(slides.length)}</span>
    </div>
   </div>
  </section>
  <dialog className="refresher-dialog" ref={dialogRef} aria-labelledby="refresher-variant-title" onClose={closeDetails}
   onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
   {selected&&<div className="refresher-dialog-body">
    <button type="button" className="refresher-dialog-close" aria-label="Tutup detail varian"
     onClick={()=>dialogRef.current?.close()} autoFocus>
     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
    <p className="eyebrow">{selected.profile}</p>
    <h2 id="refresher-variant-title">{selected.name}</h2>
    {selectedPrice!==undefined&&<strong className="refresher-dialog-price">{format(selectedPrice)}</strong>}
    <dl><dt>Bahan</dt><dd>{selected.ingredients}</dd><dt>Rasanya</dt><dd>{selected.taste}</dd>{selected.profileTagline!==selected.tagline&&<><dt>{selected.profile}</dt><dd lang="en">{selected.profileTagline}</dd></>}</dl>
    <a className="button" href={orderHref}>Pilih layanan pesan</a>
   </div>}
  </dialog>
 </>;
}
