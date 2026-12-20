// Local final mux, no TTS or paid API; inputs must be independently produced.
import fs from 'node:fs';import {spawnSync} from 'node:child_process';import {toSRT} from './timing.mjs';
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{encoding:'utf8'});if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr);return r.stdout;};
export function probe(file){return JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]));}
export function mux({plan,video,audio,out,srt}){
 if(plan.timingStatus!=='aligned'||!plan.narration?.file)throw Error('Aligned narration plan required');
 const v=probe(video),a=probe(audio);const vs=v.streams.find(s=>s.codec_type==='video'),as=a.streams.find(s=>s.codec_type==='audio');if(!vs||!as)throw Error('Missing input streams');
 for(const [name,info,stream] of [['video',v,vs],['audio',a,as]]){const d=Number(stream.duration??info.format.duration);if(!Number.isFinite(d)||Math.abs(d-plan.duration)>.075)throw Error(name+' duration mismatch: '+d);}
 fs.writeFileSync(srt,toSRT(plan),'utf8');run('ffmpeg',['-y','-v','error','-i',video,'-i',audio,'-i',srt,'-map','0:v:0','-map','1:a:0','-map','2:s:0','-c:v','copy','-c:a','aac','-c:s','mov_text','-metadata:s:s:0','language=ara','-movflags','+faststart',out]);return probe(out);
}
