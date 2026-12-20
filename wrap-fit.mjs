// V3.4.2 integration-only geometric grasp. No force-closure claim.
import {secureGrasp} from './grasp-fit.mjs';
export const PALM_OPPOSITION=-.15,THUMB_OPPOSITION=-.05;
const contact=g=>Number.isFinite(g)&&Math.abs(g)<=.003;
const dot=(a,b)=>a&&b?Math.max(-1,Math.min(1,a.reduce((s,v,i)=>s+v*b[i],0))):1;
// Directions are from the sphere centre to the nearest actual skin point.
// At least one contacting finger should oppose the palm and one the thumb.
export function enclosure(gaps,normals){
 const touching=[0,1,2].filter(i=>contact(gaps[i]));
 return {palmDot:touching.length?Math.min(...touching.map(i=>dot(normals?.[4],normals?.[i]))):1,
 thumbDot:touching.length?Math.min(...touching.map(i=>dot(normals?.[3],normals?.[i]))):1};
}
export function wrappedGrasp(m){
 if(!secureGrasp(m)||!m.normals?.every(n=>Array.isArray(n)&&n.length===3&&n.every(Number.isFinite)))return false;
 const e=enclosure(m.gaps,m.normals);return e.palmDot<=PALM_OPPOSITION&&e.thumbDot<=THUMB_OPPOSITION;
}
export function wrapLoss(m){
 if(!m.gaps?.every(Number.isFinite)||!m.normals?.every(n=>Array.isArray(n)&&n.every(Number.isFinite)))return Infinity;
 const g=m.gaps.map(Math.abs),f=g.slice(0,3).sort((a,b)=>a-b),p=g[4],th=g[3],depth=m.depth;
 // Keep tolerances hard in acceptance; allow tiny trial penetrations in the
 // numerical search so the solver can escape shallow local minima.
 const pair=(j,limit)=>Math.min(...[0,1,2].map(i=>.075*Math.max(0,dot(m.normals[j],m.normals[i])-limit)+6*Math.max(0,g[i]-.001)));
 return 35*depth+180*Math.max(0,depth-.0007)+12*p+24*Math.max(0,p-.0012)+6*th+12*Math.max(0,th-.0015)+5*f[0]+12*f[1]+.7*f[2]+pair(4,PALM_OPPOSITION-.12)+pair(3,THUMB_OPPOSITION-.12)+2*(m.crossings||0)+2*(m.pathCrossings||0)+.025*(m.anchorShift||0);
}
// Coordinate search plus coupled centre/flex proposals. Deterministic;
// repeated sweeps at each scale are unnecessary when the objective stalls.
export function refineWrap(seed,limits,steps,evaluate,passes=18,paired=true){
 const bound=(v,i)=>Math.max(limits[i][0],Math.min(limits[i][1],v));
 let x=seed.map(bound),m=evaluate(x),s=wrapLoss(m);const order=[12,13,14,9,10,11,0,1,2,3,4,5,6,7,8].filter(i=>i<x.length);
 for(let i=0;i<x.length;i++)if(!order.includes(i))order.push(i);
 const tryMove=(moves,k)=>{const y=x.slice();for(const [i,sign] of moves)y[i]=bound(y[i]+sign*steps[i]*k,i);if(y.every((v,i)=>v===x[i]))return;const ym=evaluate(y),ys=wrapLoss(ym);if(ys<s){x=y;m=ym;s=ys;}};
 for(let p=0;p<passes;p++){
  const k=Math.pow(.78,p);
  for(const i of order)for(const sign of [-1,1])tryMove([[i,sign]],k);
  // A centre movement can require a simultaneous bend to avoid crossing the
  // sphere. Sample this coupled direction rather than only single-axis steps.
  if(paired&&x.length>=15&&p%3===1){for(const [a,b] of [[12,13],[13,14],[13,9],[13,0],[13,3],[13,6]])for(const sign of [-1,1])for(const dir of [-1,1])tryMove([[a,sign],[b,dir]],k);}
 }
 return {x,m,score:s,pass:wrappedGrasp(m)};
}
