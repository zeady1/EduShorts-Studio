import assert from 'node:assert/strict';
import * as THREE from '../.vite-v319/deps/three.js';
import {
  createRigbyThreeAdapter,
  applyNativePoseBridge,
  estimateRigbyUnitsPerMeter
} from './rigby-three-adapter.mjs';

let checks=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;};
const buffer=data=>({data:new Float32Array(data)});
const index=data=>({data:new Uint16Array(data)});
const image={width:2,height:2,data:new Uint8Array(16)};
const pixiTexture={source:{resource:image,alphaMode:'premultiply-alpha-on-upload'}};
const makePixiGeometry=({dark=false,positions=[-.5,0,.5,0,0,1]}={})=>{
  const attributes={
    aPosition:{buffer:buffer(positions)},
    aUV:{buffer:buffer([0,0,1,0,.5,1])}
  };
  if(dark) attributes.aDark={buffer:buffer([.1,.1,.1,.1,.1,.1,.1,.1,.1])};
  return {
    attributes,
    getAttribute(name){return this.attributes[name];},
    getBuffer(name){
      const attribute=this.attributes[name];
      if(!attribute) throw new TypeError("Cannot read properties of undefined (reading 'buffer')");
      return attribute.buffer;
    },
    getIndex(){return index([0,1,2]);}
  };
};
const pixiGeometry=makePixiGeometry();
const pixiMesh={geometry:pixiGeometry,texture:pixiTexture,visible:true,tint:0xffffff,alpha:1,blendMode:'normal'};
const pixiDarkGeometry=makePixiGeometry({dark:true,positions:[-.4,0,.4,0,0,.8]});
const pixiDarkMesh={geometry:pixiDarkGeometry,texture:pixiTexture,visible:true,tint:0xffffff,alpha:1,blendMode:'normal'};
const view={label:'rigby-meshes',children:[pixiMesh,pixiDarkMesh]};
const rigby={
  children:[view],
  skeleton:{bones:[{name:'root',length:1},{name:'torso',length:1},{name:'head',length:0}]},
  pose:{world:[{tx:0,ty:0},{tx:0,ty:1},{tx:0,ty:2}],setWorlds(sk,map){this.lastMap=map;}},
  animationNames:['idle','walk'],hasAnimation(n){return this.animationNames.includes(n);},
  play(n){this.played=n;},
  update(dt){this.lastDt=dt;},
  _draw(){this.drawCount=(this.drawCount||0)+1;},
  destroy(){this.destroyed=true;}
};
const scene=new THREE.Scene();
const actorSpace=new THREE.Group();scene.add(actorSpace);
const adapter=createRigbyThreeAdapter({THREE,rigby,scene,actorSpace,options:{actionMap:{walk:'walk'},rootScale:.01}});
ok(adapter.root.parent===actorSpace,'adapter is parented to existing actor space');
ok(adapter.root.scale.x===.01,'root scale applied');
ok(adapter.diagnostics.meshCount===2,'initial Pixi meshes copied into Three');
const rendered=adapter.root.children[0];
const darkRendered=adapter.root.children[1];
ok(rendered.isMesh,'Three mesh created');
ok(rendered.material.isMeshBasicMaterial===true,'missing optional aDark attribute safely uses standard material (PixiJS 8 getBuffer throws when absent)');
ok(rendered.material.depthTest===true&&rendered.material.depthWrite===true,'depth testing/writing enabled for 3D occlusion');
ok(rendered.material.alphaTest>0,'transparent pixels are discarded for correct depth');
ok(rendered.geometry.getAttribute('position').count===3,'vertex positions copied');
ok(rendered.geometry.getAttribute('uv').count===3,'UVs copied');
ok(rendered.geometry.index.count===3,'triangle indices copied');
ok(darkRendered.material.isShaderMaterial===true,'two-colour Rigby tint uses a Three shader material');
ok(darkRendered.geometry.getAttribute('aDark').count===3,'Rigby dark tint vertex attribute copied');
const update=adapter.update(1/30,{action:'walk'});
ok(rigby.played==='walk','action mapped to Rigby animation');
ok(rigby.lastDt===1/30,'delta time forwarded');
ok(update.meshCount===2&&adapter.diagnostics.frames===2,'frame geometry sync counted');
ok(rigby.drawCount===undefined,'no private redraw needed when no native pose bridge');
const space=actorSpace,native=new THREE.Group();space.add(native);
const body=new THREE.Bone();body.name='Body';native.add(body);
const torso=new THREE.Bone();torso.name='Torso_1';torso.position.set(0,1,0);body.add(torso);
const head=new THREE.Bone();head.name='Head';head.position.set(0,1,0);torso.add(head);
space.updateMatrixWorld(true);
const mapped=applyNativePoseBridge({
  THREE,rigby,actorSpace:space,nativeActor:native,unitsPerMeter:100,
  mapping:[
    {rigbyBone:'root',nativeBone:'Body',childBone:'Torso_1'},
    {rigbyBone:'torso',nativeBone:'Torso_1',childBone:'Head'}
  ]
});
ok(mapped.mapped===2&&mapped.missing.length===0,'native GLB joints mapped to Rigby bones');
ok(rigby.pose.lastMap instanceof Map&&rigby.pose.lastMap.size===2,'Rigby world pose override applied');
ok(Math.abs(rigby.pose.lastMap.get(0).ty)<1e-6,'root world Y projected into Rigby space');
ok(Math.abs(rigby.pose.lastMap.get(1).ty-100)<1e-6,'torso world Y projected into Rigby space');
ok(Math.abs(Math.hypot(rigby.pose.lastMap.get(0).a,rigby.pose.lastMap.get(0).b)-100)<1e-6,'native segment length scales Rigby bone correctly');
const bridged=adapter.update(1/30,{poseBridge:{actorSpace:space,nativeActor:native,mapping:[{rigbyBone:'root',nativeBone:'Body',childBone:'Torso_1'},{rigbyBone:'torso',nativeBone:'Torso_1',childBone:'Head'}],unitsPerMeter:100}});
ok(bridged.bridge.mapped===2&&rigby.drawCount===1,'adapter applies native pose and rebuilds Rigby geometry through pinned 0.6.2 hook');
const boundsMesh=new THREE.Mesh(new THREE.BoxGeometry(1,2,1),new THREE.MeshBasicMaterial());
native.add(boundsMesh);space.updateMatrixWorld(true);
const scale=estimateRigbyUnitsPerMeter({THREE,rigby,actorSpace:space,nativeActor:native});
ok(Math.abs(scale.unitsPerMeter-1)<1e-6,'automatic rig scale estimated from actor and Rigby bounds');
adapter.dispose();
ok(adapter.root.parent===null,'adapter root removed on dispose');
ok(rigby.destroyed===true,'Rigby skeleton disposed');
console.log(JSON.stringify({pass:true,checks,scope:'adapter geometry transfer, single Three renderer path, native joint retarget contract, scaling, disposal; fake Rigby mesh data, not browser runtime certification'},null,2));
