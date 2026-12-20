import {parts,joints,rotate,sub,norm,mul,clamp} from './ragdoll-spec-v318.mjs';
const BASE={substeps:4,iterations:64,slop:.00005,hz:720,prediction:.004,internal:4,angular:1.6,distal:3.5,compound:false,round:0,skin:0,dampingScale:0,hard:false,soft:.02,fresh:true,nativeMass:true};
export const DIAGNOSTICS=Object.freeze([
 {id:'control',self:true,limits:true},
 {id:'ground-only-diagnostic',self:false,limits:true},
 {id:'no-hinge-limits-diagnostic',self:true,limits:false},
 {id:'ground-only-no-limits-diagnostic',self:false,limits:false},
].map(p=>Object.freeze({...BASE,...p,diagnostic:true,anatomy:false})));
export const PROFILES=Object.freeze([
 {id:'distal-swing',stiffness:18,damping:1.1,stop:100,cap:18},
 {id:'distal-swing-stable',stiffness:32,damping:1.8,stop:160,cap:25,distal:5},
 {id:'distal-swing-1920',stiffness:32,damping:1.8,stop:160,cap:25,distal:5,substeps:8},
].map(p=>Object.freeze({...BASE,...p,diagnostic:false,anatomy:true,self:true,limits:true})));
export const ANGLE_TOL=.035,ENERGY_GAIN=.02;
export const distal=j=>/^(hand|foot)/.test(j.b);
export const qmul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b-x*c+y*d+z*a,w*c+x*b-y*a+z*d,w*d-x*a-y*b-z*c];
export const conj=([x,y,z,w])=>[-x,-y,-z,w];
export function relativeRotation(a,b){let q=qmul(conj(a),b);const n=norm(q);q=q.map(x=>x/n*(q[3]<0?-1:1));const v=q.slice(0,3),s=norm(v);return s<1e-10?mul(v,2):mul(v,2*Math.atan2(s,q[3])/s);}
export function ranges(j,profile){if(j.kind==='fixed')return [[0,0],[0,0],[0,0]];if(j.kind!=='hinge')return null;if(profile.anatomy&&distal(j))return [j.limits,[-.18,.18],/^foot/.test(j.b)?[-.40,.40]:[-.50,.50]];return [j.limits,[0,0],[0,0]];}
export function angleAudit(poses,profile){const map=new Map(poses.map(p=>[p.id,p]));let worst={id:null,value:0,angles:null};for(const j of joints){const bounds=ranges(j,profile);if(!bounds)continue;const a=relativeRotation(map.get(j.a).q,map.get(j.b).q);const value=Math.max(...a.map((x,k)=>Math.abs(x-clamp(x,...bounds[k]))));if(value>worst.value)worst={id:j.a+'/'+j.b,value,angles:a};}return worst;}
// Soft anatomical stop and opposing damping. No pose correction or velocity clamp.
// Torque about the original local X axis retains the former sagittal limits.
export function distalTorque(j,a,b,profile){const angles=relativeRotation(a.q,b.q),bounds=ranges(j,profile),w=rotate(conj(a.q),sub(b.w,a.w));let tau=angles.map((x,k)=>-profile.stiffness*(k===0?.10:1)*x-profile.stop*(x-clamp(x,...bounds[k]))-profile.damping*w[k]);const mag=norm(tau);if(mag>profile.cap)tau=mul(tau,profile.cap/mag);return rotate(a.q,tau);}
export function eligible(profile,checks){return !profile.diagnostic&&profile.self&&profile.limits&&checks.originalPass&&checks.maxAngleError<=ANGLE_TOL&&checks.energyGain<=ENERGY_GAIN;}
