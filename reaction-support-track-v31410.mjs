import {smoothTrack} from './reaction-smoothing-v3149.mjs';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Each constraint contains the actual uncorrected torso projection and the
// bounding box of the foot/feet classified as grounded by the unchanged QA.
export function supportDistance(v,c){if(!c)return 0;return Math.hypot(...v.map((x,j)=>{const q=x+c.point[j];return Math.max(0,c.min[j]-q,q-c.max[j]);}));}
export function projectSupport(v,c,margin=.15,limits=[.23,.19]){
 let x=v.map((q,j)=>clamp(q,-limits[j],limits[j]));if(!c)return x;
 // Projection onto the rounded rectangle (distance to actual support <= margin).
 // Alternate with correction limits; infeasible points remain visible to QA.
 for(let k=0;k<12;k++){
  const p=x.map((q,j)=>q+c.point[j]),nearest=p.map((q,j)=>clamp(q,c.min[j],c.max[j])),delta=p.map((q,j)=>q-nearest[j]),d=Math.hypot(...delta);
  if(d<=margin+1e-10)break;
  x=x.map((q,j)=>clamp(q-delta[j]*(1-margin/d),-limits[j],limits[j]));
 }return x;
}
export function fitSupportTrack(raw,constraints,{rate=60,radius=.15,margin=.15,spread=.10,iterations=24,finish=.025}={}){
 if(raw.length!==constraints.length||!raw.length)throw Error('Invalid support constraints');
 const base=smoothTrack(raw,rate,radius);let x=base.map(v=>v.slice());
 // Spread each needed physical correction over adjacent frames BEFORE its
 // support change; no changes to foot targets, thresholds or sampled QA.
 for(let k=0;k<iterations;k++){
  const changes=x.map((v,i)=>projectSupport(v,constraints[i],margin).map((q,j)=>q-v[j]));
  const distributed=smoothTrack(changes,rate,spread);
  x=x.map((v,i)=>v.map((q,j)=>clamp(q+distributed[i][j]*.90+(base[i][j]-q)*.015,j===0?-.23:-.19,j===0?.23:.19)));
 }
 return smoothTrack(x,rate,finish);
}
