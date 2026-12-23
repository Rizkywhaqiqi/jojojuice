import {JOJO_TAGLINE} from './brand-copy';
import {JOJO_LINKS} from './jojo-links';
import {useEffect,useMemo,useRef,useState} from 'react';
import './menu-catalog.css';

import {categoryHref, format, groups} from './menu-data';

const drinkIds=new Set(['refresher','special','juice','mixed','oreo','foam','coffee','tea','chocolate','others']);
type Family='all'|'drink'|'food'|'favorite';
type Sort='default'|'low'|'high';
export default function MenuCatalog(){
 const [initialFilters]=useState(()=>{
  const params=new URLSearchParams(window.location.search);
  const family=params.get('jenis');
  const sort=params.get('urut');
  return {
   family:family==='drink'||family==='food'||family==='favorite'?family:'all',
   category:params.get('kategori')||'all',
   query:params.get('q')||'',
   sort:sort==='low'||sort==='high'?sort:'default'
  } satisfies {family:Family;category:string;query:string;sort:Sort};
 });
 const [family,setFamily]=useState<Family>(initialFilters.family);
 const [requestedCategory,setCategory]=useState(initialFilters.category);
 const [query,setQuery]=useState(initialFilters.query);
 const [sort,setSort]=useState<Sort>(initialFilters.sort);
 const availableGroups=useMemo(()=>groups.filter(group=>family==='all'||(family==='drink'?drinkIds.has(group.id):family==='food'?!drinkIds.has(group.id):group.items.some(item=>item.featured))),[family]);
 const category=availableGroups.some(group=>group.id===requestedCategory)?requestedCategory:'all';
 useEffect(()=>{
  const url=new URL(window.location.href);
  const filters={jenis:family==='all'?'':family,kategori:category==='all'?'':category,q:query.trim(),urut:sort==='default'?'':sort};
  Object.entries(filters).forEach(([key,value])=>value?url.searchParams.set(key,value):url.searchParams.delete(key));
  if(url.href!==window.location.href)window.history.replaceState(window.history.state,'',url);
 },[family,category,query,sort]);
 const resultsRef=useRef<HTMLDivElement>(null);
 const focusResults=()=>{
  requestAnimationFrame(()=>{
   resultsRef.current?.focus({preventScroll:true});
   resultsRef.current?.scrollIntoView({block:'start',behavior:'instant'});
  });
 };
 const openCategory=(id:string)=>{
  setCategory(id);setQuery('');setSort('default');focusResults();
 };
 const search=query.trim().toLocaleLowerCase('id');
 const filtered=useMemo(()=>availableGroups.filter(group=>category==='all'||category===group.id).map(group=>{
  const items=group.items.filter(item=>(family!=='favorite'||item.featured)&&(!search||[item.name,group.title,group.subtitle].some(text=>text.toLocaleLowerCase('id').includes(search))));
  return {...group,items};
 }).filter(group=>group.items.length>0),[availableGroups,category,search,family]);
 // When sorting by price, compare ALL matching items across category boundaries.
 const sortedItems=useMemo(()=>filtered.flatMap(group=>group.items.map(item=>({
  ...item,groupTitle:group.title,groupId:group.id
 }))).sort((a,b)=>sort==='high'?b.price-a.price:a.price-b.price),[filtered,sort]);
 const count=filtered.reduce((sum,g)=>sum+g.items.length,0);
 const total=groups.reduce((sum,g)=>sum+g.items.length,0);
 const chooseFamily=(next:Family)=>{setFamily(next);setCategory('all')};
 const reset=()=>{setFamily('all');setCategory('all');setQuery('');setSort('default')};
 const overview=category==='all'&&!search&&sort==='default';
 const modified=family!=='all'||category!=='all'||query||sort!=='default';
 const activeTitle=availableGroups.find(group=>group.id===category)?.title;
 const featured=[
  {name:'Green N Glow',image:'/brands/jojo-green.webp',href:'/refresher#green-n-glow',groupId:'refresher'},
  {name:'Dragon Ball',image:'/brands/jojo-dragon.webp',href:'/menu?kategori=special&q=Dragon%20Ball#hasil-menu',groupId:'special'},
  {name:'Fruit Juice',image:'/brands/jojo-refresh.webp',href:'/menu?kategori=juice#hasil-menu',groupId:'juice'}
 ];
 return <div className="menu-catalog">
  <section className="catalog-intro">
   <img className="catalog-intro-photo" src="/brands/jojo-photo-2.webp" alt="Keranjang buah tropis bersama cup JOJO Juice" fetchPriority="high"/>
   <div className="catalog-intro-shade" aria-hidden="true"/>
   <div className="catalog-intro-content">
    <span className="eyebrow">{JOJO_TAGLINE.toUpperCase()}</span>
    <h1>Menu <span>JOJO</span></h1>
    <p>Lagi pengin jus, kopi, atau camilan? Cek pilihan dan harganya di sini.</p>
    <div className="catalog-intro-links"><a className="button" href="#pilihan-menu">Lihat pilihan</a><span className="catalog-hero-counter">{total} PILIHAN · {groups.length} KATEGORI</span></div>
   </div>
  </section>
  <section className="catalog-featured" aria-label="Pilihan minuman JOJO">
   <div className="catalog-featured-text"><h2>Jus <em>favorit</em></h2><p>Temukan minuman pilihanmu sebelum menjelajahi semua kategori.</p></div>
   <div className="catalog-featured-images">
    {featured.map(product=>{
     const group=groups.find(g=>g.id===product.groupId)!;
     const item=group.items.find(i=>i.name===product.name);
     const price=item?format(item.price):'Mulai '+format(Math.min(...group.items.map(i=>i.price)));
     return <a href={product.href} key={product.name} className="catalog-featured-link"><figure>
      <img src={product.image} alt="" loading="lazy" width="360" height="400"/>
      <figcaption><span><b>{product.name}</b><small>{price}</small></span><span className="catalog-chevron" aria-hidden="true"/></figcaption>
     </figure></a>;
    })}
   </div>
  </section>
  <section className="catalog-body section" id="pilihan-menu">
   <div className="catalog-body-head"><div><h2>Katalog <em>menu</em></h2></div><p>Pilih kategori atau cari langsung nama minuman dan makanan favoritmu.</p></div>
   <div className="catalog-controls">
    <div className="catalog-families" role="group" aria-label="Jenis menu">
     {([{id:'all',label:'Semua'},{id:'drink',label:'Minuman'},{id:'food',label:'Makanan'},{id:'favorite',label:'Favorit'}] as const).map(tab=><button key={tab.id} type="button" className={family===tab.id?'active':''} aria-pressed={family===tab.id} onClick={()=>chooseFamily(tab.id)}>{tab.label}</button>)}
    </div>
    <div className="catalog-control-row">
     <label className="catalog-search"><span className="sr-only">Cari menu</span><span className="catalog-search-icon" aria-hidden="true"/><input type="search" value={query} onChange={event=>{setCategory('all');setQuery(event.target.value)}} placeholder="Cari menu atau kategori..." aria-label="Cari nama menu"/>{query&&<button type="button" onClick={()=>setQuery('')} aria-label="Hapus pencarian">×</button>}</label>
     <label className="catalog-control-select catalog-mobile-category"><span>Kategori</span><select value={category} onChange={event=>{setCategory(event.target.value);setQuery('')}} aria-label="Pilih kategori"><option value="all">Semua kategori</option>{availableGroups.map(group=><option value={group.id} key={group.id}>{group.title}</option>)}</select></label>
     <label className="catalog-control-select catalog-sort"><span className="sr-only">Urutkan</span><select value={sort} onChange={event=>setSort(event.target.value as Sort)} aria-label="Urutkan berdasarkan harga"><option value="default">Urutan menu</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></label>
    </div>
   </div>
   <div className="catalog-layout">
    <aside className="catalog-sidebar" aria-label="Kategori menu">
     <h3>Kategori</h3>
     <div className="catalog-category-shortcuts" role="group" aria-label="Pilih kategori">
      <button type="button" className={category==='all'?'active':''} aria-pressed={category==='all'} onClick={()=>{setCategory('all');setQuery('')}}>Semua kategori</button>
      {availableGroups.map(group=><button type="button" key={group.id} className={category===group.id?'active':''} aria-pressed={category===group.id} onClick={()=>{setCategory(group.id);setQuery('')}}>{group.title}<span>{group.items.length}</span></button>)}
     </div>
    </aside>
    <div className="catalog-main">
     <div className="catalog-result-line" id="hasil-menu" tabIndex={-1} ref={resultsRef}>
      <div><h3>{search?'Hasil pencarian':activeTitle??'Explore the menu'}</h3><p aria-live="polite"><strong>{count}</strong> produk · {filtered.length} kategori</p></div>
      {modified&&<button type="button" className="catalog-reset" onClick={reset}>Reset filter</button>}
     </div>
     {count===0?<div className="catalog-empty"><h3>Menu tidak ditemukan</h3><p>Coba kata lain atau reset filter.</p><button type="button" className="button" onClick={reset}>Lihat semua menu</button></div>:overview?
      <div className="catalog-category-grid" aria-label="Jelajahi kategori">
       {filtered.map(group=>{
        const image=group.id==='refresher'?'/brands/refresher/green-n-glow.webp':group.image;
        const prices=group.items.map(i=>i.price),min=Math.min(...prices),max=Math.max(...prices);
        return <button type="button" className={'catalog-category-tile'+(image?' has-photo':'')+(group.id==='refresher'?' is-refresher':'')} key={group.id} onClick={()=>openCategory(group.id)}>
         {image&&<div className="catalog-tile-art">{group.id==='refresher'&&<span aria-hidden="true">FRESH<br/>BLENDS</span>}<img src={image} alt="" loading="lazy" width="360" height="400"/></div>}
         <div className="catalog-tile-text"><span className="catalog-tile-title">{group.title}<span className="catalog-chevron" aria-hidden="true"/></span><span className="catalog-tile-meta">{group.items.length} varian · {min===max?'':'Mulai '}{format(min)}</span></div>
        </button>;
       })}
      </div>:sort!=='default'?<div className="catalog-price-list" aria-label={sort==='low'?'Menu dari harga terendah':'Menu dari harga tertinggi'}>
       {sortedItems.map(item=><article className="catalog-price-item" key={item.groupId+'-'+item.name}>
        <div><a className="catalog-price-category" href={categoryHref(item.groupId)}>{item.groupTitle}</a><h3>{item.name}</h3>{item.featured&&<span className="catalog-favorite">Favorit</span>}</div>
        <strong>{format(item.price)}</strong>
       </article>)}
      </div>:<div className="catalog-results">{filtered.map(group=><section className="catalog-group" key={group.id} aria-labelledby={'cat-'+group.id}>
       <div className="catalog-group-top"><div><h3 id={'cat-'+group.id}>{group.title}</h3><p>{group.subtitle}</p><a className="catalog-inline-cta" href={categoryHref(group.id)}>{group.id==='refresher'?'Explore Refresher Series':'Lihat halaman '+group.title} <span className="catalog-chevron" aria-hidden="true"/></a></div>{group.image&&<img src={group.image} alt={group.imageAlt||group.title} width="160" height="165" loading="lazy"/>}</div>
       <div className="catalog-item-grid">{group.items.map(item=><article className="catalog-item" key={item.name}><div><span className="catalog-item-name">{item.name}</span>{item.featured&&<span className="catalog-favorite">Favorit</span>}</div><strong>{format(item.price)}</strong></article>)}</div>
      </section>)}</div>}
    </div>
   </div>
   <aside className="catalog-note"><strong>INFO MENU</strong><p>Harga disalin dari materi menu JOJO; terdapat perbedaan harga pada sebagian materi. Silakan konfirmasi harga dan stok terbaru langsung ke outlet.</p><p><strong>TOPPING +Rp 4.000:</strong> Chia Seed, Bubble, Grass Jelly, Coffee Jelly, Rainbow Jelly, Nata De Coco, Popping Boba, Bouncing Pearl.</p></aside>
   <div className="jojo-official-menu-links"><span className="eyebrow">MATERI MENU RESMI</span><p>Butuh versi asli dari JOJO? Lihat menu melalui tautan Google Drive resmi.</p><div><a href={JOJO_LINKS.juiceMenu} target="_blank" rel="noopener noreferrer">MENU JOJO JUICE</a><a href={JOJO_LINKS.dailyBarMenu} target="_blank" rel="noopener noreferrer">MENU JOJO DAILY BAR</a></div></div>
   <div className="catalog-footer-cta"><div><h2>Pesan JOJO</h2></div><a className="button" href={JOJO_LINKS.esb} target="_blank" rel="noopener noreferrer">Pesan lewat ESB</a></div>
  </section>
 </div>;
}
