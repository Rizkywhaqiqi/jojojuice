import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('mobile navigation exposes real menu, location and ordering destinations; dialog isolates dock',()=>{
 const app=read('src/App.tsx');
 const dock=app.slice(app.indexOf('function MobileNav('),app.indexOf('function Footer('));
 assert.match(dock,/aria-label="Navigasi cepat mobile"/);
 for(const dest of ["/menu#pilihan-menu","/outlet","/how-to-order#order-platforms"])assert.ok(dock.includes(dest),dest);
 assert.match(dock,/aria-current=/);assert.match(app,/\.skip-to-content,\.jojo-mobile-nav/);
 assert.match(app,/<MobileNav path=\{navPath\}\/>/);
});
test('mobile places the first video after the Pontianak introduction and preserves desktop order',()=>{
 const home=read('src/editorial-home.tsx');
 assert.match(home,/useSyncExternalStore/);
 assert.match(home,/desktopOrder=\['counter','film','welcome','city','everyday','outdoors','picks','gather','community','closing'\]/);
 assert.match(home,/mobileOrder=\['counter','welcome','film','everyday','city','picks','gather','community','closing'\]/);
 assert.match(home,/<Fragment key=\{key\}>\{sections\[key\]\}<\/Fragment>/);
 assert.match(home,/className="jojo-mobile-menu-link" href="\/menu"/);
});
test('mobile stylesheet is scoped, reserves fixed dock space and supports touch scrolling',()=>{
 const css=read('src/mobile-experience.css'),main=read('src/main.tsx');
 assert.match(main,/brand-palette\.css';import '.\/mobile-experience\.css'/);
 assert.match(css,/\.jojo-mobile-nav,\.jojo-mobile-menu-link\{display:none\}/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/#root\{padding-bottom:calc\(var\(--jojo-mobile-dock\) \+ env\(safe-area-inset-bottom,0px\)\)\}/);
 assert.match(css,/scroll-snap-type:x mandatory/);assert.match(css,/\.counter-scene\{aspect-ratio:7\/5\}/);
 assert.match(css,/\.jojo-mobile-nav a\{[^}]*min-height:48px/);
 assert.match(css,/\.catalog-control-row select,\.catalog-control-row input\{font-size:16px/);
});
test('mobile motion keeps product cards immediately visible and honors reduced motion',()=>{
 const motion=read('src/site-motion.tsx');
 assert.match(motion,/if\(!conditions\?\.motion\)return/);
 assert.match(motion,/if\(isMobile&&node.matches\('\.jojo-pick,\.jojo-community-photos a'\)\)return/);
 assert.match(motion,/isMobile\?\{y:distance\}:\{autoAlpha:0,y:distance\}/);
 assert.match(motion,/if\(!isMobile\)root.querySelectorAll<HTMLElement>\('\.jojo-full-bleed-film'\)/);
});

test('mobile moves video three into outlet media without duplicating the clip or desktop photo',()=>{
 const home=read('src/editorial-home.tsx'),css=read('src/mobile-experience.css');
 assert.equal((home.match(/source="\/media\/jojo-moments-2\.mp4"/g)??[]).length,1);
 assert.match(home,/const outdoorsVideo=<JOJOMomentVideo source="\/media\/jojo-moments-2\.mp4"/);
 assert.match(home,/\{mobile\?outdoorsVideo:<img src="\/brands\/editorial\/jojo-street-drink\.webp"/);
 assert.match(css,/\.jojo-gather-video\{aspect-ratio:16\/9/);
});
