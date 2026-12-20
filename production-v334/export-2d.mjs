import {makePusher,APPROACH_FRAMES} from '../production-v327/pusher.mjs';
import {crossActor,handTorsoGap} from '../production-v327/two-mesh.mjs';
import {composeEnvironmentScene} from '../environment-v330/scene.mjs';
import {buildEnvironment,environmentLayout} from '../environment-v330/style.mjs';
import {samplePlan,validatePlan} from '../story-camera/planner.mjs';
import {bindStyledDepthRig} from './rig-depth.mjs';
import {createWalk,TOTAL_FRAMES,RECOVERY_FRAMES} from '../production-v324/walk.mjs';
// CPU-only native GLB vertex / surface audit derived from the existing approved renderer.
import fs from 'node:fs';
import * as T from '../.vite-v319/deps/three.js';
import {GLTFLoader} from '../.vite-v319/deps/three_addons_loaders_GLTFLoader__js.js';
import {clone} from '../.vite-v319/deps/three_addons_utils_SkeletonUtils__js.js';
import {mapNativeHand} from '../adapter-math.mjs';
import {createMeshAudit} from '../integration-v320h/mesh-audit-node.mjs';
import {makeClip,composeProduction} from '../production-v322/recovery.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion(),pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url)));
const dir=process.argv[2]||'left',mu=Number(process.argv[3]||.8),mode='fresh',id=dir+mu;
const file=fs.readFileSync(new URL('../assets/RobotExpressive.glb',import.meta.url));
const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;
const library=['left','right'].flatMap(s=>[.6,.8,1.05].map(m=>s+m)).map(id=>makeClip(id,read(id+'.json'),read('trial-'+id+'.json')));
const plan=read(process.env.EDU_PLAN||'production-v333/example-plan.json');validatePlan(plan);if(plan.scene.dir!==dir||plan.scene.mu!==mu)throw Error('Plan case mismatch');const layout=environmentLayout(plan.scene.preset);const planned=composeEnvironmentScene({dir,mu,library,layout});if(!planned.composition)throw Error('Scene gate failed');const {contact,source,rejected,composition}=planned,{frames:fall,...physics}=planned.physics;const base=composition.base,start=base/60,frames=composition.frames;
const exactHandoff=JSON.stringify(composition.rows[0].poses)===JSON.stringify(fall[base].poses.map(({id,p,q})=>({id,p,q})));if(!exactHandoff)throw Error('Handoff mismatch');
const length=TOTAL_FRAMES,scene=new T.Scene();
const camera=new T.PerspectiveCamera(38,9/16,.05,60),side=dir==='left'?1:-1;camera.position.set(side*2.52,2.65,5.72);camera.lookAt(side*.12,.96,0);camera.updateMatrixWorld(true);
function makeActor(index,shifts=null){const group=new T.Group(),model=clone(template);scene.add(group);group.add(model);model.scale.setScalar(2.45/height);model.position.set(-bounds.getCenter(V()).x*model.scale.x,-bounds.min.y*model.scale.y,-bounds.getCenter(V()).z*model.scale.z);model.updateMatrixWorld(true);
const bones=[],skins=[],rest=[];model.traverse(o=>{if(o.isBone){bones.push(o);rest.push([o,o.quaternion.clone()]);}if(o.isSkinnedMesh)skins.push(o);});const hand=mapNativeHand(bones,'R');
// Put the right arm away from the torso for inspection. World direction is derived from both shoulders.
const opposite=bones.find(b=>b.name==='UpperArmL');if(!opposite)throw Error('Missing opposite shoulder');
const outward=pos(hand.upper).sub(pos(opposite));outward.y=0;outward.normalize();if(outward.lengthSq()<.5)throw Error('Degenerate shoulder axis');
function aimBone(b,child,target){model.updateMatrixWorld(true);const current=pos(child).sub(pos(b)).normalize();const delta=Q().setFromUnitVectors(current,target.clone().normalize());const desired=delta.multiply(rot(b));b.quaternion.copy(rot(b.parent).invert().multiply(desired));model.updateMatrixWorld(true);}
const other=mapNativeHand(bones,'L');
function parkArms(){for(const [h,side] of [[hand,outward],[other,outward.clone().negate()]]){
 aimBone(h.upper,h.forearm,side.clone().multiplyScalar(.75).add(V(0,-1,.12)));
 aimBone(h.forearm,h.palms[1],side.clone().multiplyScalar(.45).add(V(0,-.35,.75)));
}}
parkArms();
const bodyParts=[];model.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position){const tint=old=>{const c=old.clone();if(c.color)c.color.lerp(new T.Color(index?0xffa54b:0x2987bd),.26);return c;};m.material=Array.isArray(m.material)?m.material.map(tint):tint(m.material);m.castShadow=true;m.receiveShadow=true;const g=m.geometry,n=g.attributes.position.count;bodyParts.push({m,points:Array.from({length:n},()=>V()),idx:g.index?.array||Array.from({length:n},(_,i)=>i),bounds:new T.Box3()});}});
function captureBody(){model.updateMatrixWorld(true);for(const m of skins)m.skeleton.update();for(const p of bodyParts){p.bounds.makeEmpty();for(let i=0;i<p.points.length;i++){p.m.getVertexPosition(i,p.points[i]);p.points[i].applyMatrix4(p.m.matrixWorld);p.bounds.expandByPoint(p.points[i]);}}}
captureBody();model.position.y-=Math.min(...bodyParts.map(p=>p.bounds.min.y));model.updateMatrixWorld(true);

