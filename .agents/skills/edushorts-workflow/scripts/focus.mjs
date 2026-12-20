import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
const project='D:/ChatGPT/ThreeJS/EduShorts-v3.69'
const roots={p:project+'/.agents/skills',h:'D:/ChatGPT/ThreeJS_ExternalProjects/HandContact/blender-procedural-animation-skill/blender-procedural-animation-skill-main/skills',r:'D:/ChatGPT/EduShorts-Remotion/.agents/skills',u:path.join(os.homedir(),'.agents/skills')}
const base='p/edushort-character-production '
const routes={
 hands:base+'p/bug-reproduction h/three-d-hands-contacts u/2d-character-rig-animation',
 motion:base+'p/physics-tuning h/three-d-body-animation p/test-planning',
 art:base+'p/create-game-assets u/character-design-continuity u/2d-character-rig-animation',
 review:'p/visual-testing p/risk-based-testing h/three-d-quality-review h/three-d-staging',
 captions:'r/remotion-best-practices r/remotion-captions',
 render:'r/remotion-license r/remotion-render p/visual-testing'
}
const [mode,raw]=process.argv.slice(2)
assert(Object.hasOwn(routes,mode),'Choose '+Object.keys(routes).join(', '))
for(const item of routes[mode].split(' ')){
 const [key,name]=item.split('/')
 const file=path.join(roots[key],name,'SKILL.md')
 assert(fs.statSync(file).isFile(),file)
 console.log(file)
}
if(mode==='hands'){
 assert(raw,'Specify a versioned raw folder')
 for(const style of ['cartoon','advanced-stickman']){
  const read=name=>JSON.parse(fs.readFileSync(path.resolve(project,raw,style,name+'.json'),'utf8'))
  const {qa,results}=read('contact-report'),report=read('report'),track=read('track')
  assert(qa.style===style && results.length===qa.frames && track.samples.length===results.length && track.fps>0)
  const active=results.filter((x,i)=>{
   assert(x.skin.track.frame===i && Math.abs(x.t-i/track.fps)<1e-6)
   assert.deepEqual(track.samples[i],x.skin.track)
   return x.skin.track.active
  })
  assert(active.length>0 && active.length===qa.retarget.contactFrames)
  const missing=active.filter(x=>!Number.isFinite(x.skin.track.min_clearance)).length
  const failed=results.filter(x=>x.nativeFailures.length).length
  const anchors=active.filter(x=>!Number.isFinite(x.skin.anchorGapM)||x.skin.anchorGapM>.003).length
  assert(failed===report.nativeFailures && missing===report.missingClearance && anchors===report.anchorFailures)
  const worst=active.reduce((a,b)=>a.skin.anchorGapM>=b.skin.anchorGapM?a:b)
  const frames=[...new Set([active[0],worst,active.at(-1)].flatMap(x=>[-1,0,1].map(d=>x.skin.track.frame+d)))].filter(i=>i>=0&&i<results.length).sort((a,b)=>a-b)
  console.log({style,search:qa.nativeSearch,frames,failed,anchors,missing,worstFrame:worst.skin.track.frame,worstMM:1000*worst.skin.anchorGapM,physical:report.physical})
  if(failed||anchors||missing||report.angleFailures||report.crossingFrames||!qa.pass||!report.pass||report.physical!=='verified'||qa.nativeSearch!=='full')process.exitCode=2
 }
}
