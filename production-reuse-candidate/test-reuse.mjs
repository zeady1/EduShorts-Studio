import assert from 'node:assert/strict';
import * as T from '../.vite-v319/deps/three.js';
import {solveInPlane,gaitReference,legReference,fingerReference,CharRig,GRIP_OBJECTS,realHand} from './reuse.mjs';
import {twoBone as old} from '../production-v353/retarget.mjs';
let ik=0,leg=0,stance=0,hand=0,prop=0,max=0;
for(const [a,b] of [[.38,.28],[.218,.247]]) for(let i=0;i<100;i++)for(const yaw of [0,.5,1,2,3,4]){
 const p=new T.Vector3(.2,1.1,.3),d=Math.abs(a-b)+.002+(a+b- Math.abs(a-b)-.004)*i/99,w=p.clone().add(new T.Vector3(Math.cos(yaw)*d,0,Math.sin(yaw)*d)),pole=new T.Vector3(0,-1,0),q=solveInPlane(p,w,a,b,pole);
 assert.ok(q);const err=q.distanceTo(old(p,w,a,b,pole));assert.ok(err<1e-10);max=Math.max(max,err);ik++;
}
assert.equal(solveInPlane(new T.Vector3(),new T.Vector3(4,0,0),.38,.28,new T.Vector3(0,-1,0)),null);
for(let i=0;i<400;i++)for(const face of [1,-1]){
 const p=[.02,.03],f=[(i%20-9.5)*.012,.35+Math.floor(i/20)*.012]; const r=legReference(p,f,.39,.37,face);assert.ok(r);assert.ok(Math.hypot(r.end[0]-f[0],r.end[1]-f[1])<1e-10);leg++;
}
for(const phase of [0,.5])for(let cycle=0;cycle<5;cycle++){
 let prev=null;for(let j=0;j<120;j++){
 const t=(cycle+j/120)*1.1,g=gaitReference(t,1.1,.62,.75,.11,phase),x=t*.75+g.x;
 if(g.stance){assert.equal(g.y,0);if(prev!==null){assert.ok(Math.abs(x-prev)<1e-10);stance++;}prev=x;}else{assert.ok(g.y>=0);prev=null;}
 }
}
for(const role of ['a','b'])for(let i=0;i<=195;i++){const v=fingerReference(i/100,role);assert.equal(v.length,14);assert.ok(v.every(Number.isFinite));const a=CharRig.fingerHand(v,1);assert.ok(a.length>0&&a.every(p=>typeof p.d==='string'&&!/NaN|Infinity/.test(p.d)));hand++;}
for(const p of Object.values(GRIP_OBJECTS)){const svg=p.draw('#222222',1);assert.ok(svg.length>10&&!/NaN|Infinity/.test(svg));prop++;}
assert.ok(Object.values(realHand(0,0,0,12,20)).every(s=>s.length>10&&!/NaN|Infinity/.test(s)));
console.log(JSON.stringify({ik,leg,stance,hand,prop,maxDifferenceFromLegacyM:max}));
