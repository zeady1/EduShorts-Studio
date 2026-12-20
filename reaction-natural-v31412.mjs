import {styleState} from './reaction-style-v3147.mjs';
// Offline authored body motion, not a change to the applied force or the QA limits.
// Isolate the failed contact-body overlay from the free-arm and preparation layers.
// Contact root gain is independent of recoil; no extra downward displacement in contact.
export const PROFILES=Object.freeze([
 {id:'counterbalanced-drive',drive:.65,recoil:.85,relax:.42,timing:.35,step:0,contactDrive:.85,postBody:.35},
 {id:'counterbalanced-compact',drive:.60,recoil:.75,relax:.35,timing:.25,step:0,contactDrive:.45,postBody:.25},
 {id:'contact-safe-reaction',drive:.60,recoil:.85,relax:.42,timing:.35,step:0,contactDrive:0,postBody:.35},
 {id:'contact-safe-arms',drive:.55,recoil:.75,relax:.35,timing:.25,step:0,contactDrive:0,postBody:0},
 {id:'contact-safe-compact',drive:.35,recoil:.55,relax:.26,timing:.15,step:0,contactDrive:0,postBody:0},
 {id:'isolated-recoil',drive:0,recoil:.65,relax:.28,timing:0,step:0,contactDrive:0,postBody:0},
 {id:'isolated-relax-recoil',drive:0,recoil:.40,relax:.18,timing:0,step:0,contactDrive:0,postBody:0},
 {id:'reference',drive:0,recoil:0,relax:0,timing:0,step:0,contactDrive:0,postBody:0}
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
 // Preparation ends before contact. A small contact hip drive uses counter-pitch
 // rather than advancing the oversized head; the original vertical pose is retained.
 const hipDrive=.026*drive*profile.contactDrive;
 const after=ease((t-3.55)/.24)*profile.postBody;
 const follow=pulse(t,3.55,3.85,4.0,4.65)*profile.drive;
 const approach=t<2.7?m.reach*(1-profile.timing)+ease((t-1.36)/1.24)*profile.timing:m.reach;
 return {...m,reach:approach,
 aShift:m.aShift-.020*prep+hipDrive+.016*follow*after,
 aDrop:m.aDrop+.012*prep,
 aPitch:m.aPitch-.05*prep-hipDrive*.85+.025*follow*after,
 bDrop:m.bDrop, bPitch:m.bPitch+after*(-.035*recoil+.018*late),
 natural:{prep,drive,recoil,late,rest,relax:profile.relax,step:profile.step,profile:profile.id}};
}
// World-space vertices projected onto fixed camera axes. Extrema of the four
// halfspaces give the exact required distance for sampled geometry, not box corners.
export function envelopeDistance(e,focus,aspect,fov,marginX=.90,marginY=.79){
 const ty=Math.tan(fov*Math.PI/360)*marginY,tx=Math.tan(fov*Math.PI/360)*marginX*aspect;
 return Math.max(.5,e[0]-focus[2]-focus[0]/tx,e[1]-focus[2]+focus[0]/tx,e[2]-focus[2]-focus[1]/ty,e[3]-focus[2]+focus[1]/ty);
}
export function envelopePoint(e,[x,y,z],aspect,fov,marginX=.90,marginY=.79){const ty=Math.tan(fov*Math.PI/360)*marginY,tx=Math.tan(fov*Math.PI/360)*marginX*aspect;return [Math.max(e[0],z+x/tx),Math.max(e[1],z-x/tx),Math.max(e[2],z+y/ty),Math.max(e[3],z-y/ty)];}
