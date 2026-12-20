"""Last-stage audio mixer. No TTS calls. Takes verified word timings + user-owned narration."""
import argparse,json,subprocess as sp,tempfile,pathlib,math,re
p=argparse.ArgumentParser();p.add_argument('video');p.add_argument('narration');p.add_argument('words');p.add_argument('output');p.add_argument('--sfx');p.add_argument('--font',default='Noto Sans Arabic');a=p.parse_args()
def probe(path):return json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',path],text=True))
v=probe(a.video);n=probe(a.narration);duration=float(v['format']['duration']);audio_duration=float(n['format']['duration']);assert not any(s['codec_type']=='audio' for s in v['streams']),'Clean silent video required';assert any(s['codec_type']=='audio' for s in n['streams']),'Narration audio required';assert audio_duration<=duration+.10,'Narration too long; retime scenes before mixing';assert re.fullmatch(r'[\w .-]+',a.font),'Invalid font name'
data=json.load(open(a.words,encoding='utf-8'));assert data['timingStatus'] in ('verified','synthetic-test'),'Actual verified timing required for production';words=data['words'];assert words
prev=0
def stamp(x):
 ms=round(x*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'
with tempfile.TemporaryDirectory() as tmp:
 for i,w in enumerate(words):
  s,e=w['start'],w['end'];assert math.isfinite(s) and math.isfinite(e) and prev<=s<e<=min(duration,audio_duration)+.01,'Invalid word timing';assert len(w['word'].split())==1 and not any(c in w['word'] for c in '\n\r<>'),'One word per caption';prev=e
  with open(pathlib.Path(tmp)/'words.srt','a',encoding='utf-8') as f:f.write(f'{i+1}\n{stamp(s)} --> {stamp(e)}\n{w["word"]}\n\n')
 args=['ffmpeg','-y','-v','error','-i',str(pathlib.Path(a.video).resolve()),'-i',str(pathlib.Path(a.narration).resolve())];mix='[1:a]highpass=f=75,loudnorm=I=-16:TP=-1.5:LRA=9,apad[a]'
 if a.sfx:args+=['-i',str(pathlib.Path(a.sfx).resolve())];mix='[1:a]highpass=f=75,loudnorm=I=-16:TP=-1.5:LRA=9,apad[voice];[2:a]volume=0.20,apad[sfx];[voice][sfx]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.84[a]'
 args+=['-filter_complex',mix,'-map','0:v','-map','[a]','-vf',f"subtitles=words.srt:force_style='FontName={a.font},FontSize=24,Alignment=2,MarginV=85,Outline=2'",'-c:v','libx264','-preset','fast','-crf','18','-c:a','aac','-b:a','160k','-t',str(duration),'-movflags','+faststart',str(pathlib.Path(a.output).resolve())];sp.run(args,cwd=tmp,check=True)
out=probe(a.output);assert any(s['codec_type']=='audio' for s in out['streams']);assert abs(float(out['format']['duration'])-duration)<.1;print(json.dumps({'pass':True,'words':len(words),'duration':duration,'timingStatus':data['timingStatus'],'speechCertified':False},ensure_ascii=False))
