// EduShorts V3.36 — Rigby2D → existing Three.js adapter (isolated candidate).
// Pinned target: @rigby2d/pixi-js 0.6.2 + PixiJS 8.22.0 + project Three.js r187.
// IMPORTANT: no Pixi Application/renderer is created. Pixi is used only to evaluate the rig
// and expose its generated mesh buffers; the existing Three.js renderer draws those buffers.
const EPS=1e-8;
const DEFAULT_LAYER_DEPTH=0.00015;

function finite(n,label){
  if(!Number.isFinite(n)) throw new Error(`${label} must be finite`);
  return n;
}
function getPixiView(rigby){
  const view=rigby?.children?.find?.(c=>c?.label==='rigby-meshes')||rigby?.children?.[0];
  if(!view||!Array.isArray(view.children)) throw new Error('Rigby2D mesh view not found (expected RigbySkeleton child container)');
  return view;
}
function getAttributeData(geometry,name,{optional=false}={}){
  // PixiJS 8 Geometry.getBuffer(id) throws when the attribute is absent.
  // Rigby's two-colour tint attribute (aDark) is optional, so inspect the
  // attribute table first rather than calling getBuffer for a missing key.
  let attribute;
  try {
    attribute = geometry?.getAttribute?.(name) ?? geometry?.attributes?.[name];
  } catch { attribute = undefined; }
  const data = attribute?.buffer?.data ?? attribute?.data;
  if(data && typeof data.length === 'number') return data;

  // Compatibility path for lightweight/older geometry adapters that expose
  // only getBuffer(). Never use this fallback when Pixi's attribute table is
  // available, because its getBuffer() throws for unknown attributes.
  const hasAttributeApi = typeof geometry?.getAttribute === 'function' || !!geometry?.attributes;
  if(!hasAttributeApi && typeof geometry?.getBuffer === 'function'){
    try {
      const buffer = geometry.getBuffer(name);
      if(buffer?.data && typeof buffer.data.length === 'number') return buffer.data;
    } catch { /* handled below */ }
  }
  if(optional) return null;
  throw new Error(`Rigby2D mesh attribute buffer missing: ${name}`);
}
function getBufferData(geometry,name){
  return getAttributeData(geometry,name,{optional:false});
}
function getOptionalBufferData(geometry,name){
  return getAttributeData(geometry,name,{optional:true});
}
function getTextureResource(texture){
  return texture?.source?.resource ?? texture?.baseTexture?.resource ?? texture?.resource ?? null;
}
function makeThreeTexture(THREE,pixiTexture,textureCache){
  if(textureCache.has(pixiTexture)) return textureCache.get(pixiTexture);
  const resource=getTextureResource(pixiTexture);
  if(!resource) throw new Error('Rigby2D atlas texture has no browser image resource');
  const texture=new THREE.Texture(resource);
  texture.colorSpace=THREE.SRGBColorSpace;
  // Rigby atlas UVs use top-left page coordinates; retain that convention in Three.
  texture.flipY=false;
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  texture.magFilter=THREE.LinearFilter;
  const alphaMode=pixiTexture?.source?.alphaMode;
  texture.premultiplyAlpha=typeof alphaMode==='string'&&alphaMode.includes('premultiplied');
  texture.needsUpdate=true;
  textureCache.set(pixiTexture,texture);
  return texture;
}
function makeMaterial(THREE,pixiMesh,texture){
  const geometry=pixiMesh.geometry;
  const darkBuffer=getOptionalBufferData(geometry,'aDark');
  const tint=pixiMesh.tint??0xffffff;
  const opacity=pixiMesh.alpha??1;
  const blend=pixiMesh.blendMode??'normal';
  if(darkBuffer){
    // Two-colour tint path equivalent to Rigby's documented light/dark tint formula.
    const shaderMaterial=new THREE.ShaderMaterial({
      uniforms:{uMap:{value:texture},uLight:{value:new THREE.Vector4(((tint>>16)&255)/255,((tint>>8)&255)/255,(tint&255)/255,opacity)}},
      vertexShader:`
        attribute vec3 aDark;
        varying vec2 vUv;
        varying vec3 vDark;
        void main(){
          vUv=uv;
          vDark=aDark;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragmentShader:`
        uniform sampler2D uMap;
        uniform vec4 uLight;
        varying vec2 vUv;
        varying vec3 vDark;
        void main(){
          vec4 texel=texture2D(uMap,vUv);
          vec3 rgb=uLight.rgb*texel.rgb+vDark*(texel.a-texel.rgb);
          float alpha=texel.a*uLight.a;
          if(alpha<0.015) discard;
          gl_FragColor=vec4(rgb,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent:true,depthTest:true,depthWrite:true,side:THREE.DoubleSide,toneMapped:false
    });
    if(blend==='add'&&THREE.AdditiveBlending!==undefined) shaderMaterial.blending=THREE.AdditiveBlending;
    else if(blend==='multiply'&&THREE.MultiplyBlending!==undefined) shaderMaterial.blending=THREE.MultiplyBlending;
    return shaderMaterial;
  }
  const material=new THREE.MeshBasicMaterial({
    map:texture,color:new THREE.Color(tint),opacity,
    transparent:true,alphaTest:0.015,depthTest:true,depthWrite:true,
    side:THREE.DoubleSide,toneMapped:false
  });
  if(blend==='add'&&THREE.AdditiveBlending!==undefined) material.blending=THREE.AdditiveBlending;
  else if(blend==='multiply'&&THREE.MultiplyBlending!==undefined) material.blending=THREE.MultiplyBlending;
  // Screen blend falls back to normal in this adapter; record this as a limitation, not a silent claim.
  return material;
}
function updateAttribute(THREE,geometry,name,values,itemSize){
  const old=geometry.getAttribute(name);
  if(old&&old.array.length===values.length){
    old.array.set(values);
    old.needsUpdate=true;
    return old;
  }
  const attr=new THREE.BufferAttribute(values,itemSize);
  geometry.setAttribute(name,attr);
  return attr;
}
function syncThreeGeometry(THREE,target,pixiMesh,layerDepth){
  const source=pixiMesh.geometry;
  const p=getBufferData(source,'aPosition'),uv=getBufferData(source,'aUV');
  const index=source.getIndex?.()?.data;
  if(p.length%2!==0||uv.length!==p.length) throw new Error('Rigby2D position/UV buffer lengths do not match');
  const vertexCount=p.length/2;
  const positions=new Float32Array(vertexCount*3);
  for(let i=0,j=0;i<p.length;i+=2,j+=3){positions[j]=p[i];positions[j+1]=p[i+1];positions[j+2]=0;}
  updateAttribute(THREE,target.geometry,'position',positions,3);
  updateAttribute(THREE,target.geometry,'uv',Float32Array.from(uv),2);
  const dark=getOptionalBufferData(source,'aDark');
  if(dark) updateAttribute(THREE,target.geometry,'aDark',Float32Array.from(dark),3);
  else target.geometry.deleteAttribute?.('aDark');
  if(index){
    const old=target.geometry.index;
    if(old&&old.array.length===index.length){old.array.set(index);old.needsUpdate=true;}
    else target.geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(index),1));
  }else target.geometry.setIndex(null);
  target.geometry.computeBoundingSphere();
  target.position.z=layerDepth;
  target.visible=pixiMesh.visible!==false;
  if(target.material?.uniforms?.uLight){
    const tint=pixiMesh.tint??0xffffff,opacity=pixiMesh.alpha??1;
    target.material.uniforms.uLight.value.set(((tint>>16)&255)/255,((tint>>8)&255)/255,(tint&255)/255,opacity);
  }else if(target.material){
    target.material.color?.setHex(pixiMesh.tint??0xffffff);
    target.material.opacity=pixiMesh.alpha??1;
    target.material.needsUpdate=true;
  }
  target.renderOrder=target.userData.rigbyLayer;
}
export function estimateRigbyUnitsPerMeter({THREE,rigby,actorSpace,nativeActor}){
  if(!THREE||!rigby?.pose?.world?.length||!actorSpace?.isObject3D||!nativeActor?.isObject3D)
    throw new Error('Rigby scale estimate requires posed Rigby bones, actorSpace and nativeActor');
  const rigbyYs=rigby.pose.world.map(m=>m.ty).filter(Number.isFinite);
  const rigbyHeight=Math.max(...rigbyYs)-Math.min(...rigbyYs);
  actorSpace.updateWorldMatrix(true,true);nativeActor.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(nativeActor);
  if(bounds.isEmpty())throw new Error('Native actor bounds are empty');
  const inv=new THREE.Matrix4().copy(actorSpace.matrixWorld).invert();
  const corners=[];
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])
    corners.push(new THREE.Vector3(x,y,z).applyMatrix4(inv).y);
  const nativeHeight=Math.max(...corners)-Math.min(...corners);
  if(!(rigbyHeight>EPS&&nativeHeight>EPS))throw new Error('Could not estimate character heights');
  return {unitsPerMeter:rigbyHeight/nativeHeight,rigbyHeight,nativeHeight,rootScale:nativeHeight/rigbyHeight};
}

function affineFromDirection(x,y,angle,scaleX,scaleY){
  const c=Math.cos(angle),s=Math.sin(angle);
  return {a:c*scaleX,b:s*scaleX,c:-s*scaleY,d:c*scaleY,tx:x,ty:y};
}

/**
 * Build and apply a 2D world-pose override from the existing hidden GLB skeleton.
 * Mapping entries: {rigbyBone,nativeBone,childBone?,axis?:[x,y,z],rotationOffset?,scaleY?}.
 * `actorSpace` must be the stable outer group that owns the GLB actor; `nativeActor` contains its bones.
 */
export function applyNativePoseBridge({THREE,rigby,actorSpace,nativeActor,mapping,unitsPerMeter=1}){
  if(!THREE||!rigby?.skeleton||!rigby?.pose) throw new Error('Native pose bridge requires THREE and a loaded RigbySkeleton');
  if(typeof rigby.pose.setWorlds!=='function') throw new Error('Rigby 0.6.2 pose.setWorlds hook unavailable; refusing unsafe retarget');
  if(!actorSpace?.isObject3D||!nativeActor?.isObject3D) throw new Error('actorSpace and nativeActor must be Three.js Object3D instances');
  if(!Array.isArray(mapping)||!mapping.length) throw new Error('A non-empty Rigby/native bone mapping is required');
  finite(unitsPerMeter,'unitsPerMeter');
  if(unitsPerMeter<=0) throw new Error('unitsPerMeter must be > 0');
  actorSpace.updateWorldMatrix(true,true);
  nativeActor.updateWorldMatrix(true,true);
  const inv=new THREE.Matrix4().copy(actorSpace.matrixWorld).invert();
  const worldPos=new THREE.Vector3(),childPos=new THREE.Vector3(),dir=new THREE.Vector3(),axis=new THREE.Vector3();
  const worldQ=new THREE.Quaternion(),rootQ=actorSpace.getWorldQuaternion(new THREE.Quaternion()).invert();
  const desired=new Map(),missing=[];
  for(const item of mapping){
    const index=rigby.skeleton.bones.findIndex(b=>b.name===item.rigbyBone);
    const bone=nativeActor.getObjectByName(item.nativeBone);
    if(index<0||!bone){missing.push({rigbyBone:item.rigbyBone,nativeBone:item.nativeBone,reason:index<0?'rigby-bone-missing':'native-bone-missing'});continue;}
    bone.getWorldPosition(worldPos);
    const local=worldPos.clone().applyMatrix4(inv);
    let angle=0,segmentLength=0;
    const child=item.childBone?nativeActor.getObjectByName(item.childBone):null;
    if(child){
      child.getWorldPosition(childPos);
      const childLocal=childPos.applyMatrix4(inv);
      dir.copy(childLocal).sub(local);
      segmentLength=Math.hypot(dir.x,dir.y);
      if(segmentLength>EPS) angle=Math.atan2(dir.y,dir.x);
    }else{
      bone.getWorldQuaternion(worldQ);
      worldQ.premultiply(rootQ);
      axis.fromArray(item.axis||[1,0,0]).applyQuaternion(worldQ);
      angle=Math.atan2(axis.y,axis.x);
    }
    const rigbyLength=Number(rigby.skeleton.bones[index].length)||0;
    const scaleX=rigbyLength>EPS&&segmentLength>EPS?(segmentLength*unitsPerMeter/rigbyLength):1;
    desired.set(index,affineFromDirection(
      local.x*unitsPerMeter+(item.offset?.[0]||0),
      local.y*unitsPerMeter+(item.offset?.[1]||0),
      angle+(item.rotationOffset||0),
      scaleX,
      item.scaleY??1
    ));
  }
  if(!desired.size) throw new Error('No native bones matched the Rigby mapping');
  rigby.pose.setWorlds(rigby.skeleton,desired);
  return {mapped:desired.size,missing,unitsPerMeter};
}

/**
 * Attach a RigbySkeleton to the existing Three.js scene. This path deliberately does NOT create
 * PIXI.Application or a second WebGL context. Rigby updates its CPU-side pose/mesh buffers; Three
 * draws those buffers using the project's existing renderer.
 */
export function createRigbyThreeAdapter({THREE,rigby,scene,actorSpace=null,options={}}){
  if(!THREE?.Group||!THREE?.BufferGeometry||!THREE?.Texture) throw new Error('Three.js namespace is incomplete');
  if(!rigby?.update||!rigby?.children||!rigby?.pose) throw new Error('Expected a loaded RigbySkeleton');
  const rigbyVersion=options.rigbyVersion??'0.6.2';
  if(rigbyVersion!=='0.6.2') throw new Error(`Adapter is pinned to Rigby2D 0.6.2; received ${rigbyVersion}`);
  if(typeof rigby._draw!=='function'||typeof rigby.pose.setWorlds!=='function') throw new Error('Rigby 0.6.2 internal mesh/pose hooks are unavailable');
  if(!scene?.isObject3D&&!actorSpace?.isObject3D) throw new Error('A Three.js scene or actorSpace is required');
  const parent=actorSpace||scene;
  const unitsPerMeter=options.unitsPerMeter??1;
  const root=new THREE.Group();root.name='EduShorts-Rigby2D-ThreeAdapter';
  root.scale.setScalar(options.rootScale??(1/unitsPerMeter));
  root.position.fromArray(options.offset||[0,0,0]);
  parent.add(root);
  const view=getPixiView(rigby);
  const textureCache=new WeakMap(),ownedTextures=new Set(),targets=new Map(),warnings=new Set();
  const layerDepth=options.layerDepth??DEFAULT_LAYER_DEPTH;
  let disposed=false,lastAction=null,frame=0;
  const actionMap=options.actionMap||{};
  const diagnostics={frames:0,meshCount:0,unsupportedBlendModes:[],missingTextures:0};
  function setAction(actionKey,mix=.16,loop=true){
    const name=actionMap[actionKey]||actionKey;
    if(!name||!rigby.hasAnimation?.(name)) return {pass:false,reason:'animation-not-found',requested:name||null};
    if(name!==lastAction){rigby.play(name,loop,mix,0);lastAction=name;}
    return {pass:true,animation:name};
  }
  function syncMeshes(){
    const pixiMeshes=view.children||[];
    const active=new Set();
    for(let i=0;i<pixiMeshes.length;i++){
      const pixiMesh=pixiMeshes[i];
      if(!pixiMesh?.geometry||!pixiMesh.texture) continue;
      active.add(pixiMesh);
      let target=targets.get(pixiMesh);
      const hadTexture=textureCache.has(pixiMesh.texture);
      const texture=makeThreeTexture(THREE,pixiMesh.texture,textureCache);
      if(!hadTexture) ownedTextures.add(texture);
      if(!target){
        const geometry=new THREE.BufferGeometry();
        const material=makeMaterial(THREE,pixiMesh,texture);
        target=new THREE.Mesh(geometry,material);
        target.name=`rigby-batch-${i}`;
        target.userData.rigbyLayer=i;
        targets.set(pixiMesh,target);
        root.add(target);
      }else if(target.material?.map!==texture&&!target.material?.uniforms?.uMap){
        target.material.map=texture;target.material.needsUpdate=true;
      }else if(target.material?.uniforms?.uMap){
        target.material.uniforms.uMap.value=texture;
      }
      const blend=pixiMesh.blendMode??'normal';
      if(!['normal','add','multiply','screen'].includes(blend)) warnings.add(`unsupported-blend:${blend}`);
      if(blend==='screen') warnings.add('screen-blend-falls-back-to-normal');
      syncThreeGeometry(THREE,target,pixiMesh,i*layerDepth);
    }
    for(const [pixiMesh,target] of targets){
      if(!active.has(pixiMesh)) target.visible=false;
    }
    diagnostics.frames++;diagnostics.meshCount=active.size;
  }
  function update(dt,{action=null,poseBridge=null}={}){
    if(disposed) throw new Error('Rigby Three adapter is disposed');
    finite(dt,'dt');if(dt<0)throw new Error('dt must be >= 0');
    if(action!==null)setAction(action);
    rigby.update(dt);
    let bridge=null;
    if(poseBridge){
      bridge=applyNativePoseBridge({THREE,rigby,unitsPerMeter,...poseBridge,unitsPerMeter:poseBridge.unitsPerMeter??unitsPerMeter});
      // _draw is intentionally guarded and pinned to Rigby2D 0.6.2.
      rigby._draw();
    }
    syncMeshes();
    frame++;
    return {frame,bridge,meshCount:diagnostics.meshCount,warnings:[...warnings]};
  }
  function setVisible(value){root.visible=!!value;}
  function dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    for(const target of targets.values()){
      target.geometry.dispose();
      if(Array.isArray(target.material))target.material.forEach(m=>m.dispose());else target.material.dispose();
    }
    for(const texture of ownedTextures) texture.dispose?.();ownedTextures.clear();
    targets.clear();
    rigby.autoUpdate=false;
    rigby.destroy?.({children:true});
  }
  // First draw at setup pose so the caller gets visible meshes immediately.
  syncMeshes();
  return {rigby,root,update,setAction,setVisible,dispose,diagnostics,unitsPerMeter,version:'3.36-rigby-three-adapter'};
}

