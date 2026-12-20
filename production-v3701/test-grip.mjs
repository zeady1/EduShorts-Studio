import {wristTargetForGrip3D} from './posecraft-grip.mjs';
import {Vector3,Quaternion} from '../.vite-v319/deps/three.js';
import assert from 'node:assert/strict';
let checks=0,maxError=0;
for(let i=0;i<360;i++)for(const scale of [.5,1,2]){
 const q=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),i*Math.PI/180),g={position:[.06,.01,0],rotation:[0,0,0,1]},target={position:[.3,.8,.2],rotation:q.toArray()};
 const w=wristTargetForGrip3D(g,target,scale),actual=new Vector3(...g.position).multiplyScalar(scale).applyQuaternion(new Quaternion(...w.rotation)).add(new Vector3(...w.position));
 const error=actual.distanceTo(new Vector3(...target.position));maxError=Math.max(maxError,error);assert.ok(error<1e-9);checks++;
}
console.log(JSON.stringify({pass:true,checks,maxError}));
