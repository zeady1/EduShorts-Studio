// Motion capture directions are expressed in a body-relative basis; no source
// skeleton lengths, root translation, contact points or finger channels copied.
export const SOURCES=Object.freeze({pusher:{id:'81_05',path:'081/81_05.bvh',description:'CMU subject 81, push heavy object'},receiver:{id:'23_12',path:'023/23_12.bvh',description:'CMU subject 23, B during A stumbling into B'}});
export const PROFILES=Object.freeze([
 {id:'full-free-arms',a:.65,b:.65},{id:'balanced-free-arms',a:.48,b:.48},{id:'receiver-emphasis',a:.32,b:.60},{id:'pusher-emphasis',a:.60,b:.32},{id:'moderate',a:.32,b:.32},{id:'small',a:.20,b:.25},{id:'reference',a:0,b:0}
].map(Object.freeze));
export const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
export const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));
export const norm=v=>{const l=Math.hypot(...v);if(!Number.isFinite(l)||l<1e-9)throw Error('Degenerate capture direction');return v.map(x=>x/l);};
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function bodyBasis(right,left){const r=norm([right[0]-left[0],0,right[2]-left[2]]),u=[0,1,0],f=norm(cross(u,r));return [r,u,f];}
export function components(v,basis){const n=norm(v);return basis.map(b=>dot(n,b));}
export function sample(frames,x){if(frames.length<2)throw Error('Capture too short');const f=clamp(x)*(frames.length-1),i=Math.floor(f),k=f-i;return frames[i].map((v,j)=>norm(v.map((a,n)=>a*(1-k)+frames[Math.min(i+1,frames.length-1)][j][n]*k)));}
export function windowFor(frames,rate,role){
 if(frames.length<3||rate<=0)throw Error('Invalid capture frames');const width=Math.min(frames.length,Math.round(1.8*rate)+1);let best=-Infinity,start=0;
 for(let i=0;i+width<=frames.length;i+=Math.max(1,Math.round(rate/12))){let score=0;for(let j=i+1;j<i+width;j++){for(let k=0;k<4;k++)score+=Math.max(0,1-dot(frames[j][k],frames[j-1][k]));if(role==='pusher')score+=.0015*Math.max(0,frames[j][0][2]+frames[j][2][2]);}if(score>best){best=score;start=i;}}
 return {start,end:start+width-1,score:best};
}
export function control(t,isPusher,side,p){
 if(!p)return {weight:0,phase:0};
 if(isPusher){ // Right-hand contact and IK approach are never overwritten.
  if(side==='R')return {weight:p.a*pulse(t,4.36,4.75,5.05,5.8),phase:clamp((t-4.36)/1.44)};
  return {weight:p.a*pulse(t,.65,1.4,3.6,5.25),phase:clamp((t-.65)/4.6)};
 }
 return {weight:p.b*pulse(t,2.98,3.38,4.50,5.8),phase:clamp((t-2.98)/2.82)};
}
export function effect(a,b){let A=0,B=0;for(let i=0;i<a.length;i++){const ref=new Map(a[i].landmarks.map(v=>[v.id,v.position]));for(const v of b[i].landmarks){if(!/Palm2[LR]$/.test(v.id))continue;const old=ref.get(v.id);if(!old)throw Error('Missing comparison landmark');const d=Math.hypot(...sub(v.position,old));if(v.id.startsWith('A:'))A=Math.max(A,d);else B=Math.max(B,d);}}return {pusherPalmMax:A,receiverPalmMax:B,pass:A>=.03&&B>=.03};}
