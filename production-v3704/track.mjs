import fs from 'node:fs'
for(const style of ['cartoon','advanced-stickman']){
const dir=new URL('./raw/'+style+'/',import.meta.url)
const {results,qa}=JSON.parse(fs.readFileSync(new URL('contact-report.json',dir)))
const samples=results.map(x=>x.skin.track)
const active=results.filter(x=>x.skin.track.active).map(x=>x.skin)
const track={schema_version:1,units:'m',fps:12,position_tolerance:.003,angle_tolerance_degrees:.035*180/Math.PI,penetration_tolerance:.003,require_clearance:true,samples}
const angular=x=>Math.acos(Math.max(-1,Math.min(1,x.track.normal.reduce((v,y,i)=>v+y*x.track.expected_normal[i],0))))
const report={nativeFailures:qa.nativeFailureFrames,anchorFailures:active.filter(x=>x.anchorGapM>.003).length,angleFailures:active.filter(x=>angular(x)>.035).length,missingClearance:active.filter(x=>!Number.isFinite(x.track.min_clearance)).length,minGap:Math.min(...active.map(x=>x.anchorGapM)),maxGap:Math.max(...active.map(x=>x.anchorGapM)),worldTangentChange:Math.max(...active.map(x=>x.slipWorldM)),thumbMin:Math.min(...active.flatMap(x=>x.o.map(y=>y.thumb[1]))),digits:[...new Set(active.map(x=>x.details.digits.join('/')))],crossingFrames:results.filter(x=>x.skin.intersections).length,physical:'unverified',visualApproved:false,pass:false}
for(const [name,data] of Object.entries({track,report}))fs.writeFileSync(new URL(name+'.json',dir),JSON.stringify(data,null,2),{flag:'wx'})
console.log(style,report)
}