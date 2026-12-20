const bundled = process.env.EDUSHORTS_BUNDLED === '1';
const {default:R} = await import(bundled ? './.vite-v319/deps/@dimforge_rapier3d-compat.js' : '@dimforge/rapier3d-compat');
import {writeFile} from 'node:fs/promises';
import {cornerPoints,rotate,parts,joints,RELEASE,DURATION,LIMITS,animatedPose,jump,anchorGap,lowest,norm,sub} from './ragdoll-spec-v318.mjs';
import {FRICTIONS,DIRECTIONS,MOTION_LIMITS,damping,inspect,commonPass,configure} from './ragdoll-calibration-v3181.mjs';
import {stepFor,releaseAt,passiveImpulse} from './ragdoll-microstep-v3182.mjs';
import {motorSettings} from './ragdoll-contact-v3183.mjs';
import {configureHard,tensorError} from './ragdoll-contact-v3184.mjs';
import {physicalSpecs,memberPose,centerPose,roundedLowest,groundDesc,shapeDesc} from './ragdoll-topology-v3185.mjs';
import {releaseTargets,energy} from './ragdoll-release-v3186.mjs';
import {relativeRotation,PROFILES,DIAGNOSTICS,distal,distalTorque,angleAudit,eligible,ANGLE_TOL,ENERGY_GAIN} from './ragdoll-anatomy-v3187.mjs';
const {Quaternion}=await import(bundled?'./.vite-v319/deps/three.js':'three');
import {trackingError} from './integration-v320/reference.mjs';
import {createMocapReference} from './integration-v320m/mocap.mjs';
import {distribute,rootTarget,readLoads,chains} from './integration-v320b/support.mjs';
const gain=0;
const cap=Number(process.argv[4]??650);
const unload=Number(process.argv[5]??0);if(!Number.isFinite(unload)||unload<0||unload>1)throw Error("invalid unload");
if(!Number.isFinite(cap)||cap<=0)throw Error('bad cap');
const rate=Number(process.argv[3]??1);
if(!Number.isFinite(rate)||rate<=0||rate>2)throw Error('Invalid reference playback rate');
if(!Number.isFinite(gain)||gain<0||gain>1)throw Error('assist scale must be in [0,1]');
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
const neutral=new Quaternion();
function drive(t,last,start,bodies,metrics,DT,support){
 const initial=new Quaternion().fromArray(start.get('pelvis').q);
 const root=bodies.get('torso'),pelvis=last[0];
 const blend=smooth((t-.25)/2.65);
 const assist=1-smooth((t-3.2)/.9);
 const target=initial.slerp(neutral,blend).toArray();
 const error=rotate(pelvis.q,relativeRotation(pelvis.q,target));
 const before=arr(root.angvel());
 const imp=error.map((e,k)=>DT*assist*gain*(3500*e-320*pelvis.w[k]));
 root.applyTorqueImpulse(vec(imp),true);
 const after=arr(root.angvel());
 metrics.impulseAssistJ+=imp.reduce((s,v,k)=>s+v*(before[k]+after[k])/2,0);
 return imp; //(metrics.peakNm,norm(imp)/DT);
}

await R.init();
const vec=([x,y,z])=>({x,y,z}),quat=([x,y,z,w])=>({x,y,z,w}),arr=v=>[v.x,v.y,v.z],qa=q=>[q.x,q.y,q.z,q.w];
function run(direction,friction,profile){const DT=stepFor(profile);let world=new R.World({x:0,y:-9.81,z:0});world.timestep=DT;const bodies=new Map(),rows=[],failures=[];let release=null,hold=null,stableSteps=0,stage='animation',maxFloorDepth=0,maxJointGap=0,maxSpeed=0,maxAngular=0,contact=false,minTorso=Infinity;const first=animatedPose(0,direction); const specs=physicalSpecs(profile.compound), owner=new Map(specs.flatMap(s=>s.members.map(m=>[m.id,s]))), logicalJoints=joints.filter(j=>owner.get(j.a)!==owner.get(j.b)); let maxActualDepth=0,releaseEnergy=null,peakEnergy=null,maxAngleError=0,angleWorst=null,firstEnergySpike=null,energyPeakContacts=null,firstDepthContacts=null,energyFailedSteps=0,angleFailedSteps=0;
try{
 let solver={...configureHard(world,profile),dt:DT,substeps:profile.substeps,hard:profile.hard,soft:profile.soft,fresh:profile.fresh,nativeMass:profile.nativeMass};
 const worst={},counts={},groundImpulse={count:0,total:0,max:0};const motors=[];let motionFailedSteps=0;let massAudit=null;
 const physical=new Map(),colliders=new Map();
 function contactSnapshot(){const pairs=[];const seen=new Set();for(const [id,c] of colliders){world.contactPairsWith(c,other=>{const otherId=[...colliders].find(([,v])=>v.handle===other.handle)?.[0]||'unknown';const key=[id,otherId].sort().join('/');if(seen.has(key))return;seen.add(key);world.contactPair(c,other,(m)=>{let deepest=0,impulse=0;for(let i=0;i<m.numContacts();i++){deepest=Math.max(deepest,-m.contactDist(i));impulse+=Math.abs(m.contactImpulse(i));}if(m.numContacts()>0||m.numSolverContacts()>0)pairs.push({pair:key,depth:deepest,normalImpulse:impulse,contacts:m.numContacts(),solverContacts:m.numSolverContacts()});});});}return pairs.sort((a,b)=>b.normalImpulse-a.normalImpulse);}
 function sampleContacts(){try{return {pairs:contactSnapshot()};}catch(e){return {error:String(e)};}}
 function buildRig(poses,dynamic){colliders.clear();colliders.set("ground",world.createCollider(R.ColliderDesc.cuboid(6,.25,6).setTranslation(0,-.25,0).setFriction(friction).setCollisionGroups(0x00010002)));physical.clear();bodies.clear();
 for(const spec of specs){const m=spec.members[0],pose=centerPose(poses.find(p=>p.id===m.id),m,spec);const desc=(dynamic?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(...pose.p).setRotation(quat(pose.q)).setCcdEnabled(profile.hard).setSoftCcdPrediction(profile.soft).setLinearDamping(profile.drag??.35).setAngularDamping(damping(spec,profile));if(!profile.nativeMass)desc.setAdditionalMassProperties(spec.mass,vec([0,0,0]),vec(spec.inertia),quat([0,0,0,1]));const b=world.createRigidBody(desc);physical.set(spec.id,b);for(const member of spec.members){colliders.set(member.id,world.createCollider(shapeDesc(R,member,profile.round).setTranslation(...sub(member.p,spec.p)).setMass(profile.nativeMass?member.mass:0).setFriction(friction).setRestitution(0).setCollisionGroups(profile.self?0x00020003:0x00020001),b));bodies.set(member.id,b);}if(dynamic){b.recomputeMassPropertiesFromColliders();b.setLinvel(vec(pose.v),true);b.setAngvel(vec(pose.w),true);}}
 for(const j of logicalJoints){const a=owner.get(j.a),b=owner.get(j.b),aa=vec(sub(j.anchor,a.p)),ab=vec(sub(j.anchor,b.p));const data=j.kind==='fixed'?R.JointData.fixed(aa,quat([0,0,0,1]),ab,quat([0,0,0,1])):j.kind==='hinge'&&!(profile.anatomy&&distal(j))?R.JointData.revolute(aa,ab,vec(j.axis)):R.JointData.spherical(aa,ab);const joint=world.createImpulseJoint(data,bodies.get(j.a),bodies.get(j.b),true);joint.setContactsEnabled(false);if(j.kind==='hinge'&&profile.limits&&!(profile.anatomy&&distal(j))){joint.setLimits(...j.limits);joint.configureMotorModel(R.MotorModel.ForceBased);joint.configureMotorVelocity(0,profile.visc);}}}
const initial=tracks.find(f=>f.stage==="settled-hold");const refRows=JSON.parse(fs.readFileSync(`trial-${direction}${friction}.json`)).rows;const reference=createMocapReference(initial,direction);buildRig(initial.poses,true);
 const capturePhysical=()=>specs.map(s=>{const b=physical.get(s.id);return {id:s.id,p:arr(b.translation()),q:qa(b.rotation()),v:arr(b.linvel()),w:arr(b.angvel())};});
 const capture=()=>{const pp=new Map(capturePhysical().map(p=>[p.id,p]));return parts.map(m=>memberPose(pp.get(owner.get(m.id).id),m,owner.get(m.id)));};
 const metrics={impulseAssistJ:0,actualJ:0,assistJ:0,peakNm:0,workJ:0,positiveJ:0,peakAcceleration:0,depth:0,gap:0,speed:0,angular:0,angleError:0};
 let last=capture();
 const inertia=specs.map(s=>s.inertia),E0=energy(last,inertia).total;
 let stableSteps=0,handoff=null;let loadFilter={};const supportStats={loadedSteps:0,peakLoad:0,peakInternalNm:0,maxPairResidual:0,internalWorkJ:0,peakHeight:initial.poses[0].p[1]};const start=new Map(last.map(p=>[p.id,p]));
 for(let i=1;i<=Math.round((8-initial.t)/DT);i++){
 const t=i*DT;const supplement={};
 for(const part of parts){
 const b=bodies.get(part.id),p=arr(b.translation()),q=qa(b.rotation());
 if(p[1]>norm(part.half)+.002)continue;
 const pts=cornerPoints(part.half).map(pt=>rotate(q,pt).map((x,k)=>x+p[k])).filter(v=>v[1]<0);
 for(const v of pts){
 const u=b.velocityAtPoint(vec(v)).y;
 const force=Math.max(0,-profile.K*v[1]-Math.sqrt(profile.K*part.mass)*u)*Math.min(1,(-v[1]/.001)**2);
 b.applyImpulseAtPoint({x:0,y:force*DT,z:0},vec(v),true);supplement[part.id]=(supplement[part.id]??0)+force;
 }}
 const targets=reference.sample(t*rate);const torques=[];const map=new Map(last.map(p=>[p.id,p]));
 const support=last.filter((p,k)=>/^(hand|foot)/.test(p.id)&&lowest(parts[k],p)<=.003);
 const com=last.reduce((s,p,k)=>s+p.p[2]*parts[k].mass,0)/parts.reduce((s,p)=>s+p.mass,0);
 const balance=support.length?com-support.reduce((s,p)=>s+p.p[2],0)/support.length:0;
 const assistImpulse=[0,0,0];
 const loads=readLoads(world,colliders,DT,supplement);
 for(const c of chains)loadFilter[c.end]=(loadFilter[c.end]??0)*.97+loads[c.end]*.03;
 const refIndex=Math.max(0,Math.min(refRows.length-1,Math.round(t*rate*60)-1));
 const targetQ=targets.get("pelvis");
 const allocation=distribute(rootTarget(last[0],targetQ,3500,320),loadFilter,cap);
 supportStats.peakLoad=Math.max(supportStats.peakLoad,...Object.values(loadFilter));if(allocation.length)supportStats.loadedSteps++;
 supportStats.peakInternalNm=Math.max(supportStats.peakInternalNm,allocation.reduce((s,a)=>s+norm(a.rootTorque),0));
 for(const a of allocation){const A=bodies.get(a.parent),B=bodies.get(a.child);const before=sub(arr(B.angvel()),arr(A.angvel()));const impulse=a.rootTorque.map(v=>-v*DT);const opposite=impulse.map(v=>-v);A.applyTorqueImpulse(vec(opposite),true);B.applyTorqueImpulse(vec(impulse),true);const after=sub(arr(B.angvel()),arr(A.angvel()));const work=impulse.reduce((s,v,k)=>s+v*(before[k]+after[k])/2,0);metrics.workJ+=work;metrics.positiveJ+=Math.max(0,work);supportStats.internalWorkJ+=work;supportStats.maxPairResidual=Math.max(supportStats.maxPairResidual,norm(impulse.map((v,k)=>v+opposite[k])));torques.push({a:a.parent,b:a.child,impulse,rate:before});}
 metrics.peakNm=Math.max(metrics.peakNm,norm(assistImpulse)/DT);const u=Math.min(1,t/1.9),blend=u*u*(3-2*u);
 for(const j of joints){
  if(j.kind==='fixed')continue;
  const a=map.get(j.a),b=map.get(j.b),A=bodies.get(j.a),B=bodies.get(j.b);
  const init=relativeRotation(start.get(j.a).q,start.get(j.b).q);
  const leg=/thigh|shin|foot/.test(j.b),hip=j.b.startsWith('thigh');
  const tuck=Math.sin(Math.PI*Math.min(1,t/3.2))**2;
  const goal=hip?-.65*tuck-.1*balance*tuck:j.b.startsWith('shin')?.92*tuck:j.b.startsWith('foot')?-.32*tuck:j.b.startsWith('upperArm')?-.55*tuck:0;
  const error=trackingError(a.q,b.q,targets.get(j.b)).map((v,k)=>j.kind==='hinge'&&k?0:v);
  const vel=()=>sub(arr(B.angvel()),arr(A.angvel()));
  const before=vel(),rate=sub(b.w,a.w);
  const active=allocation.find(x=>x.child===j.b);const trackScale=active?1-unload*Math.min(1,(loadFilter[active.end]??0)/40):1;
  const impulse=rotate(a.q,error).map((e,k)=>-DT*trackScale*((leg?(hip?1800:800):j.b.startsWith('upperArm')?65:18)*e+(leg?(hip?65:7):1)*rate[k]));
  torques.push({a:j.a,b:j.b,impulse,rate}); A.applyTorqueImpulse(vec(impulse.map(v=>-v)),true);B.applyTorqueImpulse(vec(impulse),true);
  const after=vel(),work=impulse.reduce((s,v,k)=>s+v*(before[k]+after[k])/2,0);
  metrics.workJ+=work;metrics.positiveJ+=Math.max(0,work);
 }
 world.step();
 const poses=capture(); metrics.assistJ+=assistImpulse.reduce((s,v,k)=>s+v*(last[1].w[k]+poses[1].w[k])/2,0);const next=new Map(poses.map(p=>[p.id,p]));for(const {a,b,impulse,rate} of torques){const w=sub(next.get(b).w,next.get(a).w);metrics.actualJ+=impulse.reduce((s,v,k)=>s+v*(rate[k]+w[k])/2,0)}
 for(const [k,p] of poses.entries()){
  const acceleration=norm(sub(p.v,last[k].v))/DT;
  if(acceleration>metrics.peakAcceleration){metrics.peakAcceleration=acceleration;metrics.accelerationPeak={t,part:p.id,before:last[k].v,after:p.v,previousGroundGap:lowest(parts[k],last[k]),groundGap:lowest(parts[k],p),assistNm:norm(assistImpulse)/DT};}
  metrics.speed=Math.max(metrics.speed,norm(p.v));metrics.angular=Math.max(metrics.angular,norm(p.w));
  metrics.depth=Math.max(metrics.depth,-lowest(parts[k],p));
 }
 metrics.gap=Math.max(metrics.gap,...joints.map(j=>anchorGap(j,poses)));
 metrics.angleError=Math.max(metrics.angleError,angleAudit(poses,profile).value);
 const steady=t>=4.1 && poses[0].p[1]>.99 && poses.every(p=>norm(p.v)<=LIMITS.settledSpeed&&norm(p.w)<=LIMITS.settledAngular) && parts.every((p,k)=>!p.id.startsWith('foot')||Math.abs(lowest(p,poses[k]))<=LIMITS.floor);
 stableSteps=steady?stableSteps+1:0;
 if(!handoff && i%32===0 && stableSteps*DT>=LIMITS.settledTime)handoff={t,index:rows.length};
 supportStats.peakHeight=Math.max(supportStats.peakHeight,poses[0].p[1]);last=poses;
 if(i%32===0)rows.push({t,poses,support:support.map(p=>p.id),balance,workJ:metrics.workJ});
 }
 return {gain,rate,cap,unload,supportStats,reference: "CMU 140_03 retargeted, mirrored left, rate-limited reference",direction,friction,engine:R.version(),handoff,metrics,deltaJ:energy(last,inertia).total-E0,finalHeight:last[0].p[1],rows};
}finally{world.free()}}
import fs from 'node:fs';
const profile=JSON.parse(fs.readFileSync('qa.json')).profile;
let tracks;
for(const dir of DIRECTIONS)for(const mu of FRICTIONS){
 if(process.argv[2] && process.argv[2]!==dir+mu)continue; tracks=JSON.parse(fs.readFileSync(dir+mu+'.json'));
 const result=run(dir,mu,profile);
 await writeFile('integration-v320m/trial-cap'+cap+'-unload'+unload+'-'+dir+mu+'.json',JSON.stringify(result));
 console.log(dir,mu,result.finalHeight,result.handoff,result.metrics);
}



