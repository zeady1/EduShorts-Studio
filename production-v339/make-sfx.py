"""Original procedural, quiet transition cues. No external sound assets."""
import math,wave,array,sys,json
p=json.load(open(sys.argv[1],encoding='utf-8'));rate=24000;length=p['duration'];step=length/len(p['shots']);a=array.array('h',[0])*(int(rate*length))
for k in range(len(p['shots'])):
 start=int(k*step*rate);freq=550 if k not in (6,8) else 310
 for j in range(min(int(rate*.18),len(a)-start)):
  t=j/rate;env=(1-math.exp(-t*120))*math.exp(-t*24);a[start+j]=int(2800*env*(math.sin(2*math.pi*freq*t)+.35*math.sin(2*math.pi*freq*1.5*t)))
with wave.open(sys.argv[2],'wb') as w:w.setparams((1,2,rate,len(a),'NONE','not compressed'));w.writeframes(a.tobytes())
