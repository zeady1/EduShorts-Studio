import * as n from './skin.mjs'
import fs from 'node:fs'
let state=992,pool=[JSON.parse(fs.readFileSync(new URL("../production-v3707/candidate-1130.json",import.meta.url)))],best=Infinity
const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296),u=(a,b)=>a+(b-a)*random()
const bounds=[[.65,1.85],[-.86,.12],[0,0],[.53,.64],[-.22,.5],[-1,3.7],[1.15,1.5],[-1.55,-.8],[-1.55,-.8],[-1.55,-.8],[-1.15,1.15],[-.8,.8],[-.9,.9],[.12,.3]]
function evalPose(x){
const [gap,zOffset,yOffset,roll,elbow,offset,spacing,a,b,c,d,e,f,drop]=x
const curl=[a,.08,0,b,.08,0,c,.08,0,d,e,f]
const p={...n.seed,drop,gap,zOffset,yOffset,side:-1,rollA:roll,rollB:roll,elbow,offset,spacing,curlA:curl,curlB:curl}
const s=n.sample(5,p,n.layout(p)),g=s.details
const distances=[g.groups,g.other].flatMap(v=>v.slice(0,4).sort((a,b)=>a-b).slice(0,2))
const score=170*Math.abs(g.orientation[0].palm[1])+100*(s.selfHits.flat().length+s.digitCross.reduce((a,b)=>a+b,0))+s.endpointError*1000+20*Number(s.failures.some(x=>x.includes('orientation')))+(s.intersections?20+Math.sqrt(s.intersections):0)+g.palm*60+distances.reduce((a,x)=>a+Math.max(0,Math.min(.08,x)-.006)*32,0)
return {score,p,x,hits:s.intersections,palm:g.palm,digits:g.digits,fail:s.failures}
}
pool[0].x[0]=1.47;pool[0].x[3]=.573;pool[0]=evalPose(pool[0].x);for(let i=0;i<2000;i++){
const base=pool[Math.floor(random()**2*pool.length)]?.x,scale=.008+random()**3*.35
const x=bounds.map(([a,b],j)=>!base||i<1||i%17===0?u(a,b):Math.max(a,Math.min(b,base[j]+(random()<.43?u(-1,1)*(b-a)*scale:0))))
if(pool.some(v=>v.x.every((z,j)=>z===x[j])))continue
const r=evalPose(x)
pool.push(r);pool.sort((a,b)=>a.score-b.score);pool.length=Math.min(24,pool.length)
if(r.score<best){
best=r.score
fs.writeFileSync(new URL('./candidate-'+i+'.json',import.meta.url),JSON.stringify(r))
console.log(i,best,r.hits,r.palm,r.digits)
if(!r.fail.length&&r.score<.14)break
}
}