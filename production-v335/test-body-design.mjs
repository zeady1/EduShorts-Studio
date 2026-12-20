import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {bindStyledDepthRig} from '../production-v334/rig-depth.mjs';
import {CHARACTER_PROFILES} from '../production-v334/rig2d-styled.mjs';
const ok=(v,m)=>{assert.ok(v,m);checks++;};let checks=0;
const bytes=fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const actor=gltf.scene;actor.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(actor),height=bounds.max.y-bounds.min.y;
actor.scale.setScalar(2.45/height);actor.position.set(-bounds.getCenter(new T.Vector3()).x*actor.scale.x,-bounds.min.y*actor.scale.y,-bounds.getCenter(new T.Vector3()).z*actor.scale.z);
const scene=new T.Scene();scene.add(actor);const camera=new T.PerspectiveCamera(38,9/16,.05,60);camera.position.set(0,2.8,8.5);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
ok(CHARACTER_PROFILES.length===4,'four reusable body profiles');
const expected=['front','side','back'];
for(let index=0;index<CHARACTER_PROFILES.length;index++){
 actor.rotation.set(0,0,0);actor.updateMatrixWorld(true);const rig=bindStyledDepthRig(actor,index);scene.add(rig.root);
 for(const [i,angle] of [0,Math.PI/2,Math.PI].entries()){
  actor.rotation.y=angle;actor.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const before=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperLegL','LowerLegL','FootL'].map(n=>actor.getObjectByName(n).getWorldPosition(new T.Vector3()).toArray());
  ok(rig.update(camera,'neutral'),`profile ${index} ${expected[i]} update`);
  const after=['Body','Head','UpperArmL','LowerArmL','Palm2L','UpperLegL','LowerLegL','FootL'].map(n=>actor.getObjectByName(n).getWorldPosition(new T.Vector3()).toArray());
  ok(JSON.stringify(before)===JSON.stringify(after),`profile ${index} preserves native skeleton`);
  ok(rig.root.userData.viewMode===expected[i],`profile ${index} detects ${expected[i]} view`);
  const metrics=rig.metrics();ok(Number.isFinite(metrics.torsoToHeadWidth)&&metrics.torsoToHeadWidth>.95,`profile ${index} body/head proportion`);
  const torso=rig.root.getObjectByName('torso'),head=rig.root.getObjectByName('head');
  if(i===0){ok(torso.scale.x>=head.scale.x*1.25,`profile ${index} shoulders broader than head`);ok(torso.scale.y>=head.scale.y*1.1,`profile ${index} torso taller than head`);}
  const eyeCount=['eye-white-L','eye-white-R'].filter(n=>rig.root.getObjectByName(n).visible).length;
  ok(eyeCount===(i===0?2:i===1?1:0),`profile ${index} correct face visibility for ${expected[i]}`);
  ok(rig.root.children.every(m=>m.isMesh&&m.geometry?.attributes?.position?.array.every(Number.isFinite)),`profile ${index} finite vector meshes`);
 }
 const names=new Set(rig.root.children.map(m=>m.name));
 for(const n of ['pelvis','torso','shirt-pocket','belt-buckle','upper-arm-L','forearm-L','thigh-L','shin-L','shoe-L','thumb-L','hair','head'])ok(names.has(n),`profile ${index} includes ${n}`);
 rig.dispose();
}
console.log(JSON.stringify({pass:true,checks,profiles:CHARACTER_PROFILES.map(p=>({id:p.id,label:p.label})),views:expected,visualMode:'2d-in-3d',nativeSkeletonModified:false,scope:'vector body silhouette, torso/hip/limb shaping, clothing detail, facial profile switching; no motion/physics engine changes'},null,2));
