import {parts,joints,rotate,add,sub,norm,lowest,cornerPoints} from './ragdoll-spec-v318.mjs';
import {principalInertia,configureHard} from './ragdoll-contact-v3184.mjs';
export const PROFILES=Object.freeze([
 {id:'box-plane',compound:false,round:0,hz:720,internal:4,iterations:64,dampingScale:1},
 {id:'trunk-plane',compound:true,round:0,hz:720,internal:4,iterations:64,dampingScale:1},
 {id:'trunk-plane-damped',compound:true,round:0,hz:1200,internal:8,iterations:96,dampingScale:2},
 {id:'trunk-rounded-small',compound:true,round:.002,hz:720,internal:4,iterations:64,dampingScale:1},
 {id:'trunk-rounded-damped',compound:true,round:.004,hz:1200,internal:8,iterations:96,dampingScale:2},
 {id:'box-rounded',compound:false,round:.004,hz:720,internal:4,iterations:64,dampingScale:2},
].map(p=>Object.freeze({substeps:4,slop:.00005,prediction:.004,inertia:1,angular:1.6,distal:3.5,motor:0,skin:0,predict:false,...p})));
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Fixed trunk joint is replaced by an exactly rigid composite with preserved COM and parallel-axis inertia.
export function physicalSpecs(compound){if(!compound)return parts.map(p=>({...p,members:[p],inertia:principalInertia(p,1)}));
 const members=parts.filter(p=>p.id==='pelvis'||p.id==='torso'),mass=members.reduce((s,p)=>s+p.mass,0),p=[0,1,2].map(k=>members.reduce((s,p)=>s+p.mass*p.p[k],0)/mass);
 const inertia=[0,1,2].map(k=>members.reduce((s,m)=>{const r=sub(m.p,p);return s+principalInertia(m,1)[k]+m.mass*(r.reduce((a,v,i)=>a+(i===k?0:v*v),0));},0));
 return [{id:'trunk',p,mass,members,inertia},...parts.filter(p=>!members.includes(p)).map(p=>({...p,members:[p],inertia:principalInertia(p,1)}))];}
export function memberPose(body,member,spec){const r=rotate(body.q,sub(member.p,spec.p));return {id:member.id,p:add(body.p,r),q:body.q,v:add(body.v,cross(body.w,r)),w:body.w};}
export function centerPose(memberPose,member,spec){const r=rotate(memberPose.q,sub(spec.p,member.p));return {id:spec.id,p:add(memberPose.p,r),q:memberPose.q,v:add(memberPose.v||[0,0,0],cross(memberPose.w||[0,0,0],r)),w:memberPose.w||[0,0,0]};}
export function roundedHalf(part,r){if(!Number.isFinite(r)||r<0||r>=Math.min(...part.half))throw Error('invalid rounded radius');return part.half.map(h=>h-r);}
export function roundedLowest(part,pose,r){const core=roundedHalf(part,r);return Math.min(...cornerPoints(core).map(v=>pose.p[1]+rotate(pose.q,v)[1]))-r;}
export function groundDesc(R,friction){if(typeof R.HalfSpace!=='function')throw Error('HalfSpace unavailable in installed Rapier');return new R.ColliderDesc(new R.HalfSpace({x:0,y:1,z:0})).setFriction(friction).setRestitution(0);}
export function shapeDesc(R,part,r){return r?R.ColliderDesc.roundCuboid(...roundedHalf(part,r),r):R.ColliderDesc.cuboid(...part.half);}
