import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const component=read('src/refresher-series.tsx');
const styles=read('src/refresher-series.css');

test('Refresher showcase is isolated from other categories',()=>{
 const category=read('src/menu-category.tsx');
 assert.match(category,/group\.id==='refresher'/);
 assert.match(category, /refresher\?<RefresherSeries group=\{group\}\/>:/);
 assert.match(category, /group\.items\.map\(item=>/);
 assert.ok(category.includes('refresher-magazine'));
});

test('all six ordered themes use existing paired product photography',()=>{
 const expected=[
  ['boost-immunity','IMMUNITY','#b96a1c','#ffd166'],
  ['detoxify','DETOX','#2f6f4e','#b7e4c7'],
  ['green-n-glow','GREENGLOW','#3e6b2b','#d8f3dc'],
  ['inner-glow','INNERGLOW','#9e3b4b','#ffc2d1'],
  ['tropical-twist','TROPICAL','#c85a17','#ffbe0b'],
  ['vitablends','VITABLEND','#3b4d9c','#bde0fe'],
 ];
 let last=-1;
 for(const [id,word,theme,accent] of expected){
  const at=component.indexOf(`{id:'${id}',displayWord:'${word}',theme:'${theme}',accent:'${accent}'}`);
  assert.ok(at>last,id+' appears in the requested order');
  last=at;
  for(const file of [id,'ingredients-'+id]){
   assert.ok(existsSync(new URL('../public/brands/refresher/'+file+'.webp',import.meta.url)),file);
  }
 }
 assert.match(component,/group\.items\.find/);
 assert.match(component,/item\?\.description\?\?active\.taste/);
 assert.match(component,/format\(item\.price\)/);
});

test('showcase contains accessible controls and bounded wheel handling',()=>{
 assert.match(component,/ArrowUp/);
 assert.match(component,/ArrowDown/);
 assert.match(component,/aria-pressed/);
 assert.match(component,/aria-live="polite"/);
 assert.match(component,/next<0\|\|next>=slides\.length/);
 assert.match(component,/wheelLock\.current=now\+400/);
 assert.match(component,/removeEventListener\('wheel',onWheel\)/);
 assert.match(styles,/prefers-reduced-motion:reduce/);
 assert.match(styles,/mask-image:radial-gradient/);
 assert.match(styles,/aspect-ratio:16\/9/);
 assert.match(styles,/var\(--jojo-mobile-dock,0px\)/);
});
