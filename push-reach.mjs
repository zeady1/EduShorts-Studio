import {smooth,solveElbow} from './interaction.mjs';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),len=a=>Math.hypot(...a);
// Keep a small margin from both singularities; return the original miss instead
// of silently accepting a clipped target. A diagnostic pose never snaps to rest.
export function boundedReach(shoulder,target,l1,l2,pole,margin=.018){
 if(![...shoulder,...target,l1,l2,...pole].every(Number.isFinite)||Math.min(l1,l2)<=margin)throw Error('Invalid arm dimensions');
 const v=sub(target,shoulder),d=len(v),axis=d>1e-8?mul(v,1/d):[0,-1,0];
 const lo=Math.abs(l1-l2)+margin,hi=l1+l2-margin,dist=Math.max(lo,Math.min(hi,d));
 const end=add(shoulder,mul(axis,dist));
 let p=pole;const side=sub(p,mul(axis,dot(p,axis)));
 if(len(side)<1e-5){const basis=[[1,0,0],[0,1,0],[0,0,1]].sort((a,b)=>Math.abs(dot(axis,a))-Math.abs(dot(axis,b)));p=basis[0];}
 const elbow=solveElbow(shoulder,end,l1,l2,p);if(!elbow)throw Error('Bounded arm IK failed');
 return {end,elbow,miss:len(sub(end,target))};
}
const pulse=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a))**2;
export function effortPose(t,reach,z,heavy){
 const effort=pulse(t,3,5)-pulse(t,6,8),forward=Math.max(0,Math.min(.22,z));
 // Positive lean during push; negative during pull, continuous through holds.
 const shift=reach*((heavy?.045:.025)+.55*forward+(heavy?.055:.035)*effort);
 const pitch=reach*((heavy?.11:.075)+(heavy?.19:.13)*effort);
 const drop=reach*((heavy?.135:.095)+(heavy?.045:.025)*Math.abs(effort));
 return {bend:reach,shift,pitch,drop,effort};
}
// Blend from an actual native rest anchor to a separated approach point, then
// close to the knob. Keep position smooth and avoid resetting to rest on misses.
export function approachTarget(park,knob,reach,side,clearance=.12){
 const u=smooth(reach),lift=Math.sin(Math.PI*u);
 return park.map((x,i)=>x+(knob[i]-x)*u+side[i]*clearance*lift+(i===2?-.10*lift:i===1?.035*lift:0));
}
