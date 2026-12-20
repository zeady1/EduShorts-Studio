// Symmetric compact raised-cosine filtering of authored controls, not of final joints.
// Offline lookahead; no changes to applied force or planted foot targets.
export function smoothTrack(values,rate,radius){
 if(!values.length||!Number.isFinite(rate)||rate<=0||radius<0)throw Error('Invalid control track');
 const n=Math.ceil(radius*rate);if(!n)return values.map(v=>v.slice());
 const weights=Array.from({length:2*n+1},(_,i)=>.5+.5*Math.cos(Math.PI*(i-n)/(n+1)));
 const total=weights.reduce((a,b)=>a+b,0);
 return values.map((v,i)=>v.map((_,j)=>weights.reduce((s,w,k)=>s+w*values[Math.max(0,Math.min(values.length-1,i+k-n))][j],0)/total));
}
export function sampleTrack(track,t,rate=60){if(!track?.length)return null;const x=Math.max(0,Math.min(track.length-1,t*rate)),i=Math.floor(x),u=x-i;return track[i].map((v,j)=>v+(track[Math.min(i+1,track.length-1)][j]-v)*u);}
export function unwrapAngles(raw){let last=null;return raw.map(a=>{if(!Number.isFinite(a))return [last??0];if(last!==null)a+=2*Math.PI*Math.round((last-a)/(2*Math.PI));last=a;return [a];});}
