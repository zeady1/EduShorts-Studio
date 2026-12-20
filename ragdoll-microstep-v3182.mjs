import {DT,RELEASE,animatedPose,sub,mul,norm} from './ragdoll-spec-v318.mjs';
export const PROFILES=Object.freeze([
 {id:'micro480',substeps:2,iterations:48,slop:.00005,hz:240,angular:1.6,distal:3.5,skin:0,dampingScale:0},
 {id:'micro960',substeps:4,iterations:48,slop:.00005,hz:360,angular:1.6,distal:3.5,skin:0,dampingScale:0},
 {id:'micro960-passive',substeps:4,iterations:48,slop:.00005,hz:360,angular:1.6,distal:3.5,skin:0,dampingScale:1},
 {id:'micro960-skin',substeps:4,iterations:48,slop:.00005,hz:360,angular:1.6,distal:3.5,skin:.001,dampingScale:1},
 {id:'micro1920-passive',substeps:8,iterations:48,slop:.00005,hz:600,angular:1.6,distal:3.5,skin:0,dampingScale:1},
 {id:'micro1920-skin',substeps:8,iterations:48,slop:.00005,hz:600,angular:2.2,distal:6,skin:.001,dampingScale:2},
]);
export const stepFor=p=>DT/p.substeps;
export function releaseAt(direction,dt){const a=animatedPose(RELEASE-dt,direction),b=animatedPose(RELEASE,direction);return b.map((x,i)=>({id:x.id,v:mul(sub(x.p,a[i].p),1/dt),w:[0,0,(direction==='left'?-1:1)*.24*(2/RELEASE-dt/RELEASE**2)]}));}
// Passive, equal/opposite bounded torque. No pose target or post-step velocity clamp.
export function passiveImpulse(j,wa,wb,dt,scale){if(j.kind==='fixed'||!scale)return [0,0,0];const rel=sub(wb,wa),speed=norm(rel);if(speed<1e-12)return [0,0,0];const [coef,cap]=/^hand/.test(j.b)?[.18,2]:/^foot/.test(j.b)?[.5,8]:/^forearm/.test(j.b)?[.4,8]:/^shin/.test(j.b)?[.8,18]:/^head/.test(j.b)?[.25,4]:[.7,12];return mul(rel,-Math.min(coef*scale,cap/speed)*dt);}
