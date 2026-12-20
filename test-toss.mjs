import assert from 'node:assert/strict';
import {TOSS_DURATION,RELEASE,DT,SPEEDS,hermite,sampleFlight,tossState,tossAudit,compareToss} from './toss-motion.mjs';
// Analytic fixture ONLY. The runtime uses Rapier, not this parabola.
let checks=0;const check=(v,msg)=>{assert.ok(v,msg);checks++;};const close=(a,b,tol=1e-7)=>Math.hypot(...a.map((v,i)=>v-b[i]))<tol;
for(const speed of Object.values(SPEEDS)){
 const start=[-.5,1.4,.45],duration=2*speed/9.81,initial=[0,speed,0],end=start.slice(),finalVelocity=[0,-speed,0];const at=t=>[start[0],start[1]+speed*t-4.905*t*t,start[2]];
 const frames=Array.from({length:Math.floor(duration/DT)+1},(_,i)=>({t:i*DT,p:at(i*DT)}));frames.push({t:duration,p:end});const f={start,end,initial,finalVelocity,duration,dt:DT,frames,pass:true};
 const p={ready:[-.5,1.2,.39],wind:[-.5,1.08,.45],stop:[-.5,1.08,.45],windTime:.35,stopTime:.38,withdraw:[-.1,-.45,0],openFraction:.14,closeFraction:.14};const catchT=RELEASE+duration;
 check(close(sampleFlight(f,0),start));check(close(sampleFlight(f,duration),end));check(Math.abs(sampleFlight(f,duration/2)[1]-at(duration/2)[1])<.0001);
 for(const t of [RELEASE,catchT,RELEASE-p.windTime,catchT+p.stopTime,6.5]){const a=tossState(t-1e-6,p,f),b=tossState(t+1e-6,p,f);check(close(a.c,b.c,1e-5),'ball position continuous');check(close(a.target,b.target,1e-5),'hand target continuous');check(Math.abs(a.grip-b.grip)<1e-5,'grip continuous');}
 check(tossState(RELEASE-1e-6,p,f).held);check(!tossState(RELEASE+.01,p,f).held);check(tossState(catchT,p,f).held);check(tossState(catchT,p,f).grip===1);const mid=tossState(RELEASE+duration/2,p,f);check(mid.grip===0);check(Math.hypot(...mid.target.map((v,i)=>v-mid.c[i]))>.4);check(close(mid.c,sampleFlight(f,duration/2)));
 const eps=1e-5;for(const [t,vel] of [[RELEASE,initial],[catchT,finalVelocity]]){const a=tossState(t-eps,p,f).c,b=tossState(t+eps,p,f).c;check(close(b.map((v,i)=>(v-a[i])/(2*eps)),vel,.03),'velocity match');}
 const samples=Array.from({length:481},(_,i)=>{const s=tossState(i/60,p,f);return {...s,physical:[],depth:0,endpointError:0,contact:true,strict:true,separation:s.held?0:Math.hypot(...s.target.map((v,j)=>v-s.c[j])),joints:[s.target]};});const good=tossAudit(samples,f);check(good.pass);check(good.geometryPass);check(!tossAudit(samples,{pass:false}).pass);check(!tossAudit(samples.map(s=>({...s,separation:0})),f).geometryPass);check(!tossAudit(samples.map(s=>({...s,contact:false})),f).geometryPass);check(!tossAudit(samples.map(s=>({...s,physical:['collision']})),f).geometryPass);check(!tossAudit(samples.map(s=>({...s,strict:false})),f).pass);check(tossAudit(samples.map(s=>({...s,strict:false})),f).geometryPass);check(compareToss({audit:good},{audit:tossAudit(samples.map(s=>({...s,physical:['collision']})),f)})<0);
 for(let i=0;i<=480;i++){const s=tossState(i/60,p,f);check(s.grip>=0&&s.grip<=1&&s.c.every(Number.isFinite));}
}
console.log(`PASS: ${checks} synthetic toss timeline, sample interpolation, velocity continuity, free-flight separation and QA gate assertions; no Rapier/GLB runtime exercised`);
