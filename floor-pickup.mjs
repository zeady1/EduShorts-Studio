import {smooth} from './interaction.mjs';
export const PICKUP_DURATION=12, GRASP_TIME=5.5;
const s=(t,a,b)=>smooth((t-a)/(b-a));
export function floorState(t){
 t=Math.max(0,Math.min(PICKUP_DURATION,t));
 if(t<1)return {tag:'ready',bend:0,reach:0,grip:0,held:false,rise:0};
 if(t<4)return {tag:'crouch-reach',bend:s(t,1,4),reach:s(t,1,4),grip:0,held:false,rise:0};
 if(t<GRASP_TIME)return {tag:'close',bend:1,reach:1,grip:s(t,4,GRASP_TIME),held:false,rise:0};
 if(t<9.5){const rise=s(t,GRASP_TIME,9.5);return {tag:'stand-with-ball',bend:1-rise,reach:1,grip:1,held:true,rise};}
 return {tag:'hold',bend:0,reach:1,grip:1,held:true,rise:1};
}
export function flexion(a,b){const n=Math.hypot(...a)*Math.hypot(...b);return n>1e-9?Math.acos(Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)/n))):Infinity;}
export function pickupAudit(samples){const held=samples.filter(s=>s.held),physical=samples.filter(s=>s.physical.length),contacts=held.filter(s=>!s.contact),strict=held.filter(s=>!s.strict);let maxJointSpeed=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t;if(dt>0&&a.jointPositions&&b.jointPositions)for(let j=0;j<a.jointPositions.length;j++)maxJointSpeed=Math.max(maxJointSpeed,Math.hypot(...b.jointPositions[j].map((v,k)=>v-a.jointPositions[j][k]))/dt);}const continuous=maxJointSpeed<=4;const coverage=['ready','crouch-reach','close','stand-with-ball','hold'].every(t=>samples.some(s=>s.tag===t));return {pass:coverage&&continuous&&!physical.length&&!contacts.length&&!strict.length,geometryPass:coverage&&continuous&&!physical.length&&!contacts.length,coverage,continuous,maxJointSpeed,physical:physical.length,contact:contacts.length,strict:strict.length,maxDepth:Math.max(0,...samples.map(s=>s.depth)),maxFootDrift:Math.max(0,...samples.map(s=>s.footDrift)),maxBalanceOffset:Math.max(0,...samples.map(s=>s.balanceOffset)),maxKneeFlex:Math.max(0,...samples.map(s=>s.kneeFlex)),maxEndpointError:Math.max(0,...samples.map(s=>s.endpointError))};}
export function comparePickup(a,b){const x=a.audit,y=b.audit;return x.physical-y.physical||x.contact-y.contact||Number(y.continuous)-Number(x.continuous)||x.maxDepth-y.maxDepth||x.maxFootDrift-y.maxFootDrift||x.maxBalanceOffset-y.maxBalanceOffset||x.strict-y.strict||(a.cost||0)-(b.cost||0);}
