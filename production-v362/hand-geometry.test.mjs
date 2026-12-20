import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { handPaths, handlePaths, neutralHandRotation } from './vendor/stick-steel/lib/rig/hand.ts';
// The MIT rig defines cartoon digits as two links. This validates geometry, not physical finger contact.
test('fixed digit lengths and mirrored left/right geometry across 201 grip states', () => {
 const baseline=handPaths(0,'right');
 let count=0, maxLengthError=0, maxMirrorError=0;
 for(let i=0;i<=200;i++){
  const right=handPaths(i/200,'right'), left=handPaths(i/200,'left');
  for(let j=0;j<4;j++) for(let k=0;k<3;k++){
   const p=right.fingers[j][k], q=left.fingers[j][k];
   const e=p.clone().multiply(new Vector3(-1,1,1)).distanceTo(q);
   maxMirrorError=Math.max(maxMirrorError,e); assert.ok(e<1e-9); count++;
   if(k){const l=Math.abs(p.distanceTo(right.fingers[j][k-1])-baseline.fingers[j][k].distanceTo(baseline.fingers[j][k-1]));maxLengthError=Math.max(maxLengthError,l);assert.ok(l<1e-9);count++;}
  }
 }
 console.log(JSON.stringify({count,maxLengthError,maxMirrorError,scope:'geometry only; not physical finger contact'}));
});
test('closed handle pose preserves the same link lengths',()=>{
 for(const side of ['left','right']){
  const a=handPaths(0,side),b=handlePaths(side);
  for(let j=0;j<4;j++) for(let k=1;k<3;k++) assert.ok(Math.abs(a.fingers[j][k].distanceTo(a.fingers[j][k-1])-b.fingers[j][k].distanceTo(b.fingers[j][k-1]))<1e-9);
  const thumb=a.fingers[3][2].clone().sub(a.fingers[3][0]).applyQuaternion(neutralHandRotation(side));assert.ok(thumb.z>0);
 }
});
