import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const menu=read('src/menu-catalog.tsx');
const css=read('src/menu-catalog.css');
test('catalog starts with category overview and retains original hero, actual imagery and all details',()=>{
 assert.match(menu,/className="catalog-intro-photo" src="\/brands\/jojo-photo-2\.webp"/);
 assert.match(menu,/const overview=category==='all'&&!search&&sort==='default'/);
 assert.match(menu,/catalog-category-grid/);
 assert.match(menu,/filtered\.map\(group=>/);
 assert.match(menu,/group\.items\.map\(item=>/);
 assert.match(menu,/categoryHref\(group\.id\)/);
 for(const path of ['jojo-photo-2.webp','refresher/green-n-glow.webp'])assert.ok(existsSync(new URL('../public/brands/'+path,import.meta.url)));
});
test('catalog retains search, family, price sort, URL persistence and actual ordering destinations',()=>{
 assert.match(menu,/new URLSearchParams\(window\.location\.search\)/);
 assert.match(menu,/window\.history\.replaceState/);
 assert.match(menu,/Harga terendah/);
 assert.match(menu,/Harga tertinggi/);
 assert.match(menu,/id:'favorite'/);
 assert.match(menu,/catalog-empty/);
 assert.match(menu,/JOJO_LINKS\.esb/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('menu hero leads directly to the catalog without the featured promotional section',()=>{
 assert.match(menu,/<\/section>\s*<section className="catalog-body section" id="pilihan-menu">/);
 assert.doesNotMatch(menu,/catalog-featured|Temukan minuman pilihanmu/);
 assert.doesNotMatch(css,/catalog-featured/);
});
