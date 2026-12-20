import {styleState} from './reaction-style-v3147.mjs';
// Offline authored body motion, not a change to the applied force or the QA limits.
export const PROFILES=Object.freeze([
 {id:'body-drive',drive:.85,recoil:.85,relax:.48,timing:.65,step:.015},
 {id:'body-drive-safe',drive:.65,recoil:.65,relax:.42,timing:.45,step:0},
 {id:'arm-reaction',drive:.42,recoil:1,relax:.42,timing:.35,step:0},
 {id:'compact-reaction',drive:.48,recoil:.58,relax:.30,timing:.32,step:.012},
 {id:'small-body-drive',drive:.25,recoil:.40,relax:.22,timing:.20,step:0},
 {id:'reference',drive:0,recoil:0,relax:0,timing:0,step:0}
].map(Object.freeze));
const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));
export function naturalState(t,st,mode,style,profile){
 const m=styleState(t,st,mode,style);if(!profile||profile.id==='reference')return m;
 const intensity={light:.35,medium:.65,strong:1}[mode];
 const prep=pulse(t,1.0,1.55,1.82,2.63)*profile.drive;
 const drive=pulse(t,2.68,3.20,3.30,3.65)*profile.drive*intensity;
 const recoil=pulse(t,3.04,3.45,3.78,4.85)*profile.recoil*intensity;
 const late=pulse(t,3.46,3.85,4.15,5.15)*profile.recoil*intensity;
 const rest=(1-ease((t-.75)/.55)+ease((t-5.0)/.9));
 // A firmer preparatory movement and progressive torso lean. Keep contact phase fixed.
 const approach=t<2.7?m.reach*(1-profile.timing)+ease((t-1.36)/1.24)*profile.timing:m.reach;
 return {...m,reach:approach,aShift:m.aShift-.018*prep+.045*drive,aDrop:m.aDrop+.012*prep+.015*drive,aPitch:m.aPitch-.05*prep+.09*drive,
 bDrop:m.bDrop+.008*late,bPitch:m.bPitch-.055*recoil+.023*late,
 natural:{prep,drive,recoil,late,rest,relax:profile.relax,step:profile.step,profile:profile.id}};
}
// World-space vertices projected onto fixed camera axes. Extrema of the four
// halfspaces give the exact required distance for sampled geometry, not box corners.
export function envelopeDistance(e,focus,aspect,fov,marginX=.90,marginY=.79){
 const ty=Math.tan(fov*Math.PI/360)*marginY,tx=Math.tan(fov*Math.PI/360)*marginX*aspect;
 return Math.max(.5,e[0]-focus[2]-focus[0]/tx,e[1]-focus[2]+focus[0]/tx,e[2]-focus[2]-focus[1]/ty,e[3]-focus[2]+focus[1]/ty);
}
export function envelopePoint(e,[x,y,z],aspect,fov,marginX=.90,marginY=.79){const ty=Math.tan(fov*Math.PI/360)*marginY,tx=Math.tan(fov*Math.PI/360)*marginX*aspect;return [Math.max(e[0],z+x/tx),Math.max(e[1],z-x/tx),Math.max(e[2],z+y/ty),Math.max(e[3],z-y/ty)];}
