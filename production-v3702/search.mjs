import fs from 'node:fs'
import {Vector3} from '../.vite-v319/deps/three.js'
const src=fs.readFileSync(new URL('./native-handshake-handshake-bounded.generated.mjs',import.meta.url),'utf8')
const file=new URL('./evaluated.mjs',import.meta.url)
if(!fs.existsSync(file))fs.writeFileSync(file,src.slice(0,src.indexOf('const first=plans'))+'export {seed,staticAssess,sample,layout,actors,shapes,contactRank};')
export const n=await import(file)
if(process.argv[1].endsWith('search.mjs')){
let pool=[],state=7834
const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
function test(p){
 const s=n.sample(4.25,p,n.layout(p)),d=s.details,[a,b]=d.orientation
 const dot=a.palm.reduce((v,x,i)=>v+x*b.palm[i],0)
 const centres=n.actors.map(x=>{let pts=x.a.geometry().filter(g=>g.label===4).flatMap(g=>g.pts);return pts.reduce((v,x)=>v.add(x),new Vector3()).divideScalar(pts.length)})
 const dist=centres[0].distanceTo(centres[1])
 const score=100*(s.selfHits.some(x=>x.length)||s.digitCross.some(Boolean)||s.endpointError>.003)+Math.min(3,s.intersections*.09)+10*d.palm+4*d.gap+2*dist+.11*d.digits.reduce((v,x)=>v+Math.max(0,2-x),0)+2*(Math.max(0,dot+.67)+Math.max(0,.67-a.thumb[1])+Math.max(0,.67-b.thumb[1]))+Number(!!s.failures.length)
 pool.push({score,p,d,dot,dist,hits:s.intersections,fail:s.failures})
 pool.sort((a,b)=>a.score-b.score);pool.length=Math.min(20,pool.length)
}
for(let side of [-1,1])for(let gap of [.1,.6,1.1,1.6])for(let zOffset of [-.9,-.45,0,.45,.9])for(let roll of [-.55,0,.55])test({...n.seed,side,offset:side*.85,gap,zOffset,rollA:roll,rollB:roll})
console.log(JSON.stringify(pool[0]))
for(let i=0;i<1100;i++){
 let p={...pool[Math.floor(rand()*pool.length)].p}
 const r=rand()**2*.48+.012
 for(let k of ['rollA','rollB','gap','zOffset','yOffset','elbow','spacing','drop','offset'])if(rand()<.32)p[k]+=(rand()-.5)*r*2
 if(rand()<.2)p[rand()<.5?'curlA':'curlB']=n.shapes[Math.floor(rand()*4)]
 if(p.spacing<1.1||p.spacing>1.75||p.drop<.06||p.drop>.45||p.gap<0||Math.abs(p.yOffset)>.35)continue
 test(p)
 if(i%100===99||!pool[0].fail.length){console.log(i,JSON.stringify(pool[0]));fs.writeFileSync(new URL('./pool-'+i+'.json',import.meta.url),JSON.stringify(pool));if(!pool[0].fail.length)break}
}
}