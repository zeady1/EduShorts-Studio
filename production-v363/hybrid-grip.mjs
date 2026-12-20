import R from '@dimforge/rapier3d-compat';
import {Vector3, Quaternion} from 'three';
import {handPaths} from '../production-v362/vendor/stick-steel/lib/rig/hand.ts';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const action=require('../production-reuse-candidate/vendor/charai/handshake.cjs').CharActions.handshake;
await R.init();
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z), q=(angle)=>new Quaternion().setFromAxisAngle(v(0,0,1),angle), pos=b=>new Vector3().copy(b.translation()), rot=b=>new Quaternion().copy(b.rotation());
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const dt=1/240, thickness=.010, width=.038, half=.043;
const P=handPaths(0,'right').fingers;
// Licensed Stick & Steel link proportions. This experiment spreads the three finger bases and
// separate thumb to create actual dynamic links; this is not the production character geometry.
const profiles=P.map((p,i)=>({lengths:[p[0].distanceTo(p[1]),p[1].distanceTo(p[2])].map(x=>x*(i===3?.38:.40)),z:i===3?.040:(i-1)*.025,baseX:i===3?-.026:half+.003,r:i===3?.006:.007}));
function phase(t){ // CharAI paired action timing, stretched by factor 2 for physical settling.
 const u=t/2;
 const keys=action.a.keys;
 const close=smooth((u-keys[0].t)/(keys[1].t-keys[0].t));
 const release=smooth((u-1.32)/(.18));
 const closure=close*(1-release);
 const approach=smooth(u/.46)*(1-smooth((u-1.50)/.45));
 const pump=u>=.6&&u<=1.32?.008*Math.sin((u-.6)/.18*Math.PI):0;
 return {closure,approach,pump,hold:u>=.7&&u<=1.25,release:u>=1.85};
}
function simulate(cfg){
 const world=new R.World(v()); world.timestep=dt; world.numSolverIterations=24;
 const hands=[];
 for(let side=0;side<2;side++){
  const orientation=q(side?Math.PI:0), center=v(cfg.offset*(side?1:-1),side?.042:-.042,side?cfg.zOffset/2:-cfg.zOffset/2);
  const group=side?0x00020001:0x00010002;
  const makeCollider=(desc,body)=>world.createCollider(desc.setFriction(cfg.friction).setRestitution(0).setCollisionGroups(group),body);
  const body=world.createRigidBody((side?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(...center.toArray()).setRotation(orientation).setLinearDamping(2).setAngularDamping(2).setCcdEnabled(true));
  if(side)body.lockRotations(true,true);
  const palm=makeCollider(R.ColliderDesc.cuboid(half,thickness,width).setMass(.10),body);
  const colliders=[{c:palm,digit:-1}], digits=[];
  for(const [i,p] of profiles.entries()){
   let prev=body, anchor=v(p.baseX,0,p.z), lastLength=0;const joints=[];
   for(const [k,L] of p.lengths.entries()){
    const loc=k===0?anchor:v(lastLength/2,0,0);
    const pivot=loc.clone().applyQuaternion(rot(prev)).add(pos(prev));
    const point=pivot.clone().add(v(L/2,0,0).applyQuaternion(orientation));
    const link=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...point.toArray()).setRotation(orientation).setLinearDamping(2).setAngularDamping(2).setCcdEnabled(true).setAdditionalSolverIterations(4));
    const c=makeCollider(R.ColliderDesc.capsule(Math.max(.001,L/2-p.r),p.r).setRotation(q(-Math.PI/2)).setMass(.008),link);
    const j=world.createImpulseJoint(R.JointData.revolute(loc,v(-L/2,0,0),v(0,0,1)),prev,link,true);
    j.setContactsEnabled(false);j.setLimits(-.04,1.55);j.setMotorMaxForce(cfg.force);j.configureMotorPosition(0,cfg.stiff,cfg.damp);
    joints.push({j,link,prev,i,k});colliders.push({c,digit:i});prev=link;lastLength=L;
   }
   digits.push(joints);
  }
  hands.push({body,palm,colliders,digits,orientation});
 }
 const [a,b]=hands; let maxPen=0,maxAnchorGap=0,holdFrames=0,palmFrames=0,bothFrames=0,allFrames=0,maxSlide=0,releaseFrames=0,releaseContact=0,limitError=0; const counts=[Array(4).fill(0),Array(4).fill(0)];let grip=null,gripCreated=0,gripReleased=0;const traces=[];let baseline=null;
 for(let n=0;n<4.2/dt;n++){
  const t=n*dt,ph=phase(t), sep=.084-(.084-cfg.sep)*ph.approach;
  const targetA=v(-cfg.offset+ph.pump,-sep/2,-cfg.zOffset/2), targetB=v(cfg.offset+ph.pump,sep/2,cfg.zOffset/2);
  a.body.setNextKinematicTranslation(targetA);a.body.setNextKinematicRotation(a.orientation);
  // Compliant drive, not a teleported palm. A weak lateral disturbance tests slippage.
  const f=targetB.clone().sub(pos(b.body)).multiplyScalar(cfg.drive).addScaledVector(v().copy(b.body.linvel()),-cfg.drag);if(ph.hold)f.x+=cfg.disturbance*Math.sin(40*t);if(f.length()>8)f.setLength(8);
  b.body.resetForces(true);b.body.addForce(f,true);
  if(grip&&ph.closure<.8){world.removeImpulseJoint(grip,true);grip=null;gripReleased++;}
  for(const h of hands)for(const chain of h.digits)for(const {j,i,k} of chain){j.configureMotorPosition(ph.closure*(i===3?cfg.thumb:(k===0?cfg.bend1:cfg.bend2)),cfg.stiff,cfg.damp);}
  world.step();
  const contact=[new Set(),new Set()];let palm=false,penetration=0;
  for(const x of a.colliders)for(const y of b.colliders)world.contactPair(x.c,y.c,m=>{for(let i=0;i<m.numContacts();i++){const d=m.contactDist(i);penetration=Math.max(penetration,-d);if(d<=.0008 && m.contactImpulse(i)>1e-7){if(x.digit===-1&&y.digit===-1)palm=true;if(x.digit>=0)contact[0].add(x.digit);if(y.digit>=0)contact[1].add(y.digit);}}});
  maxPen=Math.max(maxPen,penetration);
  if(cfg.constraint&&ph.closure>.95&&palm&&contact.every(s=>s.size>=2)&&!grip){const mid=pos(a.body).add(pos(b.body)).multiplyScalar(.5);const local=h=>mid.clone().sub(pos(h.body)).applyQuaternion(rot(h.body).invert());grip=world.createImpulseJoint(R.JointData.spherical(local(a),local(b)),a.body,b.body,true);grip.setContactsEnabled(true);gripCreated++;}
  for(const h of hands)for(const chain of h.digits)for(const {j,link,prev} of chain){const p=v().copy(j.anchor1()).applyQuaternion(rot(prev)).add(pos(prev)),r=v().copy(j.anchor2()).applyQuaternion(rot(link)).add(pos(link));maxAnchorGap=Math.max(maxAnchorGap,p.distanceTo(r));const qr=rot(prev).invert().multiply(rot(link));let angle=2*Math.atan2(qr.z,qr.w);angle=Math.atan2(Math.sin(angle),Math.cos(angle));limitError=Math.max(limitError,-.04-angle,angle-1.55);}
  if(ph.hold){holdFrames++;if(palm)palmFrames++;if(contact.every(s=>s.size>=2))bothFrames++;if(contact.every(s=>s.size===4))allFrames++;contact.forEach((s,i)=>s.forEach(j=>counts[i][j]++));const delta=pos(b.body).sub(pos(a.body));if(!baseline)baseline=delta.clone();maxSlide=Math.max(maxSlide,Math.hypot(delta.x-baseline.x,delta.z-baseline.z));}
  if(ph.release){releaseFrames++;if(palm||contact.some(s=>s.size))releaseContact++;}
  if(n%24===0)traces.push({t,palm,digits:contact.map(s=>[...s]),penetration});
 }
 world.free();const result={cfg,holdFrames,palmFrames,bothFrames,allFrames,counts,maxPen,maxAnchorGap,maxSlide,limitError,releaseFrames,releaseContact,gripCreated,gripReleased};result.pass=palmFrames===holdFrames&&allFrames===holdFrames&&maxPen<=.001&&maxAnchorGap<=.001&&maxSlide<=.003&&limitError<=.03&&releaseContact===0;return {...result,traces};
}
const base={offset:0,zOffset:0,sep:.018,friction:.9,force:.025,stiff:1.5,damp:.1,drive:180,drag:6,disturbance:.25,bend1:1.1,bend2:1.3,thumb:.85,constraint:false};
const cases=[base,...[.014,.018,.020].flatMap(sep=>[.0,.008].flatMap(offset=>[.65,1.15].map(bend1=>({...base,sep,offset,bend1}))))];
const results=[];for(const cfg of cases){const r=simulate(cfg);results.push(r);console.log(JSON.stringify({...r,traces:undefined}));}
const score=r=>r.palmFrames+r.bothFrames+2*r.allFrames-10000*r.maxPen-10000*r.maxAnchorGap-1000*r.limitError;
results.sort((a,b)=>score(b)-score(a));const best=results[0];for(const force of [.005,.015,.03])for(const constraint of [false,true]){const r=simulate({...best.cfg,force,constraint});results.push(r);console.log(JSON.stringify({...r,traces:undefined}));}
results.sort((a,b)=>score(b)-score(a));const fs=await import('node:fs');fs.writeFileSync(new URL('./QA.json',import.meta.url),JSON.stringify({version:'3.63-hybrid-grip-isolated',productionApproved:false,scope:'Independent 3D physical proxy; no production integration, self-collisions disabled within each hand; 3 fingers + thumb; no visual approval',thresholds:{maxPenM:.001,maxAnchorGapM:.001,maxSlideM:.003,limitErrorRad:.03,allDigitsAndPalmEveryHoldStep:true},results},null,2));
