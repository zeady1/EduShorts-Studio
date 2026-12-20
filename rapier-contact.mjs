import R from '@dimforge/rapier3d-compat';
await R.init();
export const DT=1/240;
// Match the accepted V1.1 solver settings. No writes to the original engine.
export function simulateBall({start,radius,boxes,seconds,bounce=0}){
 const world=new R.World({x:0,y:-9.81,z:0});world.timestep=DT;world.numSolverIterations=12;world.maxCcdSubsteps=8;
 try {
 const supports=boxes.map(b=>{const size=b.max.map((x,i)=>(x-b.min[i])/2),p=b.max.map((x,i)=>(x+b.min[i])/2);const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...p));return {name:b.name,c:world.createCollider(R.ColliderDesc.cuboid(...size).setFriction(.7),body)};});
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...start).setCcdEnabled(true).setLinearDamping(.05).setAngularDamping(.1));
 const c=world.createCollider(R.ColliderDesc.ball(radius).setFriction(.7).setRestitution(bounce).setRestitutionCombineRule(R.CoefficientCombineRule.Max),body);
 const positions=[start.slice()];let maxDepth=0,contacts=0,worst=null,finite=true;
 for(let i=1;i<=Math.ceil(seconds/DT);i++){world.step();const p=body.translation();positions.push([p.x,p.y,p.z]);finite&&=positions.at(-1).every(Number.isFinite);for(const b of supports){const hit=c.contactCollider(b.c,.01);if(hit){contacts++;const d=Math.max(0,-hit.distance);if(d>maxDepth){maxDepth=d;worst={support:b.name,time:i*DT,depth:d};}}}}
 const v=body.linvel();const finalSpeed=Math.hypot(v.x,v.y,v.z);return {positions,report:{pass:finite&&contacts>0&&maxDepth<=.003&&finalSpeed<.12,maxDepth,contacts,worst,finalSpeed,finalPosition:positions.at(-1),finite,dt:DT}};
 }finally{world.free();}
}
