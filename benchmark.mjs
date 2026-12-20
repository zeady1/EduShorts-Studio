import R from '@dimforge/rapier3d-compat';
import {writeFile} from 'node:fs/promises';
import {cornerPoints,rotate,parts,joints,RELEASE,DURATION,LIMITS,animatedPose,jump,anchorGap,lowest,norm,sub} from './ragdoll-spec-v318.mjs';
import {FRICTIONS,DIRECTIONS,MOTION_LIMITS,damping,inspect,commonPass,configure} from './ragdoll-calibration-v3181.mjs';
import {stepFor,releaseAt,passiveImpulse} from './ragdoll-microstep-v3182.mjs';
import {motorSettings} from './ragdoll-contact-v3183.mjs';
import {configureHard,tensorError} from './ragdoll-contact-v3184.mjs';
import {physicalSpecs,memberPose,centerPose,roundedLowest,groundDesc,shapeDesc} from './ragdoll-topology-v3185.mjs';
import {releaseTargets,energy} from './ragdoll-release-v3186.mjs';
import {relativeRotation,PROFILES,DIAGNOSTICS,distal,distalTorque,angleAudit,eligible,ANGLE_TOL,ENERGY_GAIN} from './ragdoll-anatomy-v3187.mjs';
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
 buildRig(first,false);
 const capturePhysical=()=>specs.map(s=>{const b=physical.get(s.id);return {id:s.id,p:arr(b.translation()),q:qa(b.rotation()),v:arr(b.linvel()),w:arr(b.angvel())};});
 const capture=()=>{const pp=new Map(capturePhysical().map(p=>[p.id,p]));return parts.map(m=>memberPose(pp.get(owner.get(m.id).id),m,owner.get(m.id)));};
 const physicalTargets=poses=>specs.map(s=>centerPose(poses.find(p=>p.id===s.members[0].id),s.members[0],s));
 const flag=(t,reason,value,part)=>{counts[reason]=(counts[reason]||0)+1;if(failures.length<40)failures.push({t,reason,value,part});};let failedSteps=0;
 for(let i=0;i<=Math.round(DURATION/DT);i++){
  const t=i*DT;
  if(i>0&&t<=RELEASE+1e-9){for(const p of physicalTargets(animatedPose(t,direction))){const b=physical.get(p.id);b.setNextKinematicTranslation(vec(p.p));b.setNextKinematicRotation(quat(p.q));}world.step();}
  else if(i>0){if(stage==='dynamic'){
 for(const part of parts){
 const b=bodies.get(part.id),p=arr(b.translation()),q=qa(b.rotation());
 if(p[1]>norm(part.half)+.002)continue;
 const pts=cornerPoints(part.half).map(pt=>rotate(q,pt).map((x,k)=>x+p[k])).filter(v=>v[1]<0);
 for(const v of pts){
 const u=b.velocityAtPoint(vec(v)).y;
 const force=Math.max(0,-profile.K*v[1]-Math.sqrt(profile.K*part.mass)*u)*Math.min(1,(-v[1]/.001)**2);
 b.applyImpulseAtPoint({x:0,y:force*DT,z:0},vec(v),true);
 }}
 for(const j of logicalJoints.filter(j=>j.kind==='ball')){
 const a=bodies.get(j.a),b=bodies.get(j.b),q=qa(a.rotation()),angle=relativeRotation(q,qa(b.rotation())),w=sub(arr(b.angvel()),arr(a.angvel())),leg=j.b.startsWith('thigh');
 const near=j.b.endsWith(direction==='left'?'L':'R');
 const ramp=Math.min(1,(t-RELEASE)/.48);
 angle[0]+=leg?profile.hip*ramp:(near?profile.arm:.65)*ramp;
 if(!leg)angle[1]+=(j.b.endsWith("L")?1:-1)*(near?profile.cross:0)*ramp;const tau=rotate(q,angle).map((x,k)=>-DT*(Math.max(0,Math.min(1,(2.6-t)/.7))*(leg?100:42)*x+(leg?13:5+profile.quad*norm(w))*w[k]));
 a.applyTorqueImpulse(vec(tau.map(x=>-x)),true);b.applyTorqueImpulse(vec(tau),true);
 }
 }if(stage==='dynamic'&&profile.anatomy){const map=new Map(capture().map(p=>[p.id,p]));for(const j of logicalJoints.filter(distal)){const tau=distalTorque(j,map.get(j.a),map.get(j.b),profile);bodies.get(j.a).applyTorqueImpulse(vec(tau.map(v=>-v*DT)),true);bodies.get(j.b).applyTorqueImpulse(vec(tau.map(v=>v*DT)),true);}}if(stage==='dynamic'&&profile.dampingScale){for(const j of logicalJoints){const a=bodies.get(j.a),b=bodies.get(j.b),imp=passiveImpulse(j,arr(a.angvel()),arr(b.angvel()),DT,profile.dampingScale);if(norm(imp)>1e-12){a.applyTorqueImpulse(vec(imp.map(v=>-v)),true);b.applyTorqueImpulse(vec(imp),true);}}}world.step();}
  if(stage==='animation'&&t>=RELEASE-1e-9){const before=capture(),target=releaseTargets(direction,DT),velocity=target;if(profile.fresh){const oldWorld=world;world=new R.World({x:0,y:-9.81,z:0});world.timestep=DT;oldWorld.free();Object.assign(solver,configureHard(world,profile));buildRig(target,true);}else for(const p of physicalTargets(target)){const b=physical.get(p.id);b.setBodyType(R.RigidBodyType.Dynamic,true);b.recomputeMassPropertiesFromColliders();b.setLinvel(vec(p.v),true);b.setAngvel(vec(p.w),true);}massAudit=specs.map(p=>{const b=physical.get(p.id),actual=arr(b.principalInertia()),frame=qa(b.principalInertiaLocalFrame()),com=arr(b.localCom());return {id:p.id,mass:b.mass(),expectedMass:p.mass,actual,frame,com,expected:p.inertia,relativeError:tensorError(actual,frame,p.inertia)};});if(massAudit.some(m=>Math.abs(m.mass-m.expectedMass)>1e-4||m.relativeError>1e-4||norm(m.com)>1e-5))throw Error('Mass/inertia mismatch');const after=capture(),expected=physicalTargets(target),actual=capturePhysical();release={t,...jump(before,after),maxVelocityError:Math.max(...actual.map((p,k)=>norm(sub(p.v,expected[k].v)))),maxAngularError:Math.max(...actual.map((p,k)=>norm(sub(p.w,expected[k].w)))),maxLogicalVelocityDifference:Math.max(...after.map((p,k)=>norm(sub(p.v,velocity[k].v))))};releaseEnergy=energy(after,specs.map(s=>s.inertia));stage='dynamic';}
  let poses=capture();if(stage==='dynamic'){const e=energy(poses,specs.map(s=>s.inertia));if(!peakEnergy||e.total>peakEnergy.total){peakEnergy={t,...e};energyPeakContacts=sampleContacts();}if(e.total>releaseEnergy.total*(1+ENERGY_GAIN)){energyFailedSteps++;if(!firstEnergySpike)firstEnergySpike={t,...e,...sampleContacts(),angle:angleAudit(poses,profile)};}const ang=angleAudit(poses,profile);if(ang.value>maxAngleError){maxAngleError=ang.value;angleWorst={t,...ang};}if(ang.value>ANGLE_TOL)angleFailedSteps++;}const diagnostics=inspect(poses);for(const [key,x] of Object.entries(diagnostics)){if(!worst[key]||x.value>worst[key].value)worst[key]={...x,t,stage};}const depth=Math.max(0,...parts.map((p,k)=>-lowest(p,poses[k]))),gap=Math.max(...joints.map(j=>anchorGap(j,poses))),speed=Math.max(...poses.map(p=>norm(p.v))),angular=Math.max(...poses.map(p=>norm(p.w)));maxActualDepth=Math.max(maxActualDepth,0,...parts.map((p,k)=>-roundedLowest(p,poses[k],profile.round)));maxFloorDepth=Math.max(maxFloorDepth,depth);maxJointGap=Math.max(maxJointGap,gap);maxSpeed=Math.max(maxSpeed,speed);maxAngular=Math.max(maxAngular,angular);
  if(stage==='dynamic'){const torso=poses.find(p=>p.id==='torso');minTorso=Math.min(minTorso,torso.p[1]);contact ||= t>RELEASE+.25&&lowest(parts.find(p=>p.id==='torso'),torso)<.015;stableSteps=(contact&&speed<=LIMITS.settledSpeed&&angular<=LIMITS.settledAngular)?stableSteps+1:0;if(stableSteps*DT>=LIMITS.settledTime){const before=poses;for(const p of capturePhysical()){const b=physical.get(p.id);b.setBodyType(R.RigidBodyType.KinematicPositionBased,true);b.setNextKinematicTranslation(vec(p.p));b.setNextKinematicRotation(quat(p.q));}poses=capture();hold={t,...jump(before,poses),preSpeed:speed,preAngular:angular,supportGap:Math.min(...parts.map((p,k)=>lowest(p,poses[k])))};stage='settled-hold';}}
  let bad=false;if(!poses.every(p=>[...p.p,...p.q,...p.v,...p.w].every(Number.isFinite))){flag(t,'nonfinite transform');bad=true;}if(depth>LIMITS.floor){if(!firstDepthContacts)firstDepthContacts={t,...sampleContacts(),angle:angleAudit(poses,profile)};flag(t,'floor depth',depth,diagnostics.depth.id);bad=true;}if(gap>LIMITS.joint){flag(t,'joint anchor error',gap,diagnostics.gap.id);bad=true;}if(bad)failedSteps++;if(stage==='dynamic'&&(speed>MOTION_LIMITS.speed||angular>MOTION_LIMITS.angular)){motionFailedSteps++;if(speed>MOTION_LIMITS.speed)flag(t,'speed review',speed,diagnostics.speed.id);if(angular>MOTION_LIMITS.angular)flag(t,'angular review',angular,diagnostics.angular.id);}
  if(i%(4*profile.substeps)===0||i===Math.round(DURATION/DT))rows.push({t,stage,depth,gap,speed,angular,poses});
 }
 const continuity=!!release&&!!hold&&[release,hold].every(x=>x.position<=LIMITS.positionJump&&x.rotation<=LIMITS.rotationJump)&&release.maxVelocityError<=.001&&release.maxAngularError<=.001&&release.maxLogicalVelocityDifference<=.001&&Math.abs(hold.supportGap)<=LIMITS.floor;
 const energyGain=peakEnergy.total/releaseEnergy.total-1;const originalPass=failedSteps===0&&motionFailedSteps===0&&continuity&&contact&&minTorso<.65;
 return {direction,friction,profile:profile.id,diagnostic:profile.diagnostic,solver,massAudit,releaseEnergy,peakEnergy,energyGain,energyFailedSteps,maxAngleError,angleWorst,angleFailedSteps,firstEnergySpike,energyPeakContacts,firstDepthContacts,originalPass,worst,failureCounts:counts,motionFailedSteps,motionPass:motionFailedSteps===0,pass:eligible(profile,{originalPass,maxAngleError,energyGain}),physicsPass:failedSteps===0&&contact&&minTorso<.65,transitionPass:continuity,bodyCount:specs.length,jointCount:logicalJoints.length,logicalBodyCount:parts.length,logicalJointCount:joints.length,maxActualDepth,mass:parts.reduce((s,p)=>s+p.mass,0),dt:DT,steps:Math.round(DURATION/DT)+1,failedSteps,maxFloorDepth,maxJointGap,maxSpeed,maxAngular,minTorso,torsoGroundContact:contact,release,hold,firstFailures:failures,frames:rows};
}finally{world.free();}}
// Separate contact controls: a free foot-sized box dropped with 1 kg,
// and a 65 kg load using identical geometry. This is a diagnostic, not a
// replacement for the articulated benchmark. Keep the raw maximum depth.
function contactProbe(profile,mass){const dt=stepFor(profile),world=new R.World({x:0,y:-9.81,z:0});world.timestep=dt;try{const solver=configureHard(world,profile);world.createCollider(groundDesc(R,.8));const part={half:[.074,.055,.14]},b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,.255,0).setCcdEnabled(profile.hard).setSoftCcdPrediction(profile.soft));world.createCollider(shapeDesc(R,part,profile.round).setMass(mass).setRestitution(0),b);let depth=0,firstContact=null,peakAngular=0;for(let i=1;i<=Math.round(2/dt);i++){world.step();const p={p:arr(b.translation()),q:qa(b.rotation())};const y=lowest(part,p);depth=Math.max(depth,-y);if(firstContact===null&&y<=.001)firstContact=i*dt;peakAngular=Math.max(peakAngular,norm(arr(b.angvel())));}return {mass,solver,maxFloorDepth:depth,firstContact,peakAngular,pass:depth<=LIMITS.floor&&firstContact!==null};}finally{world.free();}}


const profile={...DIAGNOSTICS[0],id:'progressive-11',diagnostic:false,iterations:5,internal:6,hz:35,substeps:8,soft:0,drag:5.2,dampingScale:2,distal:12,arm:2.4,hip:.45,K:840000,cross:1.1,quad:.45,visc:6};
const results=[];
for(const direction of DIRECTIONS)for(const friction of FRICTIONS){
const {frames,...r}=run(direction,friction,profile);
results.push(r);
await writeFile(direction+friction+'.json',JSON.stringify(frames));
console.log(direction,friction,r.pass,r.maxFloorDepth*1000,r.maxAngular,r.maxSpeed,r.energyGain,r.hold?.t,r.torsoGroundContact,frames.at(-1).angular);
await writeFile('qa.json',JSON.stringify({profile,limits:LIMITS,motion:MOTION_LIMITS,ANGLE_TOL,ENERGY_GAIN,results,pass:commonPass(results)},null,2));
}
if(!commonPass(results))process.exitCode=1;
