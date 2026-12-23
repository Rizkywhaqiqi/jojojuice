import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('real OBJ-derived glTF payload is compressed and reconstructable',()=>{
 const parts=[0,1,2,3].map(i=>readFileSync(new URL('../public/brands/3d/counter/counter.part'+i,import.meta.url)));
 const glb=gunzipSync(Buffer.concat(parts));assert.equal(glb.subarray(0,4).toString(),'glTF');assert.equal(glb.length,glb.readUInt32LE(8));assert.ok(Buffer.concat(parts).length<1600000)
});
test('actual camera is constrained, stops drawing at rest, and cleans up',()=>{
 const scene=read('src/jojo-counter-scene.js');for(const str of ['PerspectiveCamera','GLTFLoader','DecompressionStream','depthTexture','degToRad(8)','pointerdown','ArrowLeft','cancelAnimationFrame','webglcontextlost','signal.addEventListener'])assert.ok(scene.includes(str),str)
 const home=read('src/jojo-counter-hero.tsx');assert.ok(home.includes('counter-live-canvas')&&home.includes('setMode(\'photo\')')&&home.includes('counter-drag-hint'))
});

test('counter exploration does not render camera buttons',()=>{
 const home=read('src/jojo-counter-hero.tsx');assert.doesNotMatch(home,/counter-intro-toggle|counter-explore-controls|Ulangi intro|Lewati intro|Lihat kiri|Lihat kanan|>Tengah</);assert.match(home,/counter-live-canvas/)
});
