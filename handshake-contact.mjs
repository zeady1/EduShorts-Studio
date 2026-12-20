import {smooth} from './interaction.mjs';
const s=(t,a,b)=>smooth((t-a)/(b-a));
// Lift to a separated pose, then approach the opposite palm. Reverse on release.
export function contactSchedule(t){
 const approach=s(t,1,2.35)*(1-s(t,7.75,9));
 const close=s(t,2.35,3.5)*(1-s(t,6.5,7.75));
 const curl=s(t,2.85,3.5)*(1-s(t,6.5,7.05));
 const u=Math.max(0,Math.min(1,(t-3.5)/3));
 return {approach,close,curl,shake:.022*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u)**2,contact:t>=3.5&&t<=6.5};
}
// Non-intersecting poses outrank overlap, even if the overlap is very close.
// The full audit still enforces all the original thresholds.
export function contactRank(s){
 const d=s.details||{},o=d.orientation||[];
 const orientation=o.length===2?Math.max(0,.65-o[0].thumb[1])+Math.max(0,.65-o[1].thumb[1])+Math.max(0,.65+o[0].palm.reduce((v,x,i)=>v+x*o[1].palm[i],0)):2;
 const missed=Math.max(0,2-(d.digits?.[0]||0))+Math.max(0,2-(d.digits?.[1]||0));
 return 10000*(s.intersections>0)+40*s.intersections+10000*(s.selfHits?.some(x=>x.length)||false)+10000*(s.digitCross?.some(x=>x>0)||false)+10000*(s.endpointError>.003)+1000*orientation+1000*Math.max(0,(d.palm??.1)-.012)+100*missed+100*(d.palm??.1)+20*(d.gap??.1);
}
export function compareContact(a,b){return a.rank-b.rank;}
