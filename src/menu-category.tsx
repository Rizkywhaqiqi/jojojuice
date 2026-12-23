import {format, type Group} from './menu-data';
import RefresherSeries from './refresher-series';
import './menu-category.css';

export default function MenuCategory({group}:{group:Group}){
 const refresher=group.id==='refresher';
 return <div className={refresher?'menu-category refresher-page':'menu-category'}>
  {refresher?<RefresherSeries group={group}/>:<section className={`menu-category-hero${group.image?' has-image':''}`}>
   <div>
    <a className="menu-category-back" href="/menu#pilihan-menu">Kembali ke katalog</a>
    <h1>{group.title}</h1>
    <p>{group.subtitle}</p>
    <div className="menu-category-actions">
     <a className="button" href="#pilihan-kategori">Lihat pilihan</a>
     <a className="button outline" href="/how-to-order#order-platforms">Pesan JOJO</a>
    </div>
   </div>
   {group.image&&<img src={group.image} alt={group.imageAlt??''} fetchPriority="high"/>}
  </section>}
  <section className={refresher?'refresher-closing menu-category-list':'section menu-category-list'} id="pilihan-kategori">
   {!refresher&&<>
    <h2>Pilihan menu</h2>
    {group.items.map(item=><article className="menu-category-item" key={item.name}>
     <h3>{item.name}</h3><strong>{format(item.price)}</strong>
    </article>)}
   </>}
   {refresher&&<section className="refresher-magazine" aria-labelledby="refresher-goodness-title">
    <header>
     <p className="eyebrow">Goodness in Every Blend</p>
     <h2 id="refresher-goodness-title" lang="en">Embrace the goodness</h2>
     <p className="refresher-magazine-deck">Tiga momen buat menikmati Refresher, dari istirahat siang sampai ketemu teman.</p>
    </header>
    <div className="refresher-magazine-spread">
    <figure className="refresher-magazine-lead">
     <div className="refresher-magazine-media"><img src="/brands/editorial/jojo-street-overhead.webp" alt="Dua teman menikmati makanan dan minuman JOJO dari sudut pandang atas" width="1200" height="1500" loading="lazy"/></div>
     <figcaption><h3>Jeda makan siang</h3><p>Keluar sebentar, cari makan siang, dan ambil satu cup untuk dinikmati sebelum balik beraktivitas.</p></figcaption>
    </figure>
    <div className="refresher-magazine-rail">
    <figure>
     <div className="refresher-magazine-media"><img src="/brands/editorial/jojo-street-moving.webp" alt="Dua orang berjalan sambil membawa minuman JOJO" width="1200" height="1500" loading="lazy"/></div>
     <figcaption><h3>Bawa buat di jalan</h3><p>Mampir ke gerai sebelum lanjut jalan. Kalau waktumu mepet, cek layanan pesan yang tersedia di lokasimu.</p></figcaption>
    </figure>
    <figure>
     <div className="refresher-magazine-media"><img src="/brands/editorial/jojo-street-moment.webp" alt="Dua teman membawa minuman JOJO di dekat tangga" width="1200" height="1500" loading="lazy"/></div>
     <figcaption><h3>Cobain bareng teman</h3><p>Kalau lagi nongkrong, pesan varian yang berbeda. Saling tukar cerita soal rasa mana yang paling kalian suka.</p></figcaption>
    </figure>
    </div>
    </div>
    <p className="refresher-magazine-signoff" lang="en">Real fruits. Real vegetables. Real refresher.</p>
   </section>}
   <p className="menu-category-note">Harga dan ketersediaan bisa berbeda di tiap gerai atau aplikasi.</p>
   <a className="button" href="/how-to-order#order-platforms">Pilih layanan pesan</a>
  </section>
 </div>;
}
