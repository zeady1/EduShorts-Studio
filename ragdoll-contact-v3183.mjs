import {rotate,cornerPoints,add,norm} from './ragdoll-spec-v318.mjs';
export const PROFILES=[
 {id:'predict960',substeps:4,iterations:48,slop:.00005,hz:360,angular:1.6,distal:3.5,skin:0,dampingScale:0,predict:true,motor:0},
 {id:'predict960-motor',substeps:4,iterations:48,slop:.00005,hz:360,angular:1.6,distal:3.5,skin:0,dampingScale:0,predict:true,motor:1},
 {id:'predict1920-motor',substeps:8,iterations:48,slop:.00005,hz:600,angular:1.6,distal:3.5,skin:0,dampingScale:0,predict:true,motor:1},
 {id:'predict960-damped',substeps:4,iterations:48,slop:.00005,hz:360,angular:2.2,distal:6,skin:0,dampingScale:0,predict:true,motor:2},
];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function normalImpulse(part,pose,local,dt){
 const r=rotate(pose.q,local),point=add(pose.p,r),vy=pose.v[1]+cross(pose.w,r)[1];
 // Unilateral, inelastic predictive plane constraint at the actual box vertex.
 // No transform correction; never attract a body toward the ground.
 const target=-Math.max(0,point[1])/dt, delta=target-(vy-9.81*dt);
 if(delta<=0||point[1]>.02)return {point,j:0};
 const torque=cross(r,[0,1,0]),q=pose.q,localTorque=rotate([-q[0],-q[1],-q[2],q[3]],torque),[a,b,c]=part.half,m=part.mass;
 const invI=[3/(m*(b*b+c*c)),3/(m*(a*a+c*c)),3/(m*(a*a+b*b))];
 const eff=1/m+dot(localTorque,localTorque.map((v,i)=>v*invI[i]));
 // Bound the impulse to the momentum needed to stop a 6 m/s approach.
 return {point,j:Math.min(m*6,delta/eff)};
}
export function solveGround(parts,bodies,dt,stats){
 for(let sweep=0;sweep<2;sweep++)for(const part of parts){const b=bodies.get(part.id);
 const snapshot=()=>{const p=b.translation(),q=b.rotation(),v=b.linvel(),w=b.angvel();return {p:[p.x,p.y,p.z],q:[q.x,q.y,q.z,q.w],v:[v.x,v.y,v.z],w:[w.x,w.y,w.z]};};
 const start=snapshot();const corners=cornerPoints(part.half).sort((a,b)=>rotate(start.q,a)[1]-rotate(start.q,b)[1]);
 // Gravity prediction only in first sweep; second sweep accounts for updated velocities.
 for(const local of corners){const pose=snapshot();if(sweep)pose.v[1]+=9.81*dt;const {point,j}=normalImpulse(part,pose,local,dt);if(j>1e-8){b.applyImpulseAtPoint({x:0,y:j,z:0},{x:point[0],y:point[1],z:point[2]},true);stats.count++;stats.total+=j;stats.max=Math.max(stats.max,j);}}
 }
}
export function motorSettings(j,scale){if(j.kind!=='hinge'||!scale)return null;const cap=/^hand/.test(j.b)?3:/^foot/.test(j.b)?12:/^forearm/.test(j.b)?10:/^shin/.test(j.b)?20:5;return {factor:scale*2,maxForce:cap*scale};}
