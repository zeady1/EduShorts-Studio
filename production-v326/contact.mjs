// A directed approach and actual Rapier palm/torso collision in a reduced contact world.
// The measured normal impulse drives a calibrated cinematic fall in a separate world.
import R from '../.vite-v319/deps/@dimforge_rapier3d-compat.js';
await R.init();
const DT=1/240, modes={light:.5,medium:1.2,strong:2.4}, PALM_MASS=4,TORSO_MASS=18;
export function measureContact(dir,mode='strong',miss=false){
 if(!['left','right'].includes(dir)||!(mode in modes))throw Error('invalid case');
 const s=dir==='left'?1:-1, world=new R.World({x:0,y:0,z:0});world.timestep=DT;world.numSolverIterations=12;
 try{
 const torso=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,1.325,0).setCcdEnabled(true).setCanSleep(false));torso.lockRotations(true,true);torso.setEnabledTranslations(true,false,false,true);
 const target=world.createCollider(R.ColliderDesc.cuboid(.20,.20,.11).setMass(TORSO_MASS).setRestitution(0).setFriction(0),torso);
 const palm=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-s*.65,1.325,miss?.5:0).setCcdEnabled(true).setCanSleep(false));palm.lockRotations(true,true);palm.setEnabledTranslations(true,false,false,true);
 const hand=world.createCollider(R.ColliderDesc.ball(.06).setMass(PALM_MASS).setRestitution(0).setFriction(0),palm);palm.setLinvel({x:s*modes[mode],y:0,z:0},true);
 let first=null,impulse=0,maxDepth=0,contactSteps=0;const frames=[];
 for(let i=0;i<=Math.round(1.5/DT);i++){
 if(i>0)world.step();let j=0,contacts=0;world.contactPair(hand,target,m=>{for(let n=0;n<m.numContacts();n++){j+=Math.abs(m.contactImpulse(n));maxDepth=Math.max(maxDepth,-m.contactDist(n));contacts++;}});
 if(j>1e-7){first??=i*DT;contactSteps++;impulse+=j;}
 if(i%4===0){const h=palm.translation(),b=torso.translation();frames.push({t:i*DT,palm:[h.x,h.y,h.z],torso:[b.x,b.y,b.z],root:[h.x-s*.63,1.02,h.z],impulse});}
 }
 const momentum=Math.abs(torso.linvel().x)*torso.mass(),error=Math.abs(momentum-impulse);return {dir,mode,miss,contactTime:first,contactSteps,impulse,momentum,error,maxDepth,trigger:!miss&&impulse>=6&&impulse<=10&&error<.1,frames};
 }finally{world.free();}
}
