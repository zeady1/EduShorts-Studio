// Coordinates in the actor's local ground frame, before group placement.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
export function supportCorrection(point,boxes,lifts){
 const weights=lifts.map(v=>smooth(v/.009));
 const lo=[0,1].map(j=>Math.min(boxes[0].min[j],boxes[1].min[j]));
 const hi=[0,1].map(j=>Math.max(boxes[0].max[j],boxes[1].max[j]));
 // Blend the double-foot support into the planted-foot support before lift-off.
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){const w=weights[i]*(1-weights[1-i]);lo[j]+=(boxes[1-i].min[j]-lo[j])*w;hi[j]+=(boxes[1-i].max[j]-hi[j])*w;}
 const margins=[.045,.060],limits=[.23,.19];
 return point.map((v,j)=>clamp(clamp(v,lo[j]-margins[j],hi[j]+margins[j])-v,-limits[j],limits[j]));
}
export function pressFollow(z,reach,effort,gain=1){return .045*effort+Math.min(.19,Math.max(0,z)*gain)*reach;}
// Withdrawal is an authored reachable path, not a waiver of contact error.
export function retreatGoal(shoulder,goal,l1,l2,margin=.014){const v=goal.map((x,i)=>x-shoulder[i]),d=Math.hypot(...v),limit=l1+l2-margin;return d>limit?shoulder.map((x,i)=>x+v[i]*limit/d):goal.slice();}
