import {spherePath,ease} from './grip-geometry.mjs';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const DIGITS=[['Index','Index2'],['Middle1','Middle2'],['Ring1','Ring2'],['Thumb','Thumb2']];
export function mapNativeHand(bones,side){
 const byName=new Map(bones.map(b=>[b.name,b])); const get=n=>{const b=byName.get(n+side);if(!b)throw Error('Missing bone '+n+side);return b;};
 const descendant=(b,a)=>{for(let x=b;x;x=x.parent)if(x===a)return true;return false;};
 const forearm=get('LowerArm'),upper=get('UpperArm');
 if(!descendant(forearm,upper))throw Error('Disconnected arm');
 const fingers=DIGITS.map(([a,b])=>{const root=get(a),tip=get(b);if(!descendant(tip,root)||!descendant(root,forearm))throw Error('Disconnected digit '+a);return {name:a,root,tip};});
 const palms=['Palm1','Palm2','Palm3'].map(get);if(palms.some(b=>!descendant(b,forearm)))throw Error('Disconnected palm');
 return {forearm,upper,fingers,palms};
}
// Preserve the approved sphere path. Derive its turning angle, not its absolute
// XYZ coordinates: the target rig has different segment lengths and counts.
export function sourceCurl(){const p=spherePath(.32,0);const d=p.slice(1).map((v,i)=>v.map((x,j)=>x-p[i][j]));const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);return Math.acos(clamp(dot(d[0],d[1])/Math.hypot(...d[0])/Math.hypot(...d[1]),-1,1));}
export function curlAngle(amount,gain=1){return sourceCurl()*gain*ease(amount);}
export function testState(t){t=clamp(t,0,7.999999);const i=t<6?Math.floor(t/1.5):4;return {i,u:t-i*1.5,tag:['open-close','approach','grasp','carry-turn','release'][i]};}
export const duration=8;
