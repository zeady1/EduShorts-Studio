import {buildEnvironment,environmentLayout,importPropGLB} from './environment-v330/style.mjs';
import {makePusher,APPROACH_FRAMES} from './production-v327/pusher.mjs';
import {composeEnvironmentScene} from './environment-v330/scene.mjs';
import {createWalk,TOTAL_FRAMES,RECOVERY_FRAMES} from './production-v324/walk.mjs';
import {makeClip,composeProduction} from './production-v322/recovery.mjs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mapNativeHand} from './adapter-math.mjs';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createMeshAudit} from './mesh-audit.mjs';
window.addEventListener('error',e=>window.sceneFailure=e.message);window.addEventListener('unhandledrejection',e=>window.sceneFailure=String(e.reason));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
const q=new URLSearchParams(location.search),mode='left',W=+(q.get('w')||540),H=+(q.get('h')||Math.round(W*9/16));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.toneMappingExposure=.73;renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x1b2638);const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.06).texture;room.dispose();pmrem.dispose();
scene.environmentIntensity=.45;scene.add(new T.HemisphereLight(0xe9f5ff,0x6e6259,1.1));for(const [x,y,z,intensity] of [[3,5,4,2.1],[-4,1,-3,2]]){const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);if(x===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});l.shadow.normalBias=.02;}scene.add(l);}
const gltf=await new GLTFLoader().loadAsync('/assets/RobotExpressive.glb');const template=gltf.scene;template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),height=bounds.max.y-bounds.min.y;if(!(height>0))throw Error('Invalid model bounds');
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
const near=dir==='left'?'L':'R';const auditMesh=shifts&&createMeshAudit(bodyParts,mapping);
let last=null,offset=V(),correction=V(),walk=null,cameraStart=null;return function(i,render=true){
 if(i>=RECOVERY_FRAMES){
 if(!walk){walk=createWalk({group,model,nodes,legs,bodyParts,captureBody,clip:gltf.animations.find(c=>c.name==='Walking')});cameraStart=camera.position.clone();}
 const gait=walk(i-RECOVERY_FRAMES);const [dx,dz]=gait.travel;camera.position.copy(cameraStart).add(V(dx,0,dz));camera.updateMatrixWorld(true);
 if(render)renderer.render(scene,camera);return {i,stage:'walk',gait,jpeg:render&&renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]};
 }
 camera.position.set(side*2.52,2.65,5.72);camera.lookAt(side*.12,.96,0);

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
 if(render)renderer.render(scene,camera);
 return {i,t,stage:t>0?'recovery':frame.stage,floor,extent,rotations,boxes,feet,delta,gap,support:low.m.name,coords,offset:offset.toArray(),meshAudit:auditMesh?.(i,offset),jpeg:render&&renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]};
}
}
const dir=q.get('dir')||'left',mu=Number(q.get('mu')||.8);
if(!['left','right'].includes(dir)||![.6,.8,1.05].includes(mu))throw Error('Unsupported case');
const ids=['left','right'].flatMap(s=>[.6,.8,1.05].map(m=>s+m));
const library=await Promise.all(ids.map(async id=>{const [fall,trial]=await Promise.all([fetch('/'+id+'.json').then(r=>r.json()),fetch('/trial-'+id+'.json').then(r=>r.json())]);return makeClip(id,fall,trial);}));
const loading=document.createElement('div');loading.style.cssText='padding:12px;color:white;font:15px system-ui';document.body.append(loading);loading.textContent='Calculating contact, fall and recovery…';await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const layout=environmentLayout(q.get('env')||'room');const plan=composeEnvironmentScene({dir,mu,library,layout,allowCinematicFallback:true});if(!plan.composition)throw Error(plan.reason||'Scene rejected');
const {frames,base,clip,mode:recoveryMode}=plan.composition,start=base/60;loading.remove();
const camera=new T.PerspectiveCamera(38,W/H,.05,60),side=dir==='left'?1:-1;
const environment=buildEnvironment(T,scene,layout);
// Optional local static model replacement of a reserved proxy.
if(q.has('asset')||q.has('proxy')){if(!q.has('asset')||!q.has('proxy'))throw Error('Specify both asset and proxy');await importPropGLB(T,new GLTFLoader(),environment,q.get('proxy'),q.get('asset'));}

const firstPass=makeActor(0),firstGroup=scene.children.find(n=>n.isGroup),shifts=frames.slice(0,480).map((_,i)=>V().fromArray(firstPass(i,false).offset));scene.remove(firstGroup);
const total=APPROACH_FRAMES+TOTAL_FRAMES;let target,pusher,goal,drawTarget,lastShown=-1;
function reset(){if(target)scene.remove(target);if(pusher)scene.remove(pusher.group);drawTarget=makeActor(0,shifts);target=scene.children.find(n=>n.isGroup);drawTarget(0,false);pusher=makePusher({template,clips:gltf.animations,scene,bounds,height,dir});goal=pusher.targetOnTorso(target);lastShown=-1;}
function drawFrame(i,render=true){let data=null;const j=i-APPROACH_FRAMES;if(j>=0)data=drawTarget(j,false);pusher.step(Math.min(i,APPROACH_FRAMES+60),goal);if(j<0){camera.position.set(-side*2.1,3.1,7.2);camera.lookAt(-side*.95,1.1,0);}else if(j<RECOVERY_FRAMES){camera.position.set(-side*.8,3,7.3);camera.lookAt(-side*.25,1,0);}else{const [dx,dz]=data.gait.travel;camera.position.set(side*1.6+dx,2.9,6.8+dz);camera.lookAt(dx,1,dz);}camera.updateMatrixWorld(true);if(render){window.eduShortsStoryCamera?.apply({i,camera,target,pusher,environment});renderer.render(scene,camera);}lastShown=i;return {i,phase:j<0?'approach':j<=base?'contact-triggered fall':j<RECOVERY_FRAMES?'hybrid recovery':'walk',source:plan.source,jpeg:render&&renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]};}
window.draw=(i,render=true)=>{if(i!==lastShown+1){reset();for(let k=0;k<i;k++)drawFrame(k,false);}return drawFrame(i,render);};reset();window.previewReady=true;window.recoveryInfo={clip,recoveryMode,source:plan.source,rejected:plan.rejected,impact:plan.contact.impulse,environment:plan.environment,frames:total,scope:'V3.30: static environment colliders in receiver fall solver; hybrid recovery/walk not physical'};
const controls=document.createElement('div');controls.style.cssText='padding:12px;color:#eee;background:#1b2638;font:15px system-ui;display:flex;gap:12px;align-items:center;flex-wrap:wrap';const play=document.createElement('button'),scrub=document.createElement('input'),status=document.createElement('span');play.textContent='Play / Pause';scrub.type='range';scrub.min=0;scrub.max=total-1;scrub.value=0;scrub.style.width='min(45vw,450px)';controls.append(play,scrub,status);document.body.append(controls);let playing=false,frame=0,previous=0;function show(i){const f=window.draw(i,true);scrub.value=i;status.textContent=`${(i/60).toFixed(2)} s | ${f.phase} | ${plan.source}`;}play.onclick=()=>{playing=!playing;if(playing){if(frame>=total-1)frame=0;previous=0;requestAnimationFrame(tick);}};scrub.oninput=()=>{playing=false;frame=Number(scrub.value);show(frame);frame=Math.min(total-1,frame+1);};function tick(now){if(!playing)return;if(!previous||now-previous>=1000/60){previous=now;show(frame);if(frame===total-1){playing=false;return;}frame++;}requestAnimationFrame(tick);}show(0);
