import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {bindCharacterV340,PROFILES} from './character.mjs';
const b=fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url)),g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,9/16,.05,60);camera.position.set(0,1.5,8);camera.lookAt(0,1.1,0);camera.updateMatrixWorld(true);
const clips=['Idle','Wave','Walking','Sitting','Standing','Death','ThumbsUp'];let checks=0,samples=0,parts=0;
function ok(v,msg){assert.ok(v,msg);checks++;}
for(let profile=0;profile<PROFILES.length;profile++){
 const actor=new T.Group(),model=clone(g.scene);scene.add(actor);actor.add(model);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),scale=2.05/(bounds.max.y-bounds.min.y);model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;actor.updateMatrixWorld(true);
 const visible=[];model.traverse(o=>{if(o.isMesh)visible.push([o,o.visible]);});const rig=bindCharacterV340(actor,profile);scene.add(rig.root);parts=rig.root.children.length;const mixer=new T.AnimationMixer(model);
 const snap=()=>{const s=[];actor.traverse(o=>{if(o.isBone)s.push(...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...o.matrixWorld.elements);});return s;};
 for(const [angle,view] of [[0,'front'],[Math.PI/2,'side'],[Math.PI,'back'],[-Math.PI/2,'side']]){
  actor.rotation.y=angle;
  for(const name of clips){const clip=g.animations.find(c=>c.name===name);mixer.stopAllAction();mixer.clipAction(clip).reset().play();
   for(let i=0;i<9;i++){mixer.setTime(clip.duration*i/9);actor.updateMatrixWorld(true);const before=snap();ok(rig.update(camera,['neutral','surprised','happy','angry'][i%4]),'valid pose');const after=snap();ok(before.every((x,k)=>x===after[k]),'native bones unchanged');ok(rig.root.userData.viewMode===view,'view classification');ok(rig.root.children.length===parts,'stable part count');ok(rig.root.children.every(m=>m.matrixWorld.elements.every(Number.isFinite)&&m.geometry.attributes.position.array.every(Number.isFinite)),'finite vector geometry');const eyeCount=rig.root.children.filter(m=>m.name.startsWith('eye-white')&&m.visible).length;ok(eyeCount===(view==='front'?2:view==='side'?1:0),'face visibility');samples++;}
  }
 }
 rig.dispose();ok(rig.root.parent===null,'root removed');ok(visible.every(([m,v])=>m.visible===v),'native visibility restored');actor.removeFromParent();
}
console.log(JSON.stringify({pass:true,checks,samples,profiles:PROFILES.length,parts,clips,views:['front','side-left','back','side-right'],scope:'native GLB pose read-only and finite vector transforms; not contact, Rigby runtime or full motion/physics certification'},null,2));
