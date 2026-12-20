import {makePusher,APPROACH_FRAMES} from './pusher.mjs';
import {crossActor,handTorsoGap} from './two-mesh.mjs';
import {composeContactScene} from '../production-v326/scene.mjs';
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
const planned=composeContactScene({dir,mu,library});if(!planned.composition)throw Error('Scene gate failed');const {contact,source,rejected,composition}=planned,{frames:fall,...physics}=planned.physics;const base=composition.base,start=base/60,frames=composition.frames;
const exactHandoff=JSON.stringify(composition.rows[0].poses)===JSON.stringify(fall[base].poses.map(({id,p,q})=>({id,p,q})));if(!exactHandoff)throw Error('Handoff mismatch');
const length=TOTAL_FRAMES,scene=new T.Scene();
const camera=new T.PerspectiveCamera(34,16/9,.05,60),side=dir==='left'?1:-1;camera.position.set(side*2.52,2.65,5.72);camera.lookAt(side*.12,.96,0);camera.updateMatrixWorld(true);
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
const near=dir==='left'?'L':'R';const auditMesh=!process.env.CROSS_ONLY&&shifts?createMeshAudit(bodyParts,mapping):null;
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
const draw=makeActor(0,shifts);const targetGroup=scene.children.find(n=>n.isGroup);draw(0,false);const pusher=makePusher({template,clips:gltf.animations,scene,bounds,height,dir}),contactGoal=pusher.targetOnTorso(targetGroup);if(process.env.BOXES){const a=[];targetGroup.traverse(m=>{if(m.isMesh){if(m.isSkinnedMesh)m.skeleton.update();let b=new T.Box3();for(let j=0;j<m.geometry.attributes.position.count;j++)b.expandByPoint(m.getVertexPosition(j,V()).applyMatrix4(m.matrixWorld));a.push([m.name,b.min.toArray(),b.max.toArray()]);}});console.log(JSON.stringify(a));process.exit(0);}const approachChecks=[];for(let i=0;i<=APPROACH_FRAMES;i++){const f=pusher.step(i,contactGoal);approachChecks.push({...f,crossings:crossActor(pusher.model,targetGroup),...(i===APPROACH_FRAMES?{surfaceGap:handTorsoGap(pusher.model,targetGroup,dir==='left'?'R':'L')}: {})});}if(process.env.APPROACH_ONLY){console.log(JSON.stringify({id,approachChecks}));process.exit(0);}const sceneCross=[];if(process.env.CROSS_ONLY){let samples=0;for(let i=0;i<length;i++){draw(i,false);if(i<=60)pusher.step(APPROACH_FRAMES+i,contactGoal);if(i<=180||i%6===0){samples++;const crossings=crossActor(pusher.model,targetGroup);if(crossings.length)sceneCross.push({i,crossings});}}const result={id,source,approachChecks,sceneCross,samples,frames:length,pass:approachChecks.every(x=>!x.crossings.length)&&!sceneCross.length,scope:'Approach every frame; receiver sequence sampled every frame through 180 then every sixth frame. Cross-actor triangle edge crossings only, no containment, no receiver regression audit, no shared solver.'};fs.writeFileSync((process.env.QA_OUT||'.')+'/cross-'+id+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify({id,samples,pass:result.pass,sceneCross}));process.exit(result.pass?0:1);}let depth=0,gap=0,extent=0,slip=0,intersections=0,recoveryIntersections=0,v=0,w=0,accel=0,previous=null,previousV=null,maxDiff=0,maxRotationDiff=0;const pairs={};const baseline=null;
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));let first,last,walkSlip=0,walkIntersections=0,transitionJump=0,walkSpeed=0,walkSpeedFrame=null,handMin=Infinity,walkAngular=0,walkWorst=null;
for(let i=0;i<length;i++){
 const f=draw(i,false);if(i<=60)pusher.step(APPROACH_FRAMES+i,contactGoal);if(i<=180||i%6===0){const crossings=crossActor(pusher.model,targetGroup);if(crossings.length)sceneCross.push({i,crossings});}if(!i)first=f;last=f;
 if(![f.floor,f.gap,f.extent,...f.coords.flat(),...f.rotations.flat()].every(Number.isFinite))throw Error('nonfinite '+i);
 depth=Math.max(depth,-f.floor);gap=Math.max(gap,f.gap);extent=Math.max(extent,f.extent);slip=Math.max(slip,...Object.values(f.meshAudit.support).map(s=>s.slip));
 if(i>=RECOVERY_FRAMES){handMin=Math.min(handMin,...["handL","handR"].map(k=>f.meshAudit.support[k].clearance));const s=Math.max(...Object.values(f.meshAudit.support).map(s=>s.slip));if(s>walkSlip){walkSlip=s;walkWorst={i,support:f.meshAudit.support};}if(f.meshAudit.intersections.length)walkIntersections++;if(i===RECOVERY_FRAMES)transitionJump=Math.max(...f.coords.map((a,k)=>dist(a,previous.coords[k])));}
 if(f.meshAudit.intersections.length){intersections++;if(i>base&&i<RECOVERY_FRAMES)recoveryIntersections++;for(const a of f.meshAudit.intersections){const key=a.bones.join('/');pairs[key]=(pairs[key]??0)+1;}}
 if(previous){const vs=f.coords.map((a,k)=>a.map((x,j)=>(x-previous.coords[k][j])*60));v=Math.max(v,...vs.map(a=>Math.hypot(...a)));w=Math.max(w,...f.rotations.map((q,k)=>120*Math.acos(Math.min(1,Math.abs(q.reduce((s,x,j)=>s+x*previous.rotations[k][j],0))))));if(i>=RECOVERY_FRAMES){const peak=Math.max(...vs.map(a=>Math.hypot(...a)));if(peak>walkSpeed){walkSpeed=peak;walkSpeedFrame={i,part:vs.findIndex(a=>Math.hypot(...a)===peak),gait:f.gait};}walkAngular=Math.max(walkAngular,...f.rotations.map((q,k)=>120*Math.acos(Math.min(1,Math.abs(q.reduce((s,x,j)=>s+x*previous.rotations[k][j],0))))));}if(previousV)accel=Math.max(accel,...vs.map((a,k)=>dist(a,previousV[k])*60));previousV=vs;}
 if(baseline){maxDiff=Math.max(maxDiff,...f.coords.map((a,k)=>dist(a,baseline[i].coords[k])));maxRotationDiff=Math.max(maxRotationDiff,...f.rotations.map((a,k)=>Math.min(dist(a,baseline[i].rotations[k]),dist(a,baseline[i].rotations[k].map(x=>-x)))));}
 previous=f;
}
const stance=Math.max(...[first,last].flatMap(f=>['L','R'].map(s=>Math.abs(Math.min(...f.boxes.filter(b=>b[0].startsWith('Foot'+s)).map(b=>b[2]))))));
const gates={handsClear:handMin>.003,walkDistance:last.gait.displacement>=.6,transition:transitionJump<=.025,floor:depth<=.003,joint:gap<=.003,framing:extent<1,slip:slip<=.003,surface:intersections===0,speed:v<=6,angular:w<=20,stance:stance<=.003};const result={id,mode,source,rejected,approachChecks,sceneCross,twoMeshSurfacePass:approachChecks.every(f=>!f.crossings.length)&&!sceneCross.length,physicsPass:physics.pass,geometryPass:physics.physicsPass,impactImpulse:contact.impulse,energyGain:physics.energyGain,physicsSteps:physics.steps,exactHandoff,clip:composition.clip,frames:length,walkSlip,walkIntersections,transitionJump,walkSpeed,walkSpeedFrame,walkAngular,handMin,walkWorst,walkDistance:last.gait.displacement,travel:last.gait.travel,depth,gap,extent,slip,intersections,recoveryIntersections,pairs,v,w,accel,stance,maxDiff,maxRotationDiff,gates,pass:Object.values(gates).every(Boolean),scope:'CPU GLB native vertex audit, contact-triggered fall (measured impulse or explicitly labeled calibrated fallback) + recovery then native Walking at 60 Hz; no second full mesh in this audit; camera follows walking. Adjacent groups excluded; no exhaustive containment or inter-frame tests; no rendered visual.'};
fs.writeFileSync((process.env.QA_OUT||'.')+'/two-actor-'+id+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!result.pass||!result.twoMeshSurfacePass)process.exitCode=1;
