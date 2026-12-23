// Independent UV-mapped replacement materials: the original interior MTL is unavailable.
// Only the display uses a crop of the supplied reference, never scene-wide projection.
export function makeCounterMaterials(THREE,reference){
 const textures=new Set(),materials=new Set();
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 let state=71109;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 function procedural(kind){
  const c=canvas(512,512),ctx=c.getContext('2d'),im=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const i=(y*512+x)*4;let r,g,b;const noise=(rand()-.5)*14;
   if(kind==='wood'){
    const grain=7*Math.sin(x*.17+2*Math.sin(y*.012))+4*Math.sin(x*.61+Math.sin(y*.025))+noise;
    const seam=x%128<2?-25:0; const panel=(Math.floor(x/128)%2)*6;
    r=89+grain+seam+panel;g=55+grain*.7+seam+panel;b=30+grain*.45+seam+panel;
   }else if(kind==='stone'){
    const row=Math.floor(y/128),xx=(x+(row%2)*128)%256,yy=y%128;const joint=xx<3||yy<3;
    const rough=noise*1.7+5*Math.sin(x*.23)*Math.sin(y*.19);
    r=joint?32:53+rough;g=joint?31:51+rough;b=joint?30:48+rough;
   }else if(kind==='floor'){
    const joint=x<2||y<2;r=joint?86:144+noise*.5;g=joint?84:142+noise*.5;b=joint?80:136+noise*.5;
   }else{r=144+noise;g=142+noise;b=137+noise;}
   im.data[i]=r;im.data[i+1]=g;im.data[i+2]=b;im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;textures.add(tex);return tex;
 }
 const wood=procedural('wood'),stone=procedural('stone'),floor=procedural('floor'),concrete=procedural('concrete');
 // Real reference display, cropped to its original panel. The obscured lower-left
 // block is replaced by a neutral note instead of inventing hidden prices.
 const board=canvas(1024,512),ctx=board.getContext('2d');
 ctx.drawImage(reference,764,209,418,209,0,0,1024,512);
 ctx.fillStyle='#f1efeb';ctx.fillRect(0,330,260,182);
 ctx.fillStyle='#202020';ctx.font='bold 23px Arial';ctx.fillText('JOJO DAILY BAR',20,373);
 ctx.fillStyle='#454545';ctx.font='17px Arial';ctx.fillText('Lihat menu lengkap',20,409);ctx.fillText('di website JOJO.',20,434);
 const screenMap=new THREE.CanvasTexture(board);screenMap.colorSpace=THREE.SRGBColorSpace;screenMap.flipY=false;screenMap.anisotropy=8;textures.add(screenMap);
 const std=(params)=>new THREE.MeshStandardMaterial({roughness:.65,metalness:0,...params});
 function material(name){
  let mat;const s=name.toLowerCase();
  if(name==='TV__3')mat=new THREE.MeshBasicMaterial({map:screenMap,toneMapped:false,side:THREE.DoubleSide});
  else if(name==='LED_5500k')mat=std({color:0xafafac,emissive:0xfff5e6,emissiveIntensity:.48,roughness:.68});
  else if(name==='bulb1'||name==='light_bulb'||name==='pendant__')mat=std({color:0xfff9ec,emissive:0xfff2d2,emissiveIntensity:3});
  else if(s.includes('glass_gray')){
   // Fresnel-reflective clear glass: single pass, without the expensive full-room
   // transmission/refraction render. Preserve the original glass geometry.
   mat=new THREE.MeshPhysicalMaterial({color:0xe6eff1,metalness:.08,roughness:.10,clearcoat:.8,clearcoatRoughness:.07,transmission:0,ior:1.45,side:THREE.FrontSide,transparent:true,opacity:.22,depthWrite:false});
   mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n float glassRim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0); diffuseColor.a = mix(0.12, 0.53, glassRim);');};
   mat.customProgramCacheKey=()=> 'jojo-fresnel-glass-v1';
  }
  else if(s.includes('7981')||s.includes('wood')||s.includes('pine'))mat=std({map:wood,roughness:.76,bumpMap:wood,bumpScale:.009});
  else if(s.includes('concrete_block'))mat=std({map:stone,roughness:.9,bumpMap:stone,bumpScale:.022});
  else if(name==='Basic_Tile')mat=std({map:floor,roughness:.68,bumpMap:floor,bumpScale:.002});
  else if(name==='_Color_M00_1'||s.includes('polished_concrete'))mat=std({map:concrete,roughness:.83,bumpMap:concrete,bumpScale:.008});
  else if(name==='sign_letters'||s.startsWith('pendant_')||s.startsWith('register_')||s.includes('black_plastic')||name==='TV__1'||name==='Color_M09'||name==='Color_M08')mat=std({color:0x17191b,roughness:.42,metalness:.06});
  else if(name==='blender__Color_008_1'||name==='blender__15')mat=std({color:0x242526,roughness:.38});
  else if(name==='blender_Color_M03')mat=std({color:0x262729,roughness:.45});
  else if(s.startsWith('blender_'))mat=std({color:0x707272,roughness:.46,metalness:.16});
  else if(s.includes('sealer_blender_plastic'))mat=std({color:0x101112,roughness:.48});
  else if(s.includes('sealer_'))mat=std({color:0xa5a5a1,metalness:.36,roughness:.5});
  else if(name==='Color_E01')mat=std({color:0xe3e0d8,roughness:.55});
  else if(name==='Color_M03'||name==='Color_M06'||name==='Color_M07')mat=std({color:0x44474a,roughness:.55,metalness:.08});
  else if(s.includes('granite')||s.includes('blacktop'))mat=std({color:0x353637,roughness:.4,metalness:.12});
  else if(name==='Translucent_Resin_Crush_Gray')mat=std({color:0x777a7a,roughness:.26,metalness:.36});
  else if(name==='Aluminum'||s.includes('aluminum')||s.includes('steel')||s.includes('silver')||s.includes('metal_corrogated')||s.includes('alu_hoshizaki'))mat=std({color:0x9b9b98,metalness:.84,roughness:.31});
  else if(s.includes('bronze'))mat=std({color:0x8b7954,metalness:.7,roughness:.35});
  else if(name==='Color_D01'||name==='Glossy_white'||name==='FrontColor'||name==='_Color_M00_2')mat=std({color:0xc7c7c2,roughness:.55});
  else mat=std({color:0x858582,roughness:.65});
  mat.name=name;materials.add(mat);return mat;
 }
 return {material,dispose(){for(const m of materials)m.dispose();for(const t of textures)t.dispose()}};
}
