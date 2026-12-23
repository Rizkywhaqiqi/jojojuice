// Actual OBJ-derived geometry, with the supplied render projected onto visible surfaces.
// The material/texture pack was not supplied; hidden surfaces retain neutral approximations.
export async function createCounterScene({canvas,anchors,onReady,onMotion,onFailure,signal}){
 const THREE=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 if(signal.aborted)return;
 let renderer,scene,depthTarget,photo,resize,frame=0,disposed=false,model,wallTube,productScene,cupModel,blurTarget,blurScene,blurCamera,blurMaterial,blurQuad;
 const cleanup=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);resize?.disconnect();depthTarget?.dispose();photo?.dispose();wallTube?.geometry.dispose();wallTube?.material.dispose();blurTarget?.dispose();blurMaterial?.dispose();blurQuad?.geometry.dispose();cupModel?.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}}});model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});renderer?.dispose()};
 signal.addEventListener('abort',cleanup,{once:true});
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x393735);
  const productPromise=fetch('/brands/3d/mango/jojo-mango.glb',{signal}).then(r=>{
   if(!r.ok)throw Error('Mango model unavailable');return r.arrayBuffer();
  }).then(data=>new GLTFLoader().parseAsync(data,'')).catch(()=>null);
  const base='/brands/3d/counter/';
  const packed=await Promise.all([0,1,2,3].map(async i=>{const r=await fetch(base+'counter.part'+i,{signal});if(!r.ok)throw Error('Counter geometry unavailable');return r.arrayBuffer()}));
  const blob=new Blob(packed);
  const buffer=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(buffer,'');
  if(disposed||signal.aborted){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return}
  model=gltf.scene;scene.add(model);
  scene.add(new THREE.HemisphereLight(0xffffff,0x6d655b,1.25));
  const key=new THREE.DirectionalLight(0xfff1dd,1.05);key.position.set(1,4,3);scene.add(key);
  // Camera solved from 13 corresponding OBJ vertices and render pixels (menu, counter and cup).
  // Matching focal length, rotation and lens shift prevents the real geometry drifting off its photo.
  const calibration={fov:35.88437,x:.1086439,y:.9871302,z:3.2236691,rx:.01979571,ry:-.01873679,rz:.00007158,cx:1008.61386,cy:602.96137};
  function calibratedProjection(cam,aspect,shift=1){
   cam.aspect=aspect;cam.updateProjectionMatrix();
   cam.projectionMatrix.elements[8]=(1-2*calibration.cx/2048)*shift;
   cam.projectionMatrix.elements[9]=(2*calibration.cy/1152-1)*shift;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  const reference=new THREE.PerspectiveCamera(calibration.fov,16/9,.035,25);
  reference.position.set(calibration.x,calibration.y,calibration.z);
  reference.rotation.set(-calibration.rx,-calibration.ry,-calibration.rz,'XYZ');
  calibratedProjection(reference,16/9);reference.updateMatrixWorld(true);
  const projector=new THREE.Matrix4().multiplyMatrices(reference.projectionMatrix,reference.matrixWorldInverse);
  // Restore the small wall tube culled by the original mesh optimization.
  // Reference-pixel aligned cylinder emits warm white light and participates in the depth pass.
  wallTube=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.60,20),new THREE.MeshBasicMaterial({color:0xfff1d6,toneMapped:false}));
  wallTube.position.set(-2.873,1.913,-2.528);wallTube.name='JOJO illuminated wall tube';scene.add(wallTube);
  // The approved image already contains both signs. Remove thin duplicate letter
  // meshes only (not the signs' backing panels) so the text cannot appear twice on orbit.
  model.updateMatrixWorld(true);
  model.traverse(o=>{
   if(!o.isMesh||o.material.name!=='Color_M09'||!o.geometry.index)return;
   const geo=o.geometry, pos=geo.attributes.position,src=geo.index.array,kept=[];
   const point=new THREE.Vector3();
   function isLetter(i){
    point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    const {x,y,z}=point;
    return (x>-.610&&x<.485&&y>2.192&&y<2.280&&z> -1.403&&z< -1.389)||
           (x> -1.055&&x<-.642&&y>.736&&y<.771&&z>.187&&z<.195);
   }
   for(let i=0;i<src.length;i+=3){if(!(isLetter(src[i])&&isLetter(src[i+1])&&isLetter(src[i+2])))kept.push(src[i],src[i+1],src[i+2]);}
   if(kept.length!==src.length){geo.setIndex(new THREE.BufferAttribute(new src.constructor(kept),1));geo.setDrawRange(0,kept.length)}
  });
  // Use the exact same double-sided geometry for visibility and final rendering.
  model.traverse(o=>{if(o.isMesh)o.material.side=THREE.DoubleSide});
  depthTarget=new THREE.WebGLRenderTarget(2048,1152,{depthBuffer:true});depthTarget.depthTexture=new THREE.DepthTexture(2048,1152,THREE.UnsignedIntType);
  depthTarget.depthTexture.minFilter=THREE.NearestFilter;depthTarget.depthTexture.magFilter=THREE.NearestFilter;
  renderer.setRenderTarget(depthTarget);renderer.render(scene,reference);renderer.setRenderTarget(null);
  photo=await new THREE.TextureLoader().loadAsync('/brands/jojo-counter-intro.webp');photo.colorSpace=THREE.SRGBColorSpace;
  if(disposed){photo.dispose();return}
  model.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material;mat.side=THREE.DoubleSide;mat.toneMapped=false;
   const name=mat.name;
   const fixture=/^(light_bulb|bulb1)$/.test(name);
   const darkSurface=/^(Blender_Plastic_Black|black_plastic1|frame1|_18|_19|_20|_17|TV__1|muhlen_EU.*|a9182c02.*)$/.test(name);
   // Material approximations are used only on newly exposed, unphotographed surfaces.
   if(darkSurface){mat.color.set('#242525');mat.roughness=.54;}
   if(name==='Cup_Sealer_White_Metal'||name==='Undercounter_Fridge_Steel_Brushed_5cm')mat.color.set('#858581');
   if(name==='_Color_008_1'||name==='_15')mat.color.set('#202322');
   if(name==='TV__3'){mat.color.set('#dedbd4');mat.roughness=.88;}
   if(name==='Aluminum'||name==='Alu_Hoshizaki_01')mat.color.set('#686965');
   if (/Glass_Gray/.test(name)){mat.color.set('#44494a');mat.roughness=.22;mat.metalness=.2}
   if (name==='plastic'){mat.color.set('#db9009');mat.roughness=.3}
   if (name==='Granite_Dark_Gray')mat.color.set('#393a3a');
   if(fixture){mat.emissive.set('#fff3d5');mat.emissiveIntensity=1.2}
   const patch=name.includes('Concrete_Block')?[.42,.51,.045,.065]:name.includes('7981')?[.59,.69,.08,.10]:name==='_Color_M00_1'?[.083,.60,.060,.095]:null;

   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{counterProjection:{value:projector},counterImage:{value:photo},counterDepth:{value:depthTarget.depthTexture},counterFixture:{value:fixture?1:0},counterDark:{value:darkSurface?1:0},counterScreen:{value:name==='TV__3'?1:0},counterPlastic:{value:name==='plastic'?1:0},counterPatch:{value:new THREE.Vector4(...(patch||[0,0,0,0]))}});
    shader.vertexShader='uniform mat4 counterProjection; varying vec4 counterProjected; varying vec3 counterWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n counterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; counterProjected = counterProjection * vec4(counterWorld, 1.0);');
    shader.fragmentShader='uniform sampler2D counterImage; uniform sampler2D counterDepth; uniform float counterFixture; uniform float counterDark; uniform float counterScreen; uniform float counterPlastic; uniform vec4 counterPatch; varying vec4 counterProjected; varying vec3 counterWorld;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 cp = counterProjected.xyz / max(counterProjected.w, .0001) * .5 + .5;
     float frontDepth = texture2D(counterDepth, cp.xy).r;
     float inside = step(0., cp.x) * step(cp.x, 1.) * step(0., cp.y) * step(cp.y, 1.) * step(0., counterProjected.w);
     // Compare reconstructed depth in metres, not non-linear depth buffer values.
     // Occluded surfaces NEVER receive a second copy of the foreground object.
     float refDistance = .035 * 25. / (25.-cp.z*(25.-.035));
     float firstDistance = .035 * 25. / (25.-frontDepth*(25.-.035));
     float seen = inside * (1. - smoothstep(.006,.022,refDistance-firstDistance));
     vec3 base = outgoingLight;
     // Dark appliances must not turn into pale silhouettes when their hidden sides are exposed.
     if(counterDark > .5) base = vec3(.018,.019,.018);
     // An occluded part of the white menu uses its paper colour, not a grey untextured patch.
     if(counterScreen > .5) base = vec3(.73,.71,.67);
     if(counterPatch.z > 0.) {
      vec2 tile = abs(fract(counterWorld.xy * vec2(2.2,2.6)) * 2. - 1.);
      base = texture2D(counterImage,counterPatch.xy + tile*counterPatch.zw).rgb;
     }
     if(counterPlastic > .5) base = mix(vec3(.65,.24,.012),vec3(.78,.75,.64),smoothstep(.889,.913,counterWorld.y));
     vec3 projectedColor = texture2D(counterImage, clamp(cp.xy,0.,1.)).rgb;
     // Reject bright wall/menu pixels that leak across black fixture silhouettes.
     if(counterDark > .5) {
      float luminance = dot(projectedColor,vec3(.2126,.7152,.0722));
      seen *= 1. - smoothstep(.095,.24,luminance);
     }
     outgoingLight = mix(base, projectedColor, seen);
     // Small warm local wall wash and emissive tube; no duplicate billboard/light sprite.
     vec3 lampDelta = counterWorld - vec3(-2.873, clamp(counterWorld.y,1.613,2.213), -2.528);
     float glow = exp(-dot(lampDelta,lampDelta)*18.)*.23;
     outgoingLight += vec3(1.,.83,.58)*glow;
     if(counterFixture > .5) outgoingLight = max(outgoingLight,vec3(.99,.91,.73));
     #include <opaque_fragment>`);
   };
   mat.customProgramCacheKey=()=> 'counter-photo-projection-calibrated-v4';mat.needsUpdate=true;
  });
  // Replace the small SketchUp cup with the detailed, independently textured
  // JOJO Mango GLB. The original cup remains in the reference depth pass above
  // so the photograph cannot project its silhouette onto the surface behind it.
  const product=await productPromise;
  if(disposed||signal.aborted)return;
  if(product){
   const originals=[];model.traverse(o=>{if(o.isMesh&&['mango','foam','drink','plastic','rim'].includes(o.material.name))originals.push(o)});
   for(const obj of originals){obj.visible=false}
   cupModel=product.scene;
   const bounds=new THREE.Box3().setFromObject(cupModel),size=bounds.getSize(new THREE.Vector3()),mid=bounds.getCenter(new THREE.Vector3());
   const scale=.153/size.y;cupModel.scale.setScalar(scale);
   cupModel.position.set(-mid.x*scale,.800-bounds.min.y*scale,-mid.z*scale);
   cupModel.traverse(o=>{if(o.isMesh){for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    mat.side=THREE.DoubleSide;
    if(mat.map)mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   }}});
   productScene=new THREE.Scene();productScene.add(cupModel);
   productScene.add(new THREE.HemisphereLight(0xffffff,0xa6a3a0,1.3));
   const lights=[[[.4,1.8,1.7],0xfff1db,2.1],[[-1,.8,.5],0xffffff,.45],[[0,1,-1],0xffffff,.8]];
   for(const [xyz,color,intensity] of lights){const light=new THREE.DirectionalLight(color,intensity);light.position.set(...xyz);productScene.add(light)}
   // Actual depth-of-field composition: blur only the 3D environment while the cup
   // is in focus. The product itself is rendered at the full canvas resolution.
   blurTarget=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true});
   blurScene=new THREE.Scene();blurCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
   blurMaterial=new THREE.ShaderMaterial({
    uniforms:{room:{value:blurTarget.texture},stepSize:{value:new THREE.Vector2()},amount:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D room; uniform vec2 stepSize; uniform float amount; varying vec2 vUv;
     void main(){vec2 d=stepSize*amount*.45;vec3 c=vec3(0.);float total=0.;
      for(int x=-2;x<=2;x++){for(int y=-2;y<=2;y++){vec2 offset=vec2(float(x),float(y));float w=exp(-dot(offset,offset)*.33);c+=texture2D(room,vUv+offset*d).rgb*w;total+=w;}}
      gl_FragColor=vec4(c/total,1.);
      #include <colorspace_fragment>
     }`,
    depthTest:false,depthWrite:false,toneMapped:false
   });
   blurQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurMaterial);blurScene.add(blurQuad);
  }
  const camera=new THREE.PerspectiveCamera(calibration.fov,16/9,.035,25);
  const center=new THREE.Vector3(.08,.98,0);
  const medium=new THREE.Vector3(.107,.987,3.16);
  const wide=reference.position.clone();
  const menuShotPosition=new THREE.Vector3(.105,.99,3.04);
  function shot(position,target,fov,shift=0){
   const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(position,target,new THREE.Vector3(0,1,0)));
   return {position,quaternion:q,fov,shift};
  }
  const menuShot=shot(menuShotPosition,new THREE.Vector3(-.08,1.72,-1.72),10.1);
  const drinkShot=shot(medium,new THREE.Vector3(0,.91,0),12.8);
  const barShot={position:wide,quaternion:reference.quaternion.clone(),fov:calibration.fov,shift:1};
  const INTRO_DURATION=5300;
  let lensShift=1,focusBlur=0;
  function shotBetween(a,b,t,blur){
   const p=t*t*(3-2*t);
   camera.position.lerpVectors(a.position,b.position,p);camera.quaternion.slerpQuaternions(a.quaternion,b.quaternion,p);
   camera.fov=THREE.MathUtils.lerp(a.fov,b.fov,p);lensShift=THREE.MathUtils.lerp(a.shift,b.shift,p);focusBlur=blur;
   calibratedProjection(camera,camera.aspect,lensShift);
  }
  function introPose(elapsed){
   // Three progressively wider, backward camera positions: close menu, medium drink, wide bar.
   if(elapsed<850){shotBetween(menuShot,menuShot,0,0);return}
   if(elapsed<2700){const t=(elapsed-850)/1850;shotBetween(menuShot,drinkShot,t,1.8*t*t);return}
   if(elapsed<3400){shotBetween(drinkShot,drinkShot,0,1.8);return}
   const t=Math.min(1,(elapsed-3400)/1900);shotBetween(drinkShot,barShot,t,1.8*(1-t)*(1-t));
  }
  const points={order:new THREE.Vector3(-.74,1.02,.12),menu:new THREE.Vector3(.32,1.71,-1.74),drink:new THREE.Vector3(0,.877,0),story:new THREE.Vector3(.62,1.01,-.06)};
  let current=0,desired=0,introElapsed=0,lastIntroFrame=0,animating=false,dragging=false,returnTimer,activePointer=null,lastX=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function pose(angle=0){
   // Keep the panned frustum inside the photographed room; no exposed grey strips
   // or untextured shelving at the left/right edge of the limited-angle view.
   const halfHorizontal=Math.atan(Math.tan(THREE.MathUtils.degToRad(calibration.fov)*.5)*camera.aspect);
   const safeHorizontal=Math.max(.12,halfHorizontal-Math.abs(angle)*1.10);
   camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(safeHorizontal)/camera.aspect));
   lensShift=1;focusBlur=0;calibratedProjection(camera,camera.aspect,lensShift);
   const orbit=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle*.12);
   const look=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
   camera.position.copy(wide).sub(center).applyQuaternion(orbit).add(center);camera.quaternion.copy(look).multiply(reference.quaternion);
  }
  function project(){
   for(const [name,point] of Object.entries(points)){
    const el=anchors[name];if(!el)continue;
    const p=point.clone().project(camera);
    el.style.left=String(Math.max(.05,Math.min(.87,(p.x+1)/2))*100)+'%';
    el.style.top=String(Math.max(.12,Math.min(.85,(1-p.y)/2))*100)+'%';
   }
  }
  function draw(){
   if(disposed)return;camera.updateMatrixWorld(true);
   renderer.autoClear=true;
   if(productScene&&focusBlur>.35){
    blurMaterial.uniforms.amount.value=focusBlur;
    renderer.setRenderTarget(blurTarget);renderer.render(scene,camera);renderer.setRenderTarget(null);
    renderer.render(blurScene,blurCamera);
   }else renderer.render(scene,camera);
   if(productScene){renderer.autoClear=false;renderer.clearDepth();renderer.render(productScene,camera);renderer.autoClear=true}
   project()
  }
  function tick(now){
   frame=0;if(disposed)return;
   if(animating){
    // Cap elapsed time per rendered frame so a slow device cannot skip a shot.
    introElapsed+=Math.min(200,Math.max(0,now-lastIntroFrame));lastIntroFrame=now;
    const elapsed=introElapsed;
    introPose(elapsed);draw();
    if(elapsed<INTRO_DURATION){frame=requestAnimationFrame(tick);return}
    animating=false;onMotion(false);current=desired=0;pose();draw();return;
   }
   current+=(desired-current)*(reduced.matches?1:.15);pose(current);draw();
   if(Math.abs(desired-current)>.0005)frame=requestAnimationFrame(tick);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function stop(){if(animating){animating=false;onMotion(false)}current=desired=0;pose();draw()}
  function replay(){if(reduced.matches){stop();return}cancelAnimationFrame(frame);frame=0;animating=true;onMotion(true);introElapsed=0;introPose(0);draw();lastIntroFrame=performance.now();schedule()}
  // Small customer-side movement only, never unrestricted orbit into walls.
  const limit=THREE.MathUtils.degToRad(5);
  function turn(delta){if(animating)stop();desired=THREE.MathUtils.clamp(desired+delta,-limit,limit);schedule()}
  function backLater(){clearTimeout(returnTimer);returnTimer=setTimeout(()=>{if(!dragging){desired=0;schedule()}},3500)}
  function down(e){if(e.button!==0&&e.pointerType==='mouse')return;if(animating)stop();dragging=true;activePointer=e.pointerId;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);clearTimeout(returnTimer)}
  function move(e){if(!dragging||activePointer!==e.pointerId)return;turn((lastX-e.clientX)*.0015);lastX=e.clientX}
  function up(){dragging=false;activePointer=null;backLater()}
  function keydown(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.045:.045);backLater()}else if(e.key==='Home'){e.preventDefault();stop()}}
  function fit(){if(disposed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);if(blurTarget){const bw=Math.max(1,Math.round(w*.65)),bh=Math.max(1,Math.round(h*.65));blurTarget.setSize(bw,bh);blurMaterial.uniforms.stepSize.value.set(1/bw,1/bh)}calibratedProjection(camera,w/h,lensShift);draw()}
  function contextLost(e){e.preventDefault();cleanup();onFailure()}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('keydown',keydown);canvas.addEventListener('webglcontextlost',contextLost);
  const preference=()=>{if(reduced.matches)stop()};reduced.addEventListener('change',preference);
  signal.addEventListener('abort',()=>{clearTimeout(returnTimer);for(const [event,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',keydown],['webglcontextlost',contextLost]])canvas.removeEventListener(event,fn);reduced.removeEventListener('change',preference)},{once:true});
  resize=new ResizeObserver(fit);resize.observe(canvas);pose();fit();
  onReady({replay,stop,left:()=>{turn(-.055);backLater()},right:()=>{turn(.055);backLater()},reset:stop});replay();
 }catch(error){cleanup();if(!signal.aborted)onFailure(error)}
}
