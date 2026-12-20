import {DT,RELEASE,parts,animatedPose,add,sub,norm,rotate} from './ragdoll-spec-v318.mjs';
import {releaseAt} from './ragdoll-microstep-v3182.mjs';
import {cross} from './ragdoll-topology-v3185.mjs';
// Controlled comparisons: same box shapes, joint limits and mass, 960 Hz.
export const PROFILES=Object.freeze([
 {id:'control-hard',hard:true,soft:0,fresh:false,nativeMass:false},
 {id:'soft-only',hard:false,soft:.02,fresh:false,nativeMass:false},
 {id:'fresh-hard',hard:true,soft:0,fresh:true,nativeMass:false},
 {id:'fresh-soft',hard:false,soft:.02,fresh:true,nativeMass:false},
 {id:'fresh-soft-native-mass',hard:false,soft:.02,fresh:true,nativeMass:true},
 {id:'fresh-soft-native-mass-1920',hard:false,soft:.02,fresh:true,nativeMass:true,substeps:8},
].map(x=>Object.freeze({substeps:4,iterations:64,slop:.00005,hz:720,prediction:.004,internal:4,angular:1.6,distal:3.5,compound:false,round:0,skin:0,dampingScale:0,...x})));
// Exact rigid velocity field at the handoff: the common finite-difference
// translation and angular velocity are inherited, not reset or clipped.
export function releaseTargets(direction,dt){const pose=animatedPose(RELEASE,direction),vel=releaseAt(direction,dt);return pose.map((p,i)=>({...p,...vel[i]}));}
export function energy(poses,inertias){let kinetic=0,potential=0;for(let i=0;i<parts.length;i++){const p=poses[i],m=parts[i].mass;const inv=[-p.q[0],-p.q[1],-p.q[2],p.q[3]],w=rotate(inv,p.w);kinetic+=.5*m*norm(p.v)**2+.5*w.reduce((s,v,k)=>s+inertias[i][k]*v*v,0);potential+=m*9.81*p.p[1];}return {kinetic,potential,total:kinetic+potential};}
