import * as n from './skin.mjs'
import fs from 'node:fs'
const baseline=JSON.parse(fs.readFileSync(new URL('../production-v3704/raw/cartoon/contact-report.json',import.meta.url))).results[56]
console.log(baseline.skin.details)
export function pairs(){
const [a,b]=n.actors.map(x=>x.a.geometry()),hits={}
for(const [i,f] of a.entries())for(const [j,g] of b.entries())if(f.box.intersectsBox(g.box)&&(n.edgeCross(f.pts,g.pts)||n.edgeCross(g.pts,f.pts)))(hits[f.label+'-'+g.label]??=[]).push([i,j])
return hits
}
for(let flex of [-.6,-.3,0,.3])for(let gap of [.85,1.05,1.25]){
const curl=[flex,0,0,flex,0,0,flex,0,0,0,0,0]
let p={...n.seed,offset:2,spacing:1.3,side:-1,elbow:0,rollA:.55,rollB:.55,zOffset:-.22,gap,curlA:curl,curlB:curl}
const a=n.sample(56/12,p,n.layout(p))
console.log(flex,gap,a.intersections,Object.keys(pairs()).join(','),a.details.groups.map(x=>Math.round(1000*x)).join('/'),a.selfHits.flat().length,a.digitCross)
}