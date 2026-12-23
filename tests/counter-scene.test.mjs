import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const base='public/brands/3d/counter/';
test('rebuilt room reconstructs as a valid UV-mapped GLB with original normals',()=>{
 const manifest=JSON.parse(read(base+'room.json'));const parts=manifest.parts.map(p=>readFileSync(new URL('../'+base+p,import.meta.url)));const packed=Buffer.concat(parts);
 assert.equal(packed.length,manifest.packedBytes);assert.ok(packed.length<3800000);
 const glb=gunzipSync(packed);assert.equal(glb.subarray(0,4).toString(),'glTF');assert.equal(glb.length,glb.readUInt32LE(8));
 const j=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());let triangles=0;
 for(const mesh of j.meshes)for(const p of mesh.primitives){assert.ok('TEXCOORD_0'in p.attributes&&'NORMAL'in p.attributes);assert.equal(j.accessors[p.attributes.POSITION].count,j.accessors[p.attributes.TEXCOORD_0].count);assert.equal(j.accessors[p.attributes.POSITION].count,j.accessors[p.attributes.NORMAL].count);triangles+=j.accessors[p.indices].count/3;}
 assert.equal(triangles,manifest.triangles);assert.ok(triangles>=180000);assert.ok(manifest.duplicateTrianglesRemoved>0&&manifest.degenerateTrianglesRemoved>0);
});
test('single scene preserves real depth, lighting and shadows; no full-room photo projection',()=>{
 const scene=read('src/jojo-counter-scene.js'), materials=read('src/jojo-counter-materials.js');
 for(const str of ['PerspectiveCamera','GLTFLoader','DecompressionStream','shadowMap.enabled=true','castShadow=true','receiveShadow=true','PMREMGenerator','scene.add(cup)','renderer.render(scene,camera)','PointLight','contact'])assert.ok(scene.includes(str),str);
 assert.doesNotMatch(scene,/clearDepth|counterProjection|productScene|blurTarget|onBeforeCompile/);
 assert.match(materials,/MeshPhysicalMaterial/);assert.match(materials,/TV__3/);assert.match(materials,/transmission:0/);assert.match(materials,/glassRim/);
});
test('readiness gate waits for download, model parse and render warm-up, with a failure escape',()=>{
 const scene=read('src/jojo-counter-scene.js'),home=read('src/jojo-counter-hero.tsx');
 for(const str of ['Promise.all','room.json','compileAsync','getContext().finish()','onProgress(100','onReady'])assert.ok(scene.includes(str),str);
 assert.ok(scene.indexOf('getContext().finish()')<scene.lastIndexOf('onReady('));
 for(const str of ['createPortal','jojo-preloader','jojo-loader.webp','aria-valuenow','setMode(\'photo\')','setTimeout(fallback,18000)','controls.replay()','AbortController'])assert.ok(home.includes(str),str);
 assert.ok(existsSync(new URL('../public/brands/jojo-loader.webp',import.meta.url)));
});
test('intro starts with the drink and smoothly pulls back to the calibrated bar',()=>{
 const s=read('src/jojo-counter-scene.js');
 assert.doesNotMatch(s,/menuShot/);
 const a=s.match(/drinkShotPosition=new THREE.Vector3\(([^)]+)\)/)[1].split(',').map(Number);
 const b=Number(s.match(/z:([\d.]+),rx:/)[1]);assert.ok(a[2]>=1.2&&a[2]<b&&b-a[2]>1);
 assert.match(s,/drinkShot=shot\(drinkShotPosition,new THREE.Vector3\(0,\.92,0\),22\)/);
 assert.match(s,/function introPose\(t\)\{between\(drinkShot,barShot,THREE.MathUtils.clamp\(\(t-DRINK_HOLD\)\/PULLBACK_DURATION,0,1\)\)\}/);
 assert.match(s,/DRINK_HOLD=550,PULLBACK_DURATION=3000,INTRO_DURATION=DRINK_HOLD\+PULLBACK_DURATION/);
 assert.match(s,/introPose\(0\);draw\(false\)/);
 assert.match(s,/slerpQuaternions/);assert.match(s,/introElapsed\+=Math.min\(dt,130\)/);assert.match(s,/10\+t\*\(-15\+6\*t\)/);
});
test('gesture controls, keyboard, reduced motion and cleanup are preserved',()=>{
 const s=read('src/jojo-counter-scene.js'),home=read('src/jojo-counter-hero.tsx');
 for(const x of ['degToRad(5)','pointerdown','ArrowLeft','cancelAnimationFrame','webglcontextlost','signal.addEventListener','prefers-reduced-motion'])assert.ok(s.includes(x),x);
 assert.doesNotMatch(home,/counter-intro-toggle|counter-explore-controls|Ulangi intro|Lewati intro|Lihat kiri|Lihat kanan|>Tengah</);
 assert.match(home,/counter-live-canvas/);
});
test('static photo remains only as browser fallback once live canvas is revealed',()=>{
 const css=read('src/jojo-counter-hero.css');assert.doesNotMatch(css,/counter-photo-to-model|@keyframes counter-pullback/);assert.match(css,/is-live .counter-photo\{visibility:hidden/);
});

test('clean splash renders only logo and progress, and motion adapts GPU resolution without changing model geometry',()=>{
 const home=read('src/jojo-counter-hero.tsx'),s=read('src/jojo-counter-scene.js'),css=read('src/jojo-counter-hero.css');
 const splash=home.slice(home.indexOf('createPortal(<div'),home.indexOf(',document.body)'));
 assert.match(splash,/jojo-loader.webp/);assert.match(splash,/role="progressbar"/);
 assert.doesNotMatch(splash,/<p>|<button|Lanjut tanpa 3D/);
 assert.match(css,/transition:transform .24s/);
 for(const str of ['adaptResolution','motionMin','averageCost','setRatio(stillRatio)','draw(false)','largeMeshes','previousStage'])assert.ok(s.includes(str),str);
});

test('front counter stays unobstructed while accessible heading and interactive hotspots remain',()=>{
 const home=read('src/jojo-counter-hero.tsx'),css=read('src/jojo-counter-hero.css');
 assert.doesNotMatch(home,/counter-copy|counter-buttons|Jus segar buat nemenin harimu/);
 assert.doesNotMatch(css,/counter-copy|counter-buttons/);
 assert.match(home,/<h1 id="jojo-counter-title" className="counter-sr-title">JOJO Juice<\/h1>/);
 assert.match(css,/\.counter-sr-title\{[^}]*clip-path:inset\(50%\)/);
 for(const str of ["href:'/menu'","href:'/how-to-order'",'counter-hotspots','counter-live-canvas'])assert.ok(home.includes(str),str);
});