const desc=(b,a)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
function setWorldQ(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));model.updateMatrixWorld(true);}
const nodes=[];model.traverse(n=>nodes.push(n));const legs=['L','R'].map(side=>{const upper=nodes.find(n=>n.name==='UpperLeg'+side),lower=nodes.find(n=>n.name==='LowerLeg'+side),foot=nodes.find(n=>n.name==='Foot'+side);if(!upper||!lower||!foot||!desc(lower,upper))throw Error('Incomplete native leg mapping '+side);const a=pos(upper),b=pos(lower),c=pos(foot);return {side,upper,lower,foot,a,b,c,upperQ:rot(upper),lowerQ:rot(lower),footQ:rot(foot),l1:a.distanceTo(b),l2:b.distanceTo(c),u:b.clone().sub(a).normalize(),v:c.clone().sub(b).normalize(),ankleLocal:lower.worldToLocal(c.clone()),independent:!desc(foot,lower)};});
const mapping=[];
function bind(name,id){
 const bone=nodes.find(n=>n.name===name);
 mapping.push({bone,id,restQ:rot(bone)});
}
bind('Body','pelvis');bind('Torso_1','torso');bind('Head','head');
for(const l of legs){
 const s=l.side,sign=s==='L'?1:-1,h=s==='L'?other:hand;
 aimBone(h.upper,h.forearm,V(sign*.43,-1,.02));
 aimBone(h.forearm,h.palms[1],V(sign*.44,-1,.75));
 for(const [n,id] of [['UpperLeg','thigh'],['LowerLeg','shin'],['Foot','foot'],['UpperArm','upperArm'],['LowerArm','forearm'],['Palm1','hand'],['Palm2','hand'],['Palm3','hand']])bind(n+s,id+s);
}
const root=mapping[0].bone,origin=pos(root);
const near=dir==='left'?'L':'R';const auditMesh=null;
let last=null,offset=V(),correction=V(),walk=null;return function(i,render=true){
 if(i>=RECOVERY_FRAMES){
 if(!walk)walk=createWalk({group,model,nodes,legs,bodyParts,captureBody,clip:gltf.animations.find(c=>c.name==='Walking')});
 const gait=walk(i-RECOVERY_FRAMES);camera.position.set(side*2.52+gait.travel[0],2.65,5.72+gait.travel[1]);camera.lookAt(side*.12+gait.travel[0],.96,gait.travel[1]);camera.updateMatrixWorld(true);const coords=mapping.map(({bone})=>pos(bone).toArray()),rotations=mapping.map(({bone})=>rot(bone).normalize().toArray()),gap=Math.max(...legs.map(l=>pos(l.foot).distanceTo(l.lower.localToWorld(l.ankleLocal.clone()))));
 const boxes=bodyParts.map(({m,bounds:b})=>[m.name,...b.min.toArray(),...b.max.toArray()]);return {i,stage:'walk',gait,floor:Math.min(...bodyParts.map(p=>p.bounds.min.y)),extent:Math.max(...bodyParts.flatMap(p=>p.points.map(pt=>{const v=pt.clone().project(camera);return Math.max(Math.abs(v.x),Math.abs(v.y));}))),gap,coords,rotations,boxes,offset:offset.toArray(),meshAudit:auditMesh?.(i,V())};
 }

 const frame=frames[i],f=frame.poses,pose=Object.fromEntries(f.map(p=>[p.id,Q().fromArray(p.q).normalize()]));
 // Compress shoulder excursion for the shorter torso and oversized head.
 // Symmetric exposure filter on the visual track only. The solver trace remains raw.
 if(i>46&&i<frames.length-2){
 for(const j of [-1,1,-2,2]){
 const k=Math.abs(j);
 frames[i+j].poses.forEach(({id,q})=>pose[id].slerp(Q().fromArray(q).normalize(),k===1?(j<0?.333:.25):(j<0?.111:.1)));
 }}
 
 for(const l of legs){
  const id='upperArm'+l.side;
  const target=pose.torso.clone().slerp(pose[id],l.side===near?.32:.79);
  if(dir==="right" && l.side==="L")target.premultiply(Q().setFromAxisAngle(V(0,0,1),.67*T.MathUtils.smoothstep(i,120,161)*(1-T.MathUtils.smoothstep(i/60-start,0,1.6))));
  const change=target.multiply(pose[id].clone().invert());
  for(const part of ['upperArm','forearm','hand'])pose[part+l.side].premultiply(change);
 }
 const t=i/60-start;
 group.position.set(0,0,0);group.updateMatrixWorld(true);
 for(const {bone,id,restQ} of mapping)setWorldQ(bone,pose[id].clone().multiply(restQ));
 for(const l of legs)l.foot.position.copy(l.foot.parent.worldToLocal(l.lower.localToWorld(l.ankleLocal.clone())));
 const p=f[0].p;
 group.position.set(p[0]*1.18-origin.x,0,p[2]*1.18-origin.z);
 group.updateMatrixWorld(true);
 captureBody();
 const low=bodyParts.reduce((a,b)=>a.bounds.min.y<b.bounds.min.y?a:b);
 const delta=-low.bounds.min.y;
 group.position.y=delta;
 group.updateMatrixWorld(true);
 captureBody();
 // Match the hand to the planted foot during double support.
 // Solve the elbow on the intersection circle of the two bone-length spheres.
 if(last && i===last.i+1){
  const drift=prefix=>{
   const d=V();let count=0;
   for(const [k,m] of bodyParts.entries())if(m.m.name.startsWith(prefix+near)){
    for(const [j,v] of m.points.entries()){
     const prev=last.points[k][j];
     if(Math.max(v.y,prev.y)<=.003){d.add(prev).sub(v);count++}
    }
   }
   return count?d.divideScalar(count):null;
  };
  const footD=drift('Foot'),handD=drift('Hand');
  if(footD&&handD)correction.copy(handD).sub(footD).setY(0);
  else correction.multiplyScalar(.88);
  if(correction.length()>1e-6){
   const arm=near==='L'?other:hand;
   const a=pos(arm.upper),b=pos(arm.forearm),c=pos(arm.palms[1]),goal=c.clone().add(correction);
   const ab=a.distanceTo(b),bc=b.distanceTo(c),d=goal.distanceTo(a);
   if(d>Math.abs(ab-bc)&&d<ab+bc){
    const axis=goal.clone().sub(a).normalize(),x=(ab*ab-bc*bc+d*d)/(2*d);
    const pole=b.clone().sub(a);pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const elbow=a.clone().addScaledVector(axis,x).addScaledVector(pole,Math.sqrt(Math.max(0,ab*ab-x*x)));
    const palms=arm.palms.map(rot);
    aimBone(arm.upper,arm.forearm,elbow.clone().sub(a));
    aimBone(arm.forearm,arm.palms[1],goal.sub(elbow));
    arm.palms.forEach((bone,k)=>setWorldQ(bone,palms[k]));
    captureBody();
    group.position.y-=Math.min(...bodyParts.map(m=>m.bounds.min.y));
    group.updateMatrixWorld(true);captureBody();
   }
  }
 }
 // Estimate the planted surface motion from the same vertices on consecutive frames.
 if(last && i===last.i+1){
 let total=0,dx=0,dz=0;
 for(let k=0;k<bodyParts.length;k++){
 const m=bodyParts[k];if(m.bounds.min.y>.006)continue;
 for(let j=0;j<m.points.length;j++){
 const v=m.points[j],prev=last.points[k][j];
 const w=Math.max(v.y,prev.y)<=.003?1:0;
 dx+=(prev.x-v.x)*w;dz+=(prev.z-v.z)*w;total+=w;
 }}
 if(total>0){offset.x+=dx/total;offset.z+=dz/total}
 }
 last={i,points:bodyParts.map(m=>m.points.map(v=>v.clone()))};
 if(shifts)offset.copy(shifts[i]);group.position.add(offset);group.updateMatrixWorld(true);
 const floor=Math.min(...bodyParts.map(m=>m.bounds.min.y));
 const feet=legs.map(l=>pos(l.foot).toArray());const rotations=mapping.map(({bone})=>rot(bone).normalize().toArray());const points=mapping.map(({bone})=>pos(bone)),coords=points.map(p=>p.toArray());
 const gap=Math.max(...legs.map(l=>pos(l.foot).distanceTo(l.lower.localToWorld(l.ankleLocal.clone()))));
 let extent=0;
 camera.updateMatrixWorld();
 const tmp=V();
 for(const m of bodyParts)for(const pt of m.points){
 tmp.copy(pt).add(offset).project(camera);
 extent=Math.max(extent,Math.abs(tmp.x),Math.abs(tmp.y));
 }
 const boxes=bodyParts.map(({m,bounds:b})=>[m.name,...b.min.clone().add(offset).toArray(),...b.max.clone().add(offset).toArray()]);
 
 return {i,t,stage:t>0?'recovery':frame.stage,floor,extent,rotations,boxes,feet,delta,gap,support:low.m.name,coords,offset:offset.toArray(),meshAudit:auditMesh?.(i,offset),};
}
}

