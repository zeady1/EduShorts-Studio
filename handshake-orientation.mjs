import {smooth} from './interaction.mjs';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);return n>1e-8?a.map(x=>x/n):null;};
export function projectedRoll(axis,from,to){const v=unit(axis);if(!v)return null;const project=a=>unit(a.map((x,i)=>x-dot(a,v)*v[i]));const a=project(from),b=project(to);return a&&b?Math.atan2(dot(v,cross(a,b)),dot(a,b)):null;}
export function handshakeReach(t){return smooth((t-1)/2)*(1-smooth((t-7.4)/1.6));}
export function orientationBlend(reach){return smooth(reach/.65);}
export function orientationOK(a,b,pa,pb){const A=unit(a),B=unit(b),P=unit(pa),Q=unit(pb);return !!(A&&B&&P&&Q&&A[1]>=.65&&B[1]>=.65&&dot(P,Q)<=-.65);}
