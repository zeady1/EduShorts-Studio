import * as n from './skin.mjs'
import fs from 'node:fs'
export const {p}=JSON.parse(fs.readFileSync(new URL('../production-v3707/candidate-1130.json',import.meta.url)))
export const run=(t,q)=>n.sample(t,q,n.layout(q))
export function level(t,q){
 let r={...q}
 for(let j=0;j<2;j++){
 const y=run(t,r).details.orientation[0].palm[1]
 r.rollA=r.rollB=r.rollA-y
 }
 return r
}
if(process.argv[1]?.endsWith('solve.mjs')){
for(let t of [1.8,2,2.2,2.35,2.7,3.1,3.3,3.45,6.7,7.5,8]){let s=run(t,p);console.log(t,s.failures,s.intersections)}
for(let t of [4.66,5,5.34]){
const r=level(t,p)
for(let gap of [1.38,1.41,1.43,1.45,1.47,1.5]){
const s=run(t,{...r,gap})
console.log(t,gap,s.intersections,s.details.palm.toFixed(4),s.details.orientation[0].palm[1].toFixed(4),s.details.digits,r.rollA.toFixed(4))
}
}
}