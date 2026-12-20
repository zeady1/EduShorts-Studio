import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {bind2DActor,create2DViewerAdapter} from './rig2d.mjs';
import {makeViewerAdapter,samplePlan} from '../story-camera/planner.mjs';
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,info){Object.assign(this,{type},info)}};
const buffer=fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
const scene=new T.Scene();const camera=new T.PerspectiveCamera(38,9/16,.05,60);let checks=0;const check=(p,msg)=>{assert.ok(p,msg);checks++};
function actor(x){const a=new T.Group();a.add(clone(gltf.scene));a.position.x=x;scene.add(a);return a;}
let a=actor(0),b=actor(-1.1);const rigs=[bind2DActor(a),bind2DActor(b,1)];for(const r of rigs)scene.add(r.root);
const mixers=[a,b].map(o=>new T.AnimationMixer(o));for(const m of mixers)m.clipAction(gltf.animations.find(c=>c.name==='Walking')).play();
const plan=JSON.parse(fs.readFileSync(new URL('../story-camera/example-plan.json',import.meta.url)));
for(let frame=0;frame<840;frame+=2){const c=samplePlan(plan,frame/60).camera;camera.position.fromArray(c.position);camera.lookAt(...c.target);camera.updateMatrixWorld(true);for(const m of mixers)m.update(1/30);
 if(frame>120&&frame<330){a.rotation.z=Math.sin(Math.PI*(frame-120)/210)*1.4;a.position.y=-.25*Math.sin(Math.PI*(frame-120)/210);}else {a.rotation.z=0;a.position.y=0;}
 for(const [i,r] of rigs.entries()){r.actor.updateWorldMatrix(true,true);const native=r.actor.getObjectByName('Head').getWorldPosition(new T.Vector3());check(r.update(camera,frame<270?'surprised':'happy'),'update');check(r.root.visible,'visible');check(r.actor.getObjectByName('Head').getWorldPosition(new T.Vector3()).distanceTo(native)<1e-9,'native motion unchanged');check(r.root.children.every(m=>m.isMesh&&m.geometry.type==='CircleGeometry'&&m.matrixWorld.elements.every(Number.isFinite)),'planar primitives finite');check(r.root.quaternion.angleTo(camera.quaternion)<1e-6,'camera-facing plane');check(r.root.children.length<40,'mesh budget');}
}
for(const r of rigs){r.dispose();check(!r.root.parent,'removed');let visible=0;r.actor.traverse(o=>{if(o.isMesh&&o.visible)visible++});check(visible>0,'original meshes restored');}
const fakeEnv={root:new T.Group()};const adapter=create2DViewerAdapter(makeViewerAdapter(plan));const args={i:0,camera,target:a,pusher:{group:b},environment:fakeEnv};adapter.apply(args);check(scene.children.filter(x=>x.name.startsWith('2d-visual-')).length===2,'two rigs');scene.remove(a);a=actor(0);args.target=a;adapter.apply(args);check(scene.children.filter(x=>x.name.startsWith('2d-visual-')).length===2,'seek/reset replaces rig');adapter.dispose();check(scene.children.filter(x=>x.name.startsWith('2d-visual-')).length===0,'dispose all');
console.log(JSON.stringify({pass:true,checks,samples:420,actors:2,source:'actual RobotExpressive GLB, Walking animation plus synthetic tilt; planned camera; no native physics rerun or WebGL render',limits:['2D flat ellipses are draft artwork','single depth plane per actor; occlusion and floor contact not certified','no actual word audio alignment']},null,2));