export async function loadRigbyThreeAdapter({THREE,PIXI,rigbyPixi,scene,actorSpace=null,skeletonUrl,atlasUrl,options={}}){
  if(typeof rigbyPixi!=='function') throw new Error('rigbyPixi(PIXI) factory is required');
  const runtime=rigbyPixi(PIXI);
  const data=await runtime.loadRigby(skeletonUrl,atlasUrl);
  const animation=options.initialAnimation&&data.animationNames.includes(options.initialAnimation)?options.initialAnimation:null;
  const rigby=new runtime.RigbySkeleton(data,{animation,loop:true,autoUpdate:false,physicsMovement:0});
  try{
    let scaleInfo=null;
    const adapterOptions={...options};
    if(options.autoScale&&actorSpace&&options.nativeActor){
      scaleInfo=estimateRigbyUnitsPerMeter({THREE,rigby,actorSpace,nativeActor:options.nativeActor});
      adapterOptions.unitsPerMeter=scaleInfo.unitsPerMeter;
      adapterOptions.rootScale=scaleInfo.rootScale;
    }
    const adapter=createRigbyThreeAdapter({THREE,rigby,scene,actorSpace,options:adapterOptions});
    return {...adapter,data,runtime,scaleInfo,animationNames:data.animationNames,skinNames:data.skinNames,boneNames:rigby.boneNames};
  }catch(error){
    rigby.destroy?.({children:true});
    throw error;
  }
}
