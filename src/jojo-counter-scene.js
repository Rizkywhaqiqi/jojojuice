// Actual OBJ-derived geometry, with the supplied render projected onto visible surfaces.
// The material/texture pack was not supplied; hidden surfaces retain neutral approximations.
export async function createCounterScene({canvas,anchors,onReady,onMotion,onFailure,signal}){
 const THREE=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 if(signal.aborted)return;
 let renderer,scene,depthTarget,photo,resize,frame=0,disposed=false,model;
 const cleanup=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);resize?.disconnect();depthTarget?.dispose();photo?.dispose();model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});renderer?.dispose()};
 signal.addEventListener('abort',cleanup,{once:true});
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x393735);
  const base='/brands/3d/counter/';
  const packed=await Promise.all([0,1,2,3].map(async i=>{const r=await fetch(base+'counter.part'+i,{signal});if(!r.ok)throw Error('Counter geometry unavailable');return r.arrayBuffer()}));
  const blob=new Blob(packed);
  const buffer=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(buffer,'');
  if(disposed||signal.aborted){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return}
  model=gltf.scene;scene.add(model);
  scene.add(new THREE.HemisphereLight(0xffffff,0x6d655b,2.1));
  const key=new THREE.DirectionalLight(0xfff1dd,1.8);key.position.set(1,4,3);scene.add(key);
  const reference=new THREE.PerspectiveCamera(33.8,16/9,.035,25);
  reference.position.set(.08,.98,3.45);reference.lookAt(.08,.98,0);reference.updateMatrixWorld(true);
  const projector=new THREE.Matrix4().multiplyMatrices(reference.projectionMatrix,reference.matrixWorldInverse);
  depthTarget=new THREE.WebGLRenderTarget(1024,576,{depthBuffer:true});depthTarget.depthTexture=new THREE.DepthTexture(1024,576,THREE.UnsignedIntType);
  renderer.setRenderTarget(depthTarget);renderer.render(scene,reference);renderer.setRenderTarget(null);
  photo=await new THREE.TextureLoader().loadAsync('/brands/jojo-counter-intro.webp');photo.colorSpace=THREE.SRGBColorSpace;
  if(disposed){photo.dispose();return}
  model.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material;mat.side=THREE.DoubleSide;mat.toneMapped=false;
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{counterProjection:{value:projector},counterImage:{value:photo},counterDepth:{value:depthTarget.depthTexture}});
    shader.vertexShader='uniform mat4 counterProjection; varying vec4 counterProjected;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n counterProjected = counterProjection * modelMatrix * vec4(transformed, 1.0);');
    shader.fragmentShader='uniform sampler2D counterImage; uniform sampler2D counterDepth; varying vec4 counterProjected;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 cp = counterProjected.xyz / max(counterProjected.w, .0001) * .5 + .5;
     float frontDepth = texture2D(counterDepth, cp.xy).r;
     float inside = step(0., cp.x) * step(cp.x, 1.) * step(0., cp.y) * step(cp.y, 1.) * step(0., counterProjected.w);
     float seen = inside * (1. - .65 * smoothstep(.00012,.00055,cp.z-frontDepth));
     outgoingLight = mix(outgoingLight, texture2D(counterImage, clamp(cp.xy,0.,1.)).rgb, seen);
     #include <opaque_fragment>`);
   };
   mat.customProgramCacheKey=()=> 'counter-photo-projection-v1';mat.needsUpdate=true;
  });
  const camera=new THREE.PerspectiveCamera(33.8,16/9,.035,25);
  const center=new THREE.Vector3(.08,.98,0);
  const close=new THREE.Vector3(.02,.93,.75);
  const wide=reference.position.clone();
  const points={order:new THREE.Vector3(-.74,1.02,.12),menu:new THREE.Vector3(.32,1.71,-1.74),drink:new THREE.Vector3(0,.877,0),story:new THREE.Vector3(.62,1.01,-.06)};
  let current=0,desired=0,introStart=0,animating=false,dragging=false,returnTimer,activePointer=null,lastX=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function pose(angle=0){
   camera.position.set(center.x+3.45*Math.sin(angle),.98,3.45*Math.cos(angle));camera.lookAt(center);
  }
  function project(){
   for(const [name,point] of Object.entries(points)){
    const el=anchors[name];if(!el)continue;
    const p=point.clone().project(camera);
    el.style.left=String(Math.max(.05,Math.min(.87,(p.x+1)/2))*100)+'%';
    el.style.top=String(Math.max(.12,Math.min(.85,(1-p.y)/2))*100)+'%';
   }
  }
  function draw(){if(disposed)return;camera.updateMatrixWorld(true);renderer.render(scene,camera);project()}
  function tick(now){
   frame=0;if(disposed)return;
   if(animating){
    const t=Math.max(0,Math.min(1,(now-introStart)/2400));const p=t<.1?0:1-Math.pow(1-(t-.1)/.9,3);
    camera.position.lerpVectors(close,wide,p);const look=new THREE.Vector3(0,.875,0).lerp(center,p);camera.lookAt(look);
    draw();
    if(t<1){frame=requestAnimationFrame(tick);return}
    animating=false;onMotion(false);current=desired=0;pose();draw();return;
   }
   current+=(desired-current)*(reduced.matches?1:.15);pose(current);draw();
   if(Math.abs(desired-current)>.0005)frame=requestAnimationFrame(tick);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function stop(){if(animating){animating=false;onMotion(false)}current=desired=0;pose();draw()}
  function replay(){if(reduced.matches){stop();return}cancelAnimationFrame(frame);frame=0;animating=true;onMotion(true);introStart=performance.now();camera.position.copy(close);camera.lookAt(0,.875,0);draw();schedule()}
  // Small customer-side movement only, never unrestricted orbit into walls.
  const limit=THREE.MathUtils.degToRad(8);
  function turn(delta){if(animating)stop();desired=THREE.MathUtils.clamp(desired+delta,-limit,limit);schedule()}
  function backLater(){clearTimeout(returnTimer);returnTimer=setTimeout(()=>{if(!dragging){desired=0;schedule()}},3500)}
  function down(e){if(e.button!==0&&e.pointerType==='mouse')return;if(animating)stop();dragging=true;activePointer=e.pointerId;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);clearTimeout(returnTimer)}
  function move(e){if(!dragging||activePointer!==e.pointerId)return;turn((lastX-e.clientX)*.0015);lastX=e.clientX}
  function up(){dragging=false;activePointer=null;backLater()}
  function keydown(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.045:.045);backLater()}else if(e.key==='Home'){e.preventDefault();stop()}}
  function fit(){if(disposed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()}
  function contextLost(e){e.preventDefault();cleanup();onFailure()}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('keydown',keydown);canvas.addEventListener('webglcontextlost',contextLost);
  const preference=()=>{if(reduced.matches)stop()};reduced.addEventListener('change',preference);
  signal.addEventListener('abort',()=>{clearTimeout(returnTimer);for(const [event,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',keydown],['webglcontextlost',contextLost]])canvas.removeEventListener(event,fn);reduced.removeEventListener('change',preference)},{once:true});
  resize=new ResizeObserver(fit);resize.observe(canvas);pose();fit();
  onReady({replay,stop,left:()=>{turn(-.055);backLater()},right:()=>{turn(.055);backLater()},reset:stop});replay();
 }catch(error){cleanup();if(!signal.aborted)onFailure(error)}
}
