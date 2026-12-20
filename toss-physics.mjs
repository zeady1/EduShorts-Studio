import R from '@dimforge/rapier3d-compat';
import {DT} from './toss-motion.mjs';
await R.init();
// Independent free-flight module; the original Rapier contact engine is unchanged.
export function simulateToss(start,speed,radius){if(!start.every(Number.isFinite)||speed<=0||start[1]<=radius)throw Error('Invalid toss launch');const world=new R.World({x:0,y:-9.81,z:0});world.timestep=DT;world.numSolverIterations=12;world.maxCcdSubsteps=8;
 try{const ground=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,-.1,0));const floor=world.createCollider(R.ColliderDesc.cuboid(30,.1,30),ground);const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...start).setLinvel(0,speed,0).setCcdEnabled(true).setLinearDamping(.05).setAngularDamping(.1));const col=world.createCollider(R.ColliderDesc.ball(radius).setRestitution(0),body);const initial=[0,speed,0],frames=[{t:0,p:start.slice(),v:initial.slice()}];let peak=start[1],contacts=0,maxFloorDepth=0,finish=null;
 for(let i=1;i<=480;i++){world.step();const p=body.translation(),v=body.linvel(),frame={t:i*DT,p:[p.x,p.y,p.z],v:[v.x,v.y,v.z]},prev=frames.at(-1);if(![...frame.p,...frame.v].every(Number.isFinite))throw Error('Nonfinite Rapier flight');peak=Math.max(peak,p.y);const hit=col.contactCollider(floor,.001);if(hit){contacts++;maxFloorDepth=Math.max(maxFloorDepth,-hit.distance);}if(v.y<0&&p.y<=start[1]&&prev.p[1]>start[1]){const a=(prev.p[1]-start[1])/(prev.p[1]-p.y);const lerp=(x,y)=>x.map((z,k)=>z+(y[k]-z)*a);finish={t:prev.t+DT*a,p:lerp(prev.p,frame.p),v:lerp(prev.v,frame.v)};frames.push(finish);break;}frames.push(frame);}
 if(!finish)throw Error('Rapier did not return to catch height');const duration=finish.t,report={pass:duration>.2&&duration<1.5&&finish.v[1]<0&&contacts===0&&peak>start[1]+.15,maxFloorDepth,contacts,peak,apexRise:peak-start[1],duration,start:start.slice(),end:finish.p,initial,finalVelocity:finish.v,dt:DT,steps:frames.length-1};return {...report,frames};
 }finally{world.free();}
}
