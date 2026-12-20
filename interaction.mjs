export const DURATION=12;
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),len=a=>Math.hypot(...a);
export const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
// Analytic two-segment IK with an explicit elbow pole. No bone translations or stretching.
export function solveElbow(shoulder,target,l1,l2,pole){
 const v=sub(target,shoulder),d=len(v);if(d<1e-8||d>l1+l2-1e-5||d<Math.abs(l1-l2)+1e-5)return null;
 const axis=mul(v,1/d),side=sub(pole,mul(axis,dot(pole,axis))),n=len(side);if(n<1e-7)return null;
 const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));return add(shoulder,add(mul(axis,x),mul(side,h/n)));
}
// Object is stationary on table until closure; lowering ends before opening.
export function timeline(t){
 t=Math.min(DURATION,Math.max(0,t));
 if(t<1)return {tag:'ready',approach:0,grip:0,lift:0,held:false};
 if(t<3){const u=(t-1)/2;return {tag:'approach',approach:smooth(u),grip:smooth((u-.25)/.75),lift:0,held:false};}
 if(t<5)return {tag:'lift',approach:1,grip:1,lift:smooth((t-3)/2),held:true};
 if(t<7)return {tag:'hold',approach:1,grip:1,lift:1,held:true};
 if(t<9)return {tag:'lower',approach:1,grip:1,lift:1-smooth((t-7)/2),held:true};
 if(t<11){const u=1-(t-9)/2;return {tag:'release',approach:smooth(u),grip:smooth((u-.25)/.75),lift:0,held:false};}
 return {tag:'rest',approach:0,grip:0,lift:0,held:false};
}
