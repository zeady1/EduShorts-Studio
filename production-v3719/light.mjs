import * as T from '../.vite-v319/deps/three.js'
import assert from 'node:assert/strict'
const daylight=new T.Vector3(-.55,.8,.65).normalize()
export function shade(facing,up,view){
 const right=new T.Vector3().crossVectors(up,view).normalize()
 const edge=daylight.dot(right)
 const exposure=daylight.dot(facing.clone().normalize())
 const density=.116-.071*exposure
 return {left:density+.053*edge,right:density-.053*edge,exposure}
}
const normal=new T.Vector3(6.9,1.8,2.9).normalize(),up=new T.Vector3(0,1,0)
export function testLight(){
 const samples=[0,45,90,135,180].map(a=>shade(new T.Vector3(0,0,1).applyAxisAngle(up,a*Math.PI/180),up,normal))
 assert(samples.every(x=>Object.values(x).every(Number.isFinite)))
 assert(new Set(samples.map(x=>x.exposure.toFixed(5))).size===5)
 assert(samples[0].left<samples[4].left&&samples[0].right<samples[4].right)
 return samples
}