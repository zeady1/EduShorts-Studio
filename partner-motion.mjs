import {smooth} from './interaction.mjs';
export const DURATION=10;
export const MODES=['handshake','handoff'];
const s=(t,a,b)=>smooth((t-a)/(b-a));
export function partnerState(t,mode){
 if(!MODES.includes(mode)||!Number.isFinite(t))throw Error('Invalid partner motion');t=Math.max(0,Math.min(DURATION,t));
 if(mode==='handshake'){
  const approach=s(t,1,3)*(1-s(t,7,9)),grip=s(t,2.6,3.5)*(1-s(t,6.5,7.4));
  const u=Math.max(0,Math.min(1,(t-3.5)/3));const shake=.065*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u)**2;
  return {t,tag:t<1?'ready':t<3.5?'approach':t<6.5?'shake':t<7.4?'open':t<9?'withdraw':'rest',reach:[approach,approach],grip:[grip,grip],shake,contact:t>=3.5&&t<=6.5,owner:null,centre:0};
 }
 const a=s(t,1,3.5),b=s(t,2,4),outA=s(t,6,8),outB=s(t,6.6,9);
 return {t,tag:t<1?'donor-hold':t<3.5?'donor-offer':t<4.7?'receiver-close':t<5.5?'dual-hold':t<6.6?'donor-release':t<9?'receiver-carry':'receiver-hold',reach:[a*(1-outA),b*(1-outB)],grip:[1-s(t,5.5,6.3),s(t,3.6,4.7)],shake:0,contact:t>=4.7&&t<=5.5,owner:t<4.7?'A':t<=5.5?'both':'B',centre:t<3.5?a:t<6.6?1:1-outB};
}
export function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
export function ballPath(state,parkA,centre,parkB){return state.t<3.5?mix(parkA,centre,state.centre):state.t<6.6?centre.slice():mix(parkB,centre,state.centre);}
export function partnerAudit(samples,mode){
 const failures=samples.filter(x=>x.failures.length),contact=samples.filter(x=>x.contact),tags=new Set(samples.map(x=>x.tag));
 const complete=samples.length>1&&tags.has(mode==='handshake'?'shake':'dual-hold')&&tags.has(mode==='handshake'?'rest':'receiver-hold');
 const max=k=>Math.max(0,...samples.map(s=>s[k]||0));
 const score=failures.length*100+max('endpointError')*2000+max('intersections')*30+max('ballDepth')*4000+Math.max(0,...contact.map(s=>s.contactGap||0))*1000+samples.reduce((a,s)=>a+(s.penalty||0),0)/Math.max(1,samples.length);
 return {pass:complete&&contact.length>0&&!failures.length,complete,samples:samples.length,failedFrames:failures.length,contactFrames:contact.length,contactFailed:contact.filter(x=>x.failures.length).length,maxEndpointError:max('endpointError'),maxIntersections:max('intersections'),maxBallDepth:max('ballDepth'),maxFootDrift:max('footDrift'),maxContactGap:Math.max(0,...contact.map(s=>s.contactGap||0)),score};
}
export const comparePartner=(a,b)=>Number(b.audit.pass)-Number(a.audit.pass)||a.audit.score-b.audit.score;
