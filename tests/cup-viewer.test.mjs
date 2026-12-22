import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('previous JOJO 3D cup remains available as an asset but the counter intro replaces its homepage section',()=>{
 const home=read('src/editorial-home.tsx');
 assert.ok(!home.includes('<CupViewer/>'));
 assert.ok(home.includes('<CounterHero/>'));
 const glb=readFileSync(new URL('../public/brands/3d/mango/jojo-mango.glb',import.meta.url));
 assert.equal(glb.subarray(0,4).toString(),'glTF');
 assert.ok(existsSync(new URL('../public/brands/3d/mango/jojo-mango-preview.webp',import.meta.url)));
});
test('viewer uses gesture, keyboard, and visibility-driven WebGL loading',()=>{
 const viewer=read('src/jojo-cup-viewer.jsx');
 for(const text of ['IntersectionObserver','GLTFLoader','OrbitControls','ArrowLeft','Reset','webglcontextlost','jojo-mango-preview.webp'])assert.ok(viewer.includes(text),text);
});