const firstPass=makeActor(0);const shifts=frames.slice(0,RECOVERY_FRAMES).map((_,i)=>V().fromArray(firstPass(i,false).offset));scene.remove(scene.children.filter(n=>n.isGroup)[0]);
const draw=makeActor(0,shifts);const targetGroup=scene.children.find(n=>n.isGroup);draw(0,false);const pusher=makePusher({template,clips:gltf.animations,scene,bounds,height,dir}),contactGoal=pusher.targetOnTorso(targetGroup);

const output=process.argv[4]||'production-v333/frames';fs.mkdirSync(output,{recursive:true});
const env=buildEnvironment(T,scene,layout);env.root.updateMatrixWorld(true);
const pack=m=>{const g=m.geometry;return {name:m.name,idx:Array.from(g.index?.array??Array.from({length:g.attributes.position.count},(_,i)=>i)),color:m.material.color.toArray(),flat:m.material.isMeshBasicMaterial===true,count:g.attributes.position.count};};
function cpuProxy(m){
 const role=m.userData.environmentRole||'prop';let g=m.geometry;
 if(role==='prop'){
  g.computeBoundingBox();const bb=g.boundingBox,size=bb.getSize(V()),center=bb.getCenter(V());
  const proxy=new T.BoxGeometry(size.x,size.y,size.z,2,2,2),p=proxy.attributes.position,r=Math.min(.035,size.x*.08,size.y*.08,size.z*.08),core=[size.x/2-r,size.y/2-r,size.z/2-r],v=V(),a=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);a.set(Math.max(-core[0],Math.min(core[0],v.x)),Math.max(-core[1],Math.min(core[1],v.y)),Math.max(-core[2],Math.min(core[2],v.z)));v.sub(a).normalize().multiplyScalar(r).add(a).add(center);p.setXYZ(i,v.x,v.y,v.z);}proxy.computeVertexNormals();g=proxy;
 }
 const data={...pack({...m,geometry:g}),vertices:Array.from({length:g.attributes.position.count},(_,i)=>V().fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld).toArray())};if(g!==m.geometry)g.dispose();return data;
}
const envMeshes=env.root.children.filter(m=>m.isMesh).map(cpuProxy);
const rigs=[bindStyledDepthRig(targetGroup,0),bindStyledDepthRig(pusher.group,1)];for(const r of rigs)scene.add(r.root);
let partCounter=0;const parts=rigs.flatMap((r,actor)=>r.root.children.map(m=>({m,actor,partIndex:partCounter++,...pack(m)})));const count=parts.reduce((s,p)=>s+p.count,0),out=fs.openSync(output+'/vertices.bin','w'),phases=[];let maxExtent=0,nonfinite=0;
for(let i=0;i<APPROACH_FRAMES+TOTAL_FRAMES;i++){
 const j=i-APPROACH_FRAMES;let d=null;if(j>=0)d=draw(j,false);if(i<=APPROACH_FRAMES+60)pusher.step(i,contactGoal);
 if(i%2)continue;
 const f=samplePlan(plan,i/60);camera.position.fromArray(f.camera.position);camera.lookAt(...f.camera.target);camera.updateMatrixWorld(true);
 const visible=new Set(f.visible);targetGroup.visible=visible.has('recipient');pusher.group.visible=visible.has('pusher');
 rigs[0].update(camera,i>=120&&i<270?'surprised':i>=600?'happy':'neutral');rigs[1].update(camera,'neutral');
 const data=new Float32Array(count*3);let k=0;scene.updateMatrixWorld(true);
 for(const {m,count} of parts){for(let a=0;a<count;a++){const p=V().fromBufferAttribute(m.geometry.attributes.position,a).applyMatrix4(m.matrixWorld);if(!p.toArray().every(Number.isFinite))nonfinite++;const proj=p.clone().project(camera);if(m.parent.visible)maxExtent=Math.max(maxExtent,Math.abs(proj.x),Math.abs(proj.y));data[k++]=p.x;data[k++]=p.y;data[k++]=p.z;}}
 fs.writeSync(out,Buffer.from(data.buffer));const actorVisible=new Set(f.visible);const visibleParts=parts.filter(({m,actor})=>m.visible&&actorVisible.has(actor===0?'recipient':'pusher')).map(p=>p.partIndex);phases.push({...f,i,visibleParts,phase:j<0?'approach':j<=base?'fall':j<RECOVERY_FRAMES?'recovery':'walk'});
 if(i%120===0)console.error('exported',i);
}
fs.closeSync(out);fs.writeFileSync(output+'/meta.json',JSON.stringify({id,source,base,impact:contact.impulse,clip:composition.clip,frames:phases,parts:parts.map(({m,...r})=>r),count,envMeshes,background:layout.background,fps:30,fov:38,maxExtent,nonfinite,scope:'Original V3.27 native motion + V3.30 environment solver + V3.35 bespoke 2D body rig with per-piece depth and per-frame part visibility. One case, draft caption timestamps; no audio.'}));console.log(JSON.stringify({frames:phases.length,maxExtent,nonfinite,source,case:id,exactHandoff}));
