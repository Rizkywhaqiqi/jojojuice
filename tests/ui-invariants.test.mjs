import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const read=(name)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const home=read('src/editorial-home.tsx');
const menu=read('src/menu-catalog.tsx');
const counter=read('src/jojo-counter-hero.tsx');
const counterCss=read('src/jojo-counter-hero.css');
const motion=read('src/site-motion.tsx');
const css=read('src/motion.css');

test('homepage camera pulls back from the supplied shop photograph with accessible hotspot navigation',()=>{
 assert.ok(home.includes('<CounterHero/>'));
 assert.ok(counter.includes('src="/brands/jojo-counter-intro.webp"'));
 assert.ok(existsSync(new URL('../public/brands/jojo-counter-intro.webp',import.meta.url)));
 for(const route of ['/menu','/how-to-order','#pilihan-jojo'])assert.ok(counter.includes(route));
 assert.ok(home.includes('id="pilihan-jojo"'));
 assert.ok(counter.includes('counter-drag-hint'));
 assert.doesNotMatch(counter,/Ulangi intro|Lewati intro|counter-explore-controls|>Tengah</);
 assert.match(counterCss,/is-live .counter-photo\{visibility:hidden/);
 assert.doesNotMatch(counterCss,/@keyframes counter-pullback|counter-photo-to-model/);
 assert.ok(counterCss.includes('prefers-reduced-motion:reduce'));
});

test('one muted looping film follows the homepage hero',()=>{
 assert.equal((home.match(/<JOJOFilm\s*\/>/g)??[]).length,1);
 assert.equal((home.match(/<JOJOVideo\b/g)??[]).length,1);
 assert.match(home,/muted loop playsInline/);
 assert.ok(existsSync(new URL('../public/media/jojovid.mp4',import.meta.url)));
});

test('menu hero retains its original JOJO fruit basket image',()=>{
 assert.match(menu,/className="catalog-intro-photo" src="\/brands\/jojo-photo-2\.webp"/);
 assert.ok(existsSync(new URL('../public/brands/jojo-photo-2.webp',import.meta.url)));
});

test('GSAP motion supports live reduced-motion updates and cleans up on route lifecycle',()=>{
 assert.match(motion,/gsap\.matchMedia\(\)/);
 assert.match(motion,/prefers-reduced-motion: no-preference/);
 assert.match(motion,/media\.revert\(\)/);
 assert.match(motion,/context\.revert\(\)/);
 assert.match(motion,/ScrollTrigger/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test('menu filters are retained for the UI audit',()=>{
 assert.match(menu,/catalog-category-shortcuts/);
 assert.match(menu,/catalog-control-row/);
 assert.match(menu,/catalog-empty/);
});

test('all secondary routes have a working page hero and in-page destination',()=>{
 const app=read('src/App.tsx');
 const directory=read('src/jojo-directory.tsx');
 assert.match(app,/function Banner\(\{title,image,eyebrow,copy,cta,href\}/);
 assert.match(app,/href="#cerita-jojo"/);
 assert.match(app,/href="#outlet-list"/);
 assert.match(app,/href="#contact-channels"/);
 assert.match(app,/id="cerita-jojo"/);
 assert.match(directory,/id="outlet-list"/);
 assert.match(directory,/id="contact-channels"/);
});

test('outlet search exposes filtering status and an explicit reset',()=>{
 const directory=read('src/jojo-directory.tsx');
 assert.match(directory,/role="status" aria-live="polite"/);
 assert.match(directory,/Hapus pencarian outlet/);
 assert.match(directory,/RESET FILTER/);
});

test('two uploaded JOJO moments silently loop in Home instead of Story',()=>{
 const app=read('src/App.tsx');
 const home=read('src/editorial-home.tsx');
 const story=app.slice(app.indexOf('function Story(){'),app.indexOf('function Menu(){'));
 assert.equal((home.match(/<JOJOMomentVideo source=/g)??[]).length,2);
 const welcomeStart=home.indexOf('<section className="jojo-tropical-story"');
 const everydayStart=home.indexOf('<section className="jojo-tropical-feature');
 const favoritesStart=home.indexOf('<section className="jojo-paper jojo-picks"');
 const firstClip=home.indexOf('source="/media/jojo-moments-1.mp4"');
 const secondClip=home.indexOf('source="/media/jojo-moments-2.mp4"');
 const welcomeHeading=home.indexOf('id="jojo-tropical-title"');
 const everydayHeading=home.indexOf('id="jojo-feature-title"');
 assert.ok(welcomeStart<welcomeHeading&&welcomeHeading<everydayStart&&everydayStart<firstClip);
 assert.ok(everydayStart<everydayHeading&&everydayHeading<firstClip&&firstClip<favoritesStart&&favoritesStart<secondClip);
 assert.ok(!home.includes('jojo-tropical-video-pair'));
 assert.ok(home.includes('const ref=useCoordinatedVideo()'));
 const coordinator=read('src/use-coordinated-video.ts');
 assert.ok(coordinator.includes('const candidates=new Map'));
 assert.ok(coordinator.includes('const canPlay=!document.hidden'));
 assert.ok(coordinator.includes('active.pause()'));
 assert.ok(coordinator.includes("reduced.addEventListener('change',reconcile)"));
 assert.match(home,/source="\/media\/jojo-moments-1\.mp4"/);
 assert.match(home,/source="\/media\/jojo-moments-2\.mp4"/);
 assert.doesNotMatch(story,/jojo-moments-[12]\.mp4/);
 for(const file of ['jojo-moments-1.mp4','jojo-moments-2.mp4','jojo-moments-1-poster.webp','jojo-moments-2-poster.webp']){
  assert.ok(existsSync(new URL('../public/media/'+file,import.meta.url)),file+' must be deployed');
 }
});

test('mobile navigation dialog effects rerun after open changes',()=>{
 const app=read('src/App.tsx');
 const begin=app.indexOf('const background=Array.from(document.querySelectorAll');
 const end=app.indexOf('useEffect(()=>{const onResize',begin);
 assert.ok(begin>0&&end>begin);
 const effect=app.slice(begin,end);
 assert.ok(effect.includes('},[open]);'));
 assert.ok(effect.includes("document.addEventListener('keydown',onKey)"));
 assert.ok(effect.includes("document.addEventListener('focusin',onFocus)"));
 assert.ok(effect.includes('oldInert.forEach'));
});
test('menu catalog has a single responsive category control per viewport and keyboard-focused category results',()=>{
 const menu=read('src/menu-catalog.tsx');
 const styles=read('src/menu-catalog.css');
 assert.ok(menu.includes('catalog-sidebar'));
 assert.ok(menu.includes('catalog-mobile-category'));
 assert.ok(menu.includes('resultsRef.current?.focus({preventScroll:true})'));
 assert.ok(styles.includes('.menu-catalog .catalog-sidebar{display:none}'));
 assert.ok(styles.includes('.menu-catalog .catalog-mobile-category{display:flex}'));
});
test('final ordering step is an accessible instruction not a fake CTA',()=>{
 const guide=read('src/how-to-order.tsx');
 assert.ok(guide.includes('KONFIRMASI DI PLATFORM PILIHANMU'));
 assert.ok(guide.includes('<p className="how-order-step-finish" role="note">'));
 assert.ok(!guide.includes('LANJUTKAN DI APLIKASI'));
});

test('new JOJO lifestyle, freshness and outlet editorial photo sets render in intended routes',()=>{
 const app=read('src/App.tsx');
 const home=read('src/editorial-home.tsx');
 const gallery=read('src/jojo-editorial-gallery.tsx');
 assert.ok(app.includes('<StoryNature/>')&&app.includes('<StoryStreet/>'));
 assert.ok(app.includes('<OutletExperience/>'));
 assert.ok(app.includes('image="editorial/jojo-interior-space.webp"'));
 assert.ok(gallery.includes('jojo-street-drink.webp'));
 for(const name of [
  'jojo-street-drink','jojo-street-overhead',
  'jojo-street-moment','jojo-street-moving','jojo-avocado-harvest',
  'jojo-avocado-tree','jojo-avocado-juice','jojo-interior-counter',
  'jojo-interior-space','jojo-interior-seating','jojo-interior-brand'
 ]){
  assert.ok(existsSync(new URL('../public/brands/editorial/'+name+'.webp',import.meta.url)),name+' asset required');
  assert.ok(gallery.includes(name+'.webp')||home.includes(name+'.webp'),name+' is referenced');
 }
});

test('existing looping homepage videos remain untouched by new visual galleries',()=>{
 const home=read('src/editorial-home.tsx');
 assert.equal(home.split('<JOJOFilm/>').length-1,1);
 assert.equal((home.match(/<JOJOMomentVideo source=/g)??[]).length,2);
 assert.ok(home.includes('jojo-moments-1.mp4')&&home.includes('jojo-moments-2.mp4'));
 assert.ok(!read('src/jojo-editorial-gallery.tsx').includes('<video'));
});

test('homepage editorial sections follow the mobile sequence at every viewport',()=>{
 const home=read('src/editorial-home.tsx');
 const css=read('src/editorial-home.css');
 assert.match(home,/sectionOrder=\['counter','welcome','film','everyday','city','picks','gather','community','closing'\]/);
 const welcome=home.indexOf('<section className="jojo-tropical-story"');
 const everyday=home.indexOf('<section className="jojo-tropical-feature jojo-tropical-feature-video"');
 const city=home.indexOf('<section className="jojo-full-bleed-film"');
 const favorites=home.indexOf('<section className="jojo-paper jojo-picks"');
 const gather=home.indexOf('<section className="jojo-gather"');
 assert.ok(welcome>=0 && welcome<everyday && everyday<city && city<favorites && favorites<gather);
 assert.equal((home.match(/<section className="jojo-full-bleed-film"/g)??[]).length,1);
 assert.ok(home.slice(city,favorites).includes('source="/media/jojo-moments-1.mp4"'));
 assert.ok(home.slice(gather).includes('source="/media/jojo-moments-2.mp4"'));
 const fix=css.slice(css.indexOf('/* Full-bleed editorial rhythm'));
 assert.ok(fix.includes('display:block'));
 assert.ok(fix.includes('width:100%'));
 assert.ok(fix.includes('aspect-ratio:16/9'));
 assert.ok(fix.includes('position:relative'));
 assert.ok(fix.includes('object-fit:contain'));
});

test('Gather section uses the third looping video without cropping or slogan badge',()=>{
 const home=read('src/editorial-home.tsx');
 const css=read('src/editorial-home.css');
 const start=home.indexOf('<section className="jojo-gather"');
 const end=home.indexOf('</section>',start);
 assert.ok(start>=0&&end>start);
 const section=home.slice(start,end);
 assert.ok(section.includes('source="/media/jojo-moments-2.mp4"'));
 assert.ok(!section.includes('jojo-gather-stamp'));
 assert.ok(!section.includes('GOOD TIMES'));
 assert.match(css,/\.jojo-gather-video>video\{object-fit:contain/);
 assert.ok(section.includes('Cari <em>gerai JOJO'));
});

test('GSAP animates JOJO editorial sections while leaving media playback independent',()=>{
 const motion=read('src/site-motion.tsx');
 assert.ok(motion.includes("from 'gsap'"));
 assert.ok(motion.includes("from 'gsap/ScrollTrigger'"));
 assert.ok(motion.includes('gsap.registerPlugin(ScrollTrigger)'));
 assert.ok(motion.includes('counter hero handles its own camera pullback'));
 assert.ok(motion.includes('.jojo-photo-story-heading'));
 assert.ok(motion.includes('.jojo-editorial-gallery-photo'));
 assert.ok(motion.includes('.jojo-pick'));
 assert.ok(motion.includes('.how-order-step'));
 assert.ok(motion.includes('.catalog-body-head'));
 assert.ok(motion.includes('.jojo-full-bleed-film'));
 assert.ok(!motion.includes('video.play('));
 assert.ok(!motion.includes('pin:true'));
 assert.ok(!motion.includes('scrub:true'));
});
test('GSAP dependency is pinned to a stable GSAP 3 version',()=>{
 const pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.dependencies.gsap,'3.15.1');
 const styles=read('src/motion.css');
 assert.ok(!styles.includes('.motion-visible{animation:'));
});

test('Story hero uses official Drive 1.jpg without changing the homepage hero',()=>{
 const app=read('src/App.tsx');
 const home=read('src/editorial-home.tsx');
 assert.match(app,/<Banner title="Cerita JOJO" image="jojo-story-hero-1\.jpg"/);
 assert.ok(existsSync(new URL('../public/brands/jojo-story-hero-1.jpg',import.meta.url)));
 assert.ok(home.includes('<CounterHero/>'));
});

test('homepage uses the exact uploaded JOJO counter photograph',()=>{
 const home=read('src/editorial-home.tsx');
 assert.ok(counter.includes('src="/brands/jojo-counter-intro.webp"'));
 assert.ok(counter.includes('width="2048" height="1152"'));
 assert.ok(existsSync(new URL('../public/brands/jojo-counter-intro.webp',import.meta.url)));
 assert.equal(home.split('<JOJOFilm/>').length-1,1);
 assert.equal((home.match(/<JOJOMomentVideo source=/g)??[]).length,2);
});

test('deployment runtime and above-the-fold media are explicitly optimized',()=>{
 const pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.engines.node,'26.x');
 const index=read('index.html');
 assert.ok(!index.includes('jojo-home-cooler-original-20261125.jpg'));
 const home=read('src/editorial-home.tsx');
 assert.ok(home.includes('poster={poster} muted loop playsInline preload="none"'));
 assert.ok(counter.includes('fetchPriority="high"'));
 const app=read('src/App.tsx');
 assert.ok(!app.includes('function Home(){'));
 assert.ok(!app.includes('function Products(){'));
 assert.ok(app.includes('path===\'/\'?<EditorialHome/>'));
});

test('How to Order hero supports uploaded looping video with a readable fallback',()=>{
 const order=read('src/how-to-order.tsx');
 const styles=read('src/how-to-order.css');
 assert.match(order,/className="how-order-hero-video"/);
 assert.match(order,/src="\/media\/how-to-order-hero\.mp4"/);
 assert.match(order,/autoPlay muted loop playsInline/);
 assert.match(order,/how-order-hero-fallback/);
 assert.match(styles,/\.how-order-hero-media::after/);
 assert.match(order,/prefers-reduced-motion: reduce/);
 assert.match(order,/showVideo&&<video/);
 assert.match(order,/Jeda video/);
});


