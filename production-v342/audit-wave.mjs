// Read-only V3.41 wave reproduction: compare visual hand axis to native palm axis.
import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {bindIllustratedRig,STYLES} from '../production-v341/character.mjs';
const spec=JSON.parse(fs.readFileSync(new URL('../production-v341/art/manifest.json',import.meta.url)));
const b=fs.readFileSync('assets/RobotExpressive.glb');
const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const clip=gltf.animations.find(c=>c.name==='Wave');if(!clip)throw Error('Wave clip missing');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,9/16,.05,60);camera.position.set(0,1.55,8.15);camera.lookAt(0,1.28,0);camera.updateMatrixWorld(true);
const V=()=>new T.Vector3(); const results=[];const limit=20; // proposed diagnostic threshold, not a certified anatomical tolerance
function proj(v){const p=v.clone().project(camera);return new T.Vector2(p.x*camera.aspect,p.y);}
for(const style of STYLES){const actor=new T.Group(),model=clone(gltf.scene);scene.add(actor);actor.add(model);model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),scale=2.05/(box.max.y-box.min.y);model.scale.setScalar(scale);model.position.y=-box.min.y*scale;actor.updateMatrixWorld(true);const rig=bindIllustratedRig(actor,style);scene.add(rig.root);const mix=new T.AnimationMixer(model);mix.clipAction(clip).reset().play();
 const rows=[];
 for(let i=0;i<48;i++){const time=clip.duration*i/48;mix.setTime(time);actor.updateMatrixWorld(true);if(!rig.update(camera))throw Error('Rig not visible');
 for(const [s,n] of [['L','R'],['R','L']]){const part=spec[style].parts['hand'+s],mesh=rig.root.getObjectByName('hand'+s),attr=mesh.geometry.attributes.position,[x0,y0,x1,y1]=part.sourceRect;
 const anchor=([x,y])=>{const a=V().fromBufferAttribute(attr,0),b=V().fromBufferAttribute(attr,1),c=V().fromBufferAttribute(attr,3);return proj(a.clone().addScaledVector(b.sub(a),(x-x0)/(x1-x0)).addScaledVector(c.sub(a),(y-y0)/(y1-y0)).applyMatrix4(mesh.matrixWorld));};
 const visual=anchor(part.b).sub(anchor(part.a));const wrist=actor.getObjectByName('Palm2'+n),middle=actor.getObjectByName('Middle1'+n);if(!wrist||!middle)throw Error('Native wrist/finger bone missing');const native=proj(middle.getWorldPosition(V())).sub(proj(wrist.getWorldPosition(V())));
 if(native.length()<.0001||visual.length()<.0001){rows.push({frame:i,time,hand:n,angle:null});continue;}
 const angle=Math.acos(Math.max(-1,Math.min(1,visual.normalize().dot(native.normalize()))))*180/Math.PI;rows.push({frame:i,time,hand:n,angle:Math.round(angle*100)/100});}}
 const valid=rows.filter(r=>r.angle!==null),worst=valid.reduce((a,b)=>a.angle>b.angle?a:b);results.push({style,samples:rows.length,valid:valid.length,over20deg:valid.filter(r=>r.angle>limit).length,maxAngle:worst.angle,worst,rows});rig.dispose();actor.removeFromParent();}
console.log(JSON.stringify({diagnostic:'wave palm direction vs native middle finger base',clipDuration:clip.duration,thresholdDegrees:limit,scope:'Screen-space axis diagnostic only; not finger articulation, visual quality or contact certification.',results},null,2));
