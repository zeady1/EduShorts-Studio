import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const ff='D:/ChatGPT/EduShorts-Remotion/node_modules/@remotion/compositor-win32-x64-msvc/'
const video='sleep24-preview.mp4'
const {streams}=JSON.parse(execFileSync(ff+'ffprobe.exe',['-v','error','-count_frames','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_read_frames,duration','-of','json',video]))
assert.equal(streams.length,1)
const s=streams[0]
assert.deepEqual([s.width,s.height,s.r_frame_rate,+s.duration,+s.nb_read_frames],[360,640,'30/1',60,1800])
const plan=read('sleep24.json'), words=read('captions.json')
assert.equal(plan.shots.length,12)
assert.equal(words.at(-1).endMs,60000)
words.forEach((w,i)=>assert(w.startMs===(words[i-1]?.endMs??0)&&w.endMs>w.startMs))
const sheet=[],cuts=[]
for(const [i,shot] of plan.shots.entries()){
 assert.equal(shot.from,150*i)
 assert.equal(shot.frames,150)
 assert.equal(words.filter(w=>w.startMs>=5000*i&&w.endMs<=5000*(i+1)).map(w=>w.text).join('').trim(),shot.say)
 sheet.push('decoded-'+i+'.jpg')
 for(const n of [i*150,i*150+149]){
  const file='edge-'+n+'.jpg'
  execFileSync(ff+'ffmpeg.exe',['-v','error','-y','-ss',(n/30).toFixed(6),'-i',video,'-frames:v','1',file])
  assert(fs.statSync(file).size>1000)
  cuts.push(file)
 }
}
const prev=f=>read('../production-v3724/'+f+'.json')
const fall=prev('fall/qa')
assert(fall.pass&&fall.results.length===6&&fall.profile.nativeMass&&fall.profile.self&&fall.profile.limits)
const walks=['left','right'].flatMap(side=>[0.6,0.8,1.05].map(mu=>prev('walk-'+side+mu)))
assert(walks.every(w=>w.pass&&Object.values(w.gates).every(Boolean)))
const push=prev('push-report')
assert(push.light.pass&&push.heavy.pass)
const browser=await chromium.launch({headless:true})
try{
 for(const [files,width,cols,out] of [[sheet,216,4,'review'],[cuts,144,6,'cuts']]){
 const page=await browser.newPage({viewport:{width:width*cols,height:width*16/9*files.length/cols}})
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat('+cols+','+width+'px)}img{width:100%}</style>'+files.map(f=>'<img src="data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')+'">').join(''))
 await page.screenshot({path:out+'.jpg',quality:94})
 await page.close()
 }
}finally{await browser.close()}
const summary={stream:s,shots:12,provisionalWords:words.length,fallCases:6,walkCases:6,walkScope:walks[0].scope,maxTransitionMM:1000*Math.max(...walks.map(w=>w.transitionJump)),pushMasses:[push.light.mass,push.heavy.mass],approval:false}
fs.writeFileSync('audit.json',JSON.stringify(summary,null,2))
console.log(summary)