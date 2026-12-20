import R from '@dimforge/rapier3d-compat';
import {DT,DURATION,MU,MAX_FORCE,forceAt,TRAVEL} from './push-motion.mjs';
await R.init();
// Physics is solved for the crate, not the character. Horizontal force is
// scheduled only for the closed-hand phases. No teleporting the dynamic box.
export function simulateCrate(mass,half){const world=new R.World({x:0,y:-9.81,z:0});world.timestep=DT;world.numSolverIterations=12;world.maxCcdSubsteps=8;
 try{const floor=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,-.1,0));const support=world.createCollider(R.ColliderDesc.cuboid(20,.1,20).setFriction(MU),floor);
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,half[1],0).setCcdEnabled(true).setLinearDamping(.08));body.lockRotations(true,true);body.setEnabledTranslations(false,true,true,true);
 const c=world.createCollider(R.ColliderDesc.cuboid(...half).setMass(mass).setFriction(MU).setRestitution(0),body);const frames=[];let maxDepth=0,contacts=0,peakForce=0,peakSpeed=0,maxZ=0,minZ=0,finite=true,pushForce=0,pullForce=0;
 for(let i=0;i<=DURATION/DT;i++){const t=i*DT,p=body.translation(),v=body.linvel(),force=forceAt(t,p.z,v.z,mass);frames.push({t,z:p.z,y:p.y,v:v.z,force});finite&&=[p.x,p.y,p.z,v.z,force].every(Number.isFinite);peakForce=Math.max(peakForce,Math.abs(force));peakSpeed=Math.max(peakSpeed,Math.abs(v.z));maxZ=Math.max(maxZ,p.z);minZ=Math.min(minZ,p.z);if(force>0)pushForce+=force*DT;if(force<0)pullForce-=force*DT;const hit=c.contactCollider(support,.01);if(hit){contacts++;maxDepth=Math.max(maxDepth,-hit.distance);}if(i<DURATION/DT){body.resetForces(true);if(force)body.addForce({x:0,y:0,z:force},true);world.step();}}
 const end=frames.at(-1);const pass=finite&&maxDepth<=.003&&contacts>frames.length*.9&&maxZ>=TRAVEL*.65&&maxZ<=TRAVEL+.08&&minZ>=-.08&&Math.abs(end.z)<=.08&&Math.abs(end.v)<.03&&peakForce<=MAX_FORCE;
 return {frames,report:{pass,finite,mass,friction:MU,forceLimit:MAX_FORCE,peakForce,peakSpeed,maxZ,minZ,finalZ:end.z,finalSpeed:Math.abs(end.v),maxDepth,contacts,pushImpulse:pushForce,pullImpulse:pullForce,dt:DT,steps:frames.length-1}};
 }finally{world.free();}}
