import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('uploaded JOJO 3D cup is integrated without changing the existing hero',()=>{
 const home=read('src/editorial-home.tsx');
 assert.ok(home.includes('<CupViewer/>'));
 assert.ok(home.indexOf('<CupViewer/>')>home.indexOf('className="jojo-paper jojo-picks"'));
 assert.ok(home.includes('/brands/jojo-home-cooler-original-20261125.jpg'));
 const obj=read('public/brands/3d/cup.obj');
 assert.match(obj,/^v /m);assert.match(obj,/^f /m);
 assert.ok(existsSync(new URL('../public/brands/3d/cup-preview.webp',import.meta.url)));
});
test('viewer uses gesture, keyboard, and visibility-driven WebGL loading',()=>{
 const viewer=read('src/jojo-cup-viewer.jsx');
 for(const text of ['IntersectionObserver','createRenderer','onPointerMove','ArrowLeft','Reset','webglcontextlost','cup-preview.webp'])assert.ok(viewer.includes(text),text);
});
