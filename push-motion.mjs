import {smooth} from './interaction.mjs';
export const DURATION=11,DT=1/240,TRAVEL=.16,MU=.32,MAX_FORCE=85;
export const MASSES=Object.freeze({light:5,heavy:18});
const s=(t,a,b)=>smooth((t-a)/(b-a));
export function command(t){
 if(t<3)return {target:0,velocity:0,direction:0};
 if(t<5){const u=(t-3)/2;return {target:TRAVEL*s(t,3,5),velocity:TRAVEL*3*u*(1-u),direction:1};}
 if(t<6)return {target:TRAVEL,velocity:0,direction:0};
 if(t<8){const u=(t-6)/2;return {target:TRAVEL*(1-s(t,6,8)),velocity:-TRAVEL*3*u*(1-u),direction:-1};}
 return {target:0,velocity:0,direction:0};
}
export function forceAt(t,z,v,mass){const c=command(t);if(!c.direction)return 0;const demand=mass*(12*(c.target-z)+5*(c.velocity-v));const ff=c.direction*MU*mass*9.81;return Math.max(-MAX_FORCE,Math.min(MAX_FORCE,ff+demand));}
export function phase(t){let tag='ready',reach=0,grip=0,engaged=false;
 if(t>=.5&&t<2){tag='approach';reach=s(t,.5,2)*.8;}
 else if(t>=2&&t<3){tag='close';reach=.8+.2*s(t,2,3);grip=s(t,2,3);}
 else if(t>=3&&t<5){tag='push';reach=grip=1;engaged=true;}
 else if(t>=5&&t<6){tag='hold';reach=grip=1;engaged=true;}
 else if(t>=6&&t<8){tag='pull';reach=grip=1;engaged=true;}
 else if(t>=8&&t<9){tag='settle';reach=grip=1;engaged=true;}
 else if(t>=9&&t<10){tag='open';reach=1-.2*s(t,9,10);grip=1-s(t,9,10);}
 else if(t>=10){tag='withdraw';reach=.8*(1-s(t,10,10.8));}
 return {tag,reach,grip,engaged};}
export function sampleAt(frames,t){const i=Math.max(0,Math.min(frames.length-2,Math.floor(t/DT))),a=frames[i],b=frames[i+1],u=Math.max(0,Math.min(1,(t-a.t)/DT));return {z:a.z+(b.z-a.z)*u,y:a.y+(b.y-a.y)*u,v:a.v+(b.v-a.v)*u,force:a.force+(b.force-a.force)*u};}
export function pushAudit(samples){const max=k=>Math.max(0,...samples.map(s=>s[k]));const engaged=samples.filter(s=>s.engaged),physical=samples.filter(s=>s.physical.length),missing=engaged.filter(s=>!s.contact),strict=engaged.filter(s=>!s.strict);let speed=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t;if(dt<=0)continue;for(let j=0;j<b.joints.length;j++)speed=Math.max(speed,Math.hypot(...b.joints[j].map((x,k)=>x-a.joints[j][k]))/dt);}
 const coverage=['ready','approach','close','push','hold','pull','settle','open','withdraw'].every(k=>samples.some(s=>s.tag===k)),finite=samples.every(s=>['depth','floorDepth','footDrift','ankleError','endpointError','kneeFlex','balanceOffset'].every(k=>Number.isFinite(s[k]))&&s.joints.every(v=>v.every(Number.isFinite)));
 const geometryPass=finite&&coverage&&engaged.length>0&&!physical.length&&!missing.length&&speed<=4;return {pass:geometryPass&&!strict.length,geometryPass,coverage,finite,physical:physical.length,missingContactFrames:missing.length,strictGripFrames:strict.length,engagedFrames:engaged.length,maxJointSpeed:speed,maxDepth:max('depth'),maxFloorDepth:max('floorDepth'),maxFootDrift:max('footDrift'),maxAnkleError:max('ankleError'),maxEndpointError:max('endpointError'),maxKneeFlex:max('kneeFlex'),maxBalanceOffset:max('balanceOffset'),crossingFrames:samples.filter(s=>s.pairs.length).length,crateCollisionFrames:samples.filter(s=>s.boxHits.length).length};}
export function comparePush(a,b){const x=a.audit,y=b.audit;return Number(y.geometryPass)-Number(x.geometryPass)||x.physical-y.physical||x.missingContactFrames-y.missingContactFrames||x.maxDepth-y.maxDepth||x.crateCollisionFrames-y.crateCollisionFrames||x.maxEndpointError-y.maxEndpointError||x.maxJointSpeed-y.maxJointSpeed;}
