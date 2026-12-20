import fs from 'node:fs'
import {actors,layout,sample} from '../production-v3708/skin.mjs'
import {measure} from '../production-v3704/measure.mjs'
import {contactSchedule} from '../handshake-contact.mjs'
const {p}=JSON.parse(fs.readFileSync(new URL('../production-v3708/candidate-1380.json',import.meta.url)))
for(const c of [p.curlA,p.curlB]){c[0]=-1.25;c[3]=-1.48}
p.gap=1.396;p.rollA=p.rollB=.57243
const test=(t,q)=>{
 const s=sample(t,q,layout(q)),m=measure({actorsRaw:actors},s,t,0)
 const delta=m.track.point.map((x,i)=>x-m.track.anchor[i])
 return {delta,s,m}
}
const first=test(3.5,p)
console.log('initial',first.delta,first.s.failures)
const table=[]
for(const t of [4.6666667,5,5.3333333]){
const q={...p}
for(let i=0;i<6;i++){
const {delta,s,m}=test(t,q)
const [x,y,z]=delta.map((d,j)=>d-first.delta[j])
console.log(t,i,s.intersections,m.anchorGapM.toFixed(5),s.details.palm.toFixed(5),s.details.digits,delta.map(v=>Math.round(1e5*v)))
if(i===5)break
q.gap+=x/.19;q.zOffset-=z/.38;q.yOffset-=y/.38
q.rollA=q.rollB=q.rollA-s.details.orientation[0].palm[1]*1.15
}
table.push({shake:contactSchedule(t).shake,q})
}
fs.writeFileSync(new URL('./keys.json',import.meta.url),JSON.stringify(table,null,2),{flag:'wx'})