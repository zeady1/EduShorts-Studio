import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(fs.readFileSync(f+'.json'));
assert.equal(read('active-qa').pass,true);
const run=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror','-y',...args],{stdio:'inherit'});
for(const d of process.argv.slice(2)){
 assert(['left','right'].includes(d));
 const video=d+'.mp4';
 const [info]=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_streams','-of','json',video])).streams;
 assert.deepEqual([info.width,info.height,info.nb_read_frames,info.avg_frame_rate],[960,540,'480','60/1']);
 const checked=read(d+'0.8-projected'),rendered=read(d+'-mesh');
 assert.equal(rendered.length,480);
 let maxDifference=0;
 for(const [i,r] of rendered.entries()){
  assert.equal(r.i,i);
  assert.equal(r.meshAudit.intersections.length,0);
  assert(r.extent<1&&r.floor>=-.003&&r.gap<=.003);
  for(const b of Object.values(r.meshAudit.support))assert(b.slip<=.003);
  for(const field of ['coords','rotations'])r[field].flat().forEach((x,k)=>maxDifference=Math.max(maxDifference,Math.abs(x-checked[i][field].flat()[k])));
 }
 assert(maxDifference<1e-6);
 run('-i',video,'-vf','select=not(mod(n\\,24)),scale=288:162,tile=4x5','-frames:v','1',d+'-decoded.jpg');
 run('-i',video,'-vf','setpts=4*PTS','-r','15','-c:v','libx264','-preset','veryfast','-crf','17',d+'-slow.mp4');
 run('-i',d+'-slow.mp4','-vf','select=between(n\\,57\\,74)*not(mod(n\\,2))+between(n\\,228\\,260)*not(mod(n\\,5)),scale=288:162,tile=4x4','-frames:v','1',d+'-contact.jpg');
 fs.writeFileSync(d+'-verification.json',JSON.stringify({frames:480,width:960,height:540,fps:60,maxDifference,visualApproval:null}));
 console.log(d,'verified',maxDifference);
}

