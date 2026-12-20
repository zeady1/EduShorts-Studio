import {smooth} from './interaction.mjs';
export const TOSS_DURATION=8, RELEASE=3, DT=1/240;
export const SPEEDS=Object.freeze({low:2.4,high:3.2});
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function hermite(a,b,va,vb,u,d){u=clamp(u);const u2=u*u,u3=u2*u;return a.map((v,i)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*va[i]+(-2*u3+3*u2)*b[i]+(u3-u2)*d*vb[i]);}
export function sampleFlight(f,t){if(t<=0)return f.frames[0].p.slice();if(t>=f.duration)return f.end.slice();const i=Math.min(f.frames.length-2,Math.floor(t/f.dt));const a=f.frames[i],b=f.frames[i+1];return mix(a.p,b.p,clamp((t-a.t)/(b.t-a.t)));}
// During flight the object is driven only by Rapier samples. The hand is independently planned.
export function tossState(t,p,f){t=Math.max(0,Math.min(TOSS_DURATION,t));const catchT=RELEASE+f.duration,windT=RELEASE-p.windTime,stopT=catchT+p.stopTime;const zero=[0,0,0];let c,target,grip=1,held=true,tag;
 if(t<windT){tag=t<1?'ready':'windup';c=mix(p.ready,p.wind,smooth((t-1)/(windT-1)));target=c;}
 else if(t<RELEASE){tag='throw';c=hermite(p.wind,f.start,zero,f.initial,(t-windT)/p.windTime,p.windTime);target=c;}
 else if(t<catchT){tag='flight';held=false;const u=clamp((t-RELEASE)/f.duration);c=sampleFlight(f,t-RELEASE);const w=Math.sin(Math.PI*u)**2;target=add(c,mul(p.withdraw,w));grip=1-smooth(u/p.openFraction)*smooth((1-u)/p.closeFraction);}
 else if(t<stopT){tag='catch-absorb';c=hermite(f.end,p.stop,f.finalVelocity,zero,(t-catchT)/p.stopTime,p.stopTime);target=c;}
 else{tag='hold';c=mix(p.stop,p.ready,smooth((t-stopT)/Math.max(.1,6.5-stopT)));target=c;}
 return {t,tag,held,c,target,grip,catchT};
}
export function tossAudit(samples,flight,{complete=true}={}){const physical=samples.filter(s=>s.physical.length),held=samples.filter(s=>s.held),contact=held.filter(s=>!s.contact),strict=held.filter(s=>!s.strict),air=samples.filter(s=>s.tag==='flight'),tags=new Set(samples.map(s=>s.tag));let maxJointSpeed=0,maxBallSpeed=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t;if(dt<=1e-8)continue;maxBallSpeed=Math.max(maxBallSpeed,Math.hypot(...b.c.map((v,k)=>v-a.c[k]))/dt);for(let j=0;j<(a.joints?.length||0);j++)maxJointSpeed=Math.max(maxJointSpeed,Math.hypot(...b.joints[j].map((v,k)=>v-a.joints[j][k]))/dt);}
 const coverage=['ready','windup','throw','flight','catch-absorb','hold'].every(t=>tags.has(t));const separated=air.filter(s=>s.separation>=.10&&s.grip<=.1).length;const maxDepth=Math.max(0,...samples.map(s=>s.depth));const maxEndpointError=Math.max(0,...samples.map(s=>s.endpointError));const finiteSamples=samples.length>0&&samples.every(s=>finite(s.c)&&Number.isFinite(s.depth)&&Number.isFinite(s.endpointError));const continuous=maxJointSpeed<=8&&maxBallSpeed<=6;const geometryPass=finiteSamples&&flight.pass&&(!complete||coverage&&separated>0)&&!physical.length&&!contact.length&&continuous;return {pass:geometryPass&&!strict.length,geometryPass,coverage,separated,physical:physical.length,contact:contact.length,strict:strict.length,maxDepth,maxEndpointError,maxJointSpeed,maxBallSpeed,continuous,flightFrames:air.length,maxSeparation:Math.max(0,...air.map(s=>s.separation))};}
export function compareToss(a,b){const x=a.audit,y=b.audit;return Number(y.geometryPass)-Number(x.geometryPass)||x.physical-y.physical||x.contact-y.contact||Number(y.continuous)-Number(x.continuous)||x.maxDepth-y.maxDepth||x.maxEndpointError-y.maxEndpointError||y.separated-x.separated||x.strict-y.strict;}
