// Multi-shot editorial driver for existing native GLB, environment and CPU export format.
import fs from 'node:fs';import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {buildEnvironment,environmentLayout} from '../environment-v330/style.mjs';
import {bindIllustratedRig,STYLES} from './character.mjs';
import {visualGripMarker} from './contact-tools.mjs';
import {attachPropToHand} from '../production-v334/interaction-adapter.mjs';
import {normalizeCaption} from '../story-camera/planner.mjs';
import {cameraSafeArea} from '../production-v334/camera-tools.mjs';
const file=process.argv[2]||'production-v338/sleep24.json',out=process.argv[3]||'dist-v349/frames';
const plan=JSON.parse(fs.readFileSync(file));const style=process.env.EDU_STYLE||plan.style;const fps=plan.fps,seconds=plan.duration/plan.shots.length;
if(!STYLES.includes(style)||!Number.isInteger(fps)||fps<1||fps>30||!Number.isInteger(seconds*fps)||!plan.shots.length||!Number.isFinite(seconds)||seconds<=0)throw Error('Invalid editorial timeline');
fs.mkdirSync(out,{recursive:true});const V=(...a)=>new T.Vector3(...a),scene=new T.Scene();
const buf=fs.readFileSync('assets/RobotExpressive.glb'),gltf=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
const actor=new T.Group();scene.add(actor);const model=gltf.scene;actor.add(model);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),scale=2.05/(bounds.max.y-bounds.min.y);model.scale.setScalar(scale);model.position.set(0,-bounds.min.y*scale,0);actor.position.set(-.25,.07,0);actor.updateMatrixWorld(true);
const rig=bindIllustratedRig(actor,style);scene.add(rig.root);const spec=JSON.parse(fs.readFileSync(new URL('./art/manifest.json',import.meta.url)))[style];const mixer=new T.AnimationMixer(model),camera=new T.PerspectiveCamera(38,9/16,.05,60);
const material=(color)=>new T.MeshStandardMaterial({color});const icons=new T.Group();scene.add(icons);icons.position.set(.57,2.15,-.05);
const meshes=[];function mesh(name,geo,c,x=0,y=0,z=0){const m=new T.Mesh(geo,material(c));m.name=name;m.position.set(x,y,z);icons.add(m);meshes.push(m);return m;}
const box=(n,c,x,y,z,w,h,d)=>mesh(n,new T.BoxGeometry(w,h,d),c,x,y,z);
const sphere=(n,c,x,y,z,r)=>mesh(n,new T.SphereGeometry(r,12,8),c,x,y,z);
const disk=mesh('clock',new T.CylinderGeometry(.43,.43,.09,32),0xf1e7ce);disk.rotation.x=Math.PI/2;
const ticks=[];for(let i=0;i<12;i++){const a=i*Math.PI/6,m=box('clock',0x2e4658,.35*Math.sin(a),.35*Math.cos(a),.06,.025,.075,.025);m.rotation.z=-a;ticks.push(m);}
const hand=box('clock',0xb7432e,0,0,.085,.035,.28,.03);const hub=sphere('clock',0x2e4658,0,0,.11,.055);
box('battery',0x223848,0,0,0,.78,.37,.16);box('battery',0x9aabba,.43,0,0,.09,.17,.1);const fill=box('battery',0xe8ad44,0,0,.1,.64,.25,.04);
for(let i=0;i<6;i++){const x=-.38+i*.15,y=.18*Math.sin(i*1.6);sphere('signals',i%2?0xf9be51:0x5dc9b2,x,y,.05,.085);if(i<5){const ny=.18*Math.sin((i+1)*1.6),m=box('signals',0x608697,x+.075,(y+ny)/2,0,Math.hypot(.15,ny-y),.035,.05);m.rotation.z=Math.atan2(ny-y,.15);}}
const reaction=[];for(let i=0;i<4;i++)reaction.push(box('reaction',i===3?0xeb9e4a:0x4aaea6,-.31+i*.21,-.28+(.14+i*.12)/2,0,.15,.14+i*.12,.17));
for(let i=0;i<5;i++)box('blocks',[0x5997ac,0xe6b25d,0xc36f58][i%3],(i%3-1)*.23,Math.floor(i/3)*.25-.16,0,.19,.19,.19);
for(let i=0;i<3;i++){sphere('mood',[0x5dc9b2,0xeeb75b,0xd67462][i],(i-1)*.3,0,0,.13);}
const warn=mesh('warning',new T.CylinderGeometry(.43,.43,.1,3),0xeeb444);warn.rotation.x=Math.PI/2;box('warning',0x232f3b,0,.025,.08,.065,.24,.025);sphere('warning',0x232f3b,0,-.16,.08,.045);
// Pack existing renderer's world-space vertex format. Environment meshes are static and selected by ID.
function pack(m,tag,actor=0){let g=m.geometry;return {m,name:m.name,tag,actor,idx:Array.from(g.index?.array??Array.from({length:g.attributes.position.count},(_,i)=>i)),color:m.material.color.toArray(),flat:m.material.isMeshBasicMaterial===true,count:g.attributes.position.count, ...(m.userData.atlas?{texture:m.userData.atlas,uv:Array.from(g.attributes.uv.array)}:{})};}
// A short test baton with an independent, constant native-bone attachment.
const baton=new T.Group();scene.add(baton);const shaft=new T.Mesh(new T.CylinderGeometry(.036,.036,.34,24),material(0xc1954e));shaft.name='baton-shaft';baton.add(shaft);const cap=new T.Mesh(new T.CylinderGeometry(.041,.041,.035,24),material(0x475563));cap.position.y=.17;cap.name='baton-cap';baton.add(cap);let batonBinding=null,batonOffset=null,batonLocalQ=null;const gripDrifts=[];
const environments=new Map(),envMeshes=[];
for(const preset of new Set(plan.shots.map(s=>s.preset))){const layout=environmentLayout(preset),env=buildEnvironment(T,new T.Scene(),layout);env.root.updateMatrixWorld(true);const names=[];for(const m of env.root.children.filter(m=>m.isMesh)){const p=pack(m,preset),name=preset+'-'+m.name;names.push(name);const verts=Array.from({length:p.count},(_,i)=>V().fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(m.matrixWorld).toArray());const {m:_,...data}=p;envMeshes.push({...data,name,vertices:verts});}environments.set(preset,{names,layout});}
// material changes on stickman are made by update, before packing.
camera.position.set(0,1.5,6.5);camera.lookAt(0,1.1,0);camera.updateMatrixWorld(true);rig.update(camera);const parts=[...rig.root.children.map(m=>pack(m,'recipient')), ...meshes.map(m=>pack(m,'diagram')), ...[shaft,cap].map(m=>pack(m,'prop'))];const count=parts.reduce((s,p)=>s+p.count,0),frames=[],fd=fs.openSync(out+'/vertices.bin','w');let bad=0,framingFailures=0,visibleMin=Infinity;
for(const [si,s] of plan.shots.entries()){
 const clip=gltf.animations.find(c=>c.name===(s.clip==='Wave'?'Idle':s.clip));if(!clip)throw Error('Unknown clip '+s.clip);mixer.stopAllAction();const action=mixer.clipAction(clip);action.reset().play();const words=s.say.trim().split(/\s+/u);if(!words.length)throw Error('Empty script');
 for(let j=0;j<seconds*fps;j++){
  const t=j/fps,u=t/seconds,e=u*u*(3-2*u);mixer.setTime(t*.75);const yaw=Number.isFinite(s.yawTo)?((s.yawFrom||0)+(s.yawTo-(s.yawFrom||0))*e):(s.yaw||0);actor.rotation.y=yaw*Math.PI/180;actor.updateMatrixWorld(true);
  camera.position.set((si%2?.25:-.25)+.22*e,1.55+.1*e,8.15-.25*e);const target=[0,1.28,0];camera.lookAt(...target);camera.updateMatrixWorld(true);
  const opts={clip:s.clip,turnaround:Number.isFinite(s.yaw)||Number.isFinite(s.yawTo),smoothTurn:s.smoothTurn!==false,contactMode:s.contactMode===true||s.holdProp===true,worldContact:s.contactMode===true||s.holdProp===true,groundedShoes:s.holdProp===true||s.groundedShoes===true,neutralStanding:true,waveTime:t,waveSide:s.waveSide,handPoses:s.holdProp?{...s.handPoses,R:'grip'}:s.handPoses,expression:s.expression||'neutral',groundY:['Wave','Idle','No','Yes','ThumbsUp','Standing','Walking'].includes(s.clip)?0:undefined};
  rig.update(camera,opts);
  if(s.holdProp){
   const bone=actor.getObjectByName('Palm2R');
   if(!batonBinding){const g=visualGripMarker(rig,spec,'R');batonOffset=bone.worldToLocal(g.clone()).toArray();const bq=bone.getWorldQuaternion(new T.Quaternion());const localQ=bq.invert();batonBinding=attachPropToHand(actor,baton,{side:'R',position:batonOffset,scale:1/bone.getWorldScale(V()).x});baton.quaternion.copy(localQ);baton.updateWorldMatrix(true,true);}
   const fixed=baton.getWorldPosition(V());const unbound=visualGripMarker(rig,spec,'R').distanceTo(fixed);
   if(s.bindGrip!==false)rig.update(camera,{...opts,gripTargets:{R:fixed.toArray()}});
   const drift=visualGripMarker(rig,spec,'R').distanceTo(fixed);gripDrifts.push({bound:s.bindGrip!==false,unbound,drift,valid:rig.root.userData.hands.R.gripBinding?.valid??null});
  }
  const a=(si*5+t)*.35;hand.rotation.z=-a;hand.position.set(.14*Math.sin(a),.14*Math.cos(a),.085);fill.scale.x=si===10?.35+.65*u:Math.max(.12,.95-u*.7);fill.position.x=-(1-fill.scale.x)*.32;
  for(let k=0;k<reaction.length;k++){reaction[k].scale.y=.8+.2*Math.sin(t*2+k);}
  scene.updateMatrixWorld(true);const data=new Float32Array(count*3),visibleParts=[],points=[];let k=0;
  for(const [pi,p] of parts.entries()){const show=p.tag==='recipient'?p.m.visible:p.tag==='prop'?s.holdProp===true:p.m.name===s.icon;if(show)visibleParts.push(pi);for(let n=0;n<p.count;n++){const v=V().fromBufferAttribute(p.m.geometry.attributes.position,n).applyMatrix4(p.m.matrixWorld);if(!v.toArray().every(Number.isFinite))bad++;if(show&&p.tag==='recipient')points.push(v.clone().project(camera));data[k++]=v.x;data[k++]=v.y;data[k++]=v.z;}}
  if(!cameraSafeArea(points,{margin:.035}).pass)framingFailures++;visibleMin=Math.min(visibleMin,visibleParts.length);fs.writeSync(fd,Buffer.from(data.buffer));
  const blend=rig.root.userData.blend;const transition=blend?{mix:blend.mix,visibleParts:parts.flatMap((p,i)=>p.tag==='recipient'?(blend.primary.includes(p.name)?(blend.secondary.includes(p.name)?[i]:[]):blend.secondary.includes(p.name)||p.m.visible?[i]:[]):visibleParts.includes(i)?[i]:[])}:null;
  frames.push({transition,camera:{position:camera.position.toArray(),target},visible:['recipient','diagram',...(s.holdProp?['prop']:[]),...environments.get(s.preset).names],visibleParts,caption:process.env.EDU_CLEAN==='1'?'':normalizeCaption(words[Math.min(words.length-1,Math.floor(u*words.length))]),shot:s.id,heading:s.heading});
 }
 console.log('shot',s.id,s.clip,s.icon,'exported');
}
fs.closeSync(fd);const meta={count,parts:parts.map(({m,...p})=>p),envMeshes,frames,fps,fov:38,background:0xabbcc7,scope:'Illustrated angle-blended cutout rig with independent wrist and hand poses driven by native clip directions, not contact/physics certified. Existing environment and editorial camera path.',qa:{nonfinite:bad,framingFailures,visibleMin,frames:frames.length,duration:frames.length/fps,style,gripSamples:gripDrifts.length,boundGripMax:Math.max(0,...gripDrifts.filter(x=>x.bound).map(x=>x.drift)),unboundGripMax:Math.max(0,...gripDrifts.filter(x=>!x.bound).map(x=>x.drift)),invalidBoundGripFrames:gripDrifts.filter(x=>x.bound&&!x.valid).length}};fs.writeFileSync(out+'/meta.json',JSON.stringify(meta));console.log(JSON.stringify(meta.qa));if(bad||framingFailures)process.exitCode=1;
