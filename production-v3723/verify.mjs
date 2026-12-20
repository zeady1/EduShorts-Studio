import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {room} from './room.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f)),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const search=read('../production-v3720/search.json'),q=read('qa.json'),timing=read('timeline.json'),motion=read('continuity.json')
assert(search.chosen.calibrated&&search.chosen.audit.pass&&search.chosen.audit.samples===601&&search.paths===49)
assert.equal(hash('review.mp4'),timing.clips[0].sha256.toLowerCase())
const streams=read('probe.json').streams
assert(streams.length===1&&streams[0].codec_name==='h264'&&streams[0].r_frame_rate==='24/1'&&+streams[0].nb_frames===240&&+streams[0].duration===10)
const result={videoSHA256:hash('standing.mp4'),styles:{},cachedScenarios:motion.cached.length,productionApproved:false}
for(const style of ['cartoon','advanced-stickman']){
 const root='../production-v3722/',m=read(root+'raw/'+style+'/meta.json')
 assert(m.qa.pass&&m.qa.nativeSearch==='full'&&m.qa.invalidGripSamples===0&&m.qa.artGripSamples===146)
 assert.deepEqual(m.qa.nativePlanAudit,search.chosen.audit)
 assert(q[style].pass&&q.stance[style].pass&&q.stance[style].checks===960&&q.skin.pass)
 const tracks=read(style+'-track.json')
 assert(tracks.samples.length===240&&tracks.samples.filter(x=>x.active).length===73)
 for(const x of tracks.samples.filter(x=>x.active))assert(x.min_clearance>0&&x.min_clearance<.003)
 const stage=room(m,new Float32Array(Uint8Array.from(fs.readFileSync(root+style+'.bin')).buffer))
 assert(stage.objects===17&&stage.clearance>0)
 result.styles[style]={...q[style+'Binding'],propCount:stage.objects,conservativeClearanceM:stage.clearance,wrists:motion.styles[style].map(x=>x.summary)}
}
console.log(JSON.stringify(result,null,2))