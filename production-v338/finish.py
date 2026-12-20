"""Local finishing pass: add shot headings, without touching the existing renderer."""
import json,sys,subprocess as sp
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
plan,src,dst,font_path=sys.argv[1:5];p=json.load(open(plan,encoding='utf-8'));fps=p['fps'];W,H=360,640
font=ImageFont.truetype(font_path,25);small=ImageFont.truetype(font_path,13)
labels=[]
for i,s in enumerate(p['shots']):
 im=Image.new('RGBA',(W,120));d=ImageDraw.Draw(im);d.rounded_rectangle((15,14,W-15,98),radius=16,fill=(21,41,54,245));d.text((W/2,38),s['heading'],font=font,fill=(255,244,218),direction='rtl',language='ar',anchor='mm');d.text((W/2,78),f'24 H  •  {i+1:02d} / {len(p["shots"]):02d}',font=small,fill=(123,226,211),anchor='mm');labels.append(im)
read=sp.Popen(['ffmpeg','-v','error','-i',src,'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=sp.PIPE)
write=sp.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',dst],stdin=sp.PIPE)
n=0;size=W*H*3;shot_frames=p['duration']*fps//len(labels)
while True:
 b=read.stdout.read(size)
 if not b:break
 if len(b)!=size:raise RuntimeError('Incomplete video frame')
 im=Image.frombytes('RGB',(W,H),b).convert('RGBA');im.alpha_composite(labels[min(n//shot_frames,len(labels)-1)],(0,0));write.stdin.write(im.convert('RGB').tobytes());n+=1
write.stdin.close();assert write.wait()==0 and read.wait()==0 and n==p['duration']*fps;print('PASS',n,'finished frames')
