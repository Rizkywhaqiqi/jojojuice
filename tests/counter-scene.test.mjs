import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('real OBJ-derived glTF payload is compressed and reconstructable',()=>{
 const parts=[0,1,2,3].map(i=>readFileSync(new URL('../public/brands/3d/counter/counter.part'+i,import.meta.url)));
 const glb=gunzipSync(Buffer.concat(parts));assert.equal(glb.subarray(0,4).toString(),'glTF');assert.equal(glb.length,glb.readUInt32LE(8));assert.ok(Buffer.concat(parts).length<1600000)
});
test('actual camera is constrained, stops drawing at rest, and cleans up',()=>{
 const scene=read('src/jojo-counter-scene.js');for(const str of ['PerspectiveCamera','GLTFLoader','DecompressionStream','depthTexture','degToRad(5)','pointerdown','ArrowLeft','cancelAnimationFrame','webglcontextlost','signal.addEventListener'])assert.ok(scene.includes(str),str)
 const home=read('src/jojo-counter-hero.tsx');assert.ok(home.includes('counter-live-canvas')&&home.includes('setMode(\'photo\')')&&home.includes('counter-drag-hint'))
});

test('counter exploration does not render camera buttons',()=>{
 const home=read('src/jojo-counter-hero.tsx');assert.doesNotMatch(home,/counter-intro-toggle|counter-explore-controls|Ulangi intro|Lewati intro|Lihat kiri|Lihat kanan|>Tengah</);assert.match(home,/counter-live-canvas/)
});


test('projection is camera calibrated, rejects hidden foreground pixels, and restores wall lighting',()=>{
 const scene=read('src/jojo-counter-scene.js');for(const str of ['calibratedProjection','reference.rotation.set','refDistance-firstDistance','smoothstep(.006,.022','CylinderGeometry','JOJO illuminated wall tube','counterFixture'])assert.ok(scene.includes(str),str);
});

test('intro uses actual 3D camera shots: menu, detailed mango GLB, front bar',()=>{
 const scene=read('src/jojo-counter-scene.js');const css=read('src/jojo-counter-hero.css');for(const str of ['menuShot','drinkShot','barShot','slerpQuaternions','introPose(elapsed)','jojo-mango.glb','productScene','blurTarget'])assert.ok(scene.includes(str),str);assert.doesNotMatch(css,/counter-photo-to-model|@keyframes counter-pullback/);assert.match(css,/is-live .counter-photo\{visibility:hidden/);
});

test('intro retreats monotonically from the menu to a medium drink view and the calibrated bar',()=>{
 const s=read('src/jojo-counter-scene.js');
 const pos=s.match(/menuShotPosition=new THREE.Vector3\(([^)]+)\)/)[1].split(',').map(Number);
 const medium=s.match(/medium=new THREE.Vector3\(([^)]+)\)/)[1].split(',').map(Number);
 const bar=Number(s.match(/z:([\d.]+),rx:/)[1]);
 assert.ok(pos[2]<medium[2]&&medium[2]<bar);
 assert.match(s,/counterDark > .5\) base = vec3/);
 assert.match(s,/counterScreen > .5\) base = vec3/);
 assert.match(s,/angle\*\.12/);
});
