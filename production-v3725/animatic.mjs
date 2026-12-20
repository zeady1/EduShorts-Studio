import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import * as T from '../.vite-v319/deps/three.js'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const ff='D:/ChatGPT/EduShorts-Remotion/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
const read=f=>JSON.parse(fs.readFileSync(f))
const plan=read('sleep24.json'),m=read('../production-v3724/poses/meta.json'),captions=read('captions.json')
const data=new Float32Array(Uint8Array.from(fs.readFileSync('../production-v3724/poses/vertices.bin')).buffer)
const atlas=fs.readFileSync('../production-v349/art/cartoon.png')
const offsets=[];let k=0
for(const p of m.parts){offsets.push(k);k+=3*p.count}
const poses=m.frames.map((f,n)=>{
 const c=new T.PerspectiveCamera(m.fov,9/16,.05,60)
 c.position.fromArray(f.camera.position);c.lookAt(...f.camera.target);c.updateMatrixWorld()
 return f.visibleParts.filter(i=>m.parts[i].tag==='recipient').map(i=>{
 const p=m.parts[i]
 const q=Array.from({length:4},(_,j)=>new T.Vector3().fromArray(data,n*k+offsets[i]+3*j).project(c))
 return {name:p.name,uv:p.uv,pts:q.map(v=>[180+180*v.x,320-320*v.y]),z:q[0].z}
 }).sort((a,b)=>b.z-a.z)
})
const browser=await chromium.launch({args:['--disable-gpu']})
try{
const page=await browser.newPage()
await page.setContent('<canvas width="360" height="640"></canvas>')
await page.evaluate(async({src,poses,plan,captions})=>{
 const img=new Image();img.src=src;await img.decode()
 const c=document.querySelector('canvas'),g=c.getContext('2d'),PI=Math.PI
 function box(x,y,w,h,fill,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()}
 function ellipse(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill()}
 function line(a,b,x,y,col,w=2){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke()}
 function label(s,x,y,size,color,max=318){
  g.font='bold '+size+'px Arial';g.fillStyle=color;g.textAlign='center';g.direction='rtl'
  if(g.measureText(s).width>max)throw Error('overflow '+s)
  g.fillText(s,x,y)
 }
 const ar=x=>String(x).replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n])
 const sky='#101d35',sun='#ffca69',ice='#88ecdf',white='#fff9ed',coral='#ff8a76'
 const topics=['ليلة بلا نوم','ليلة بلا نوم','داخل الدماغ','داخل الدماغ','الذاكرة','المزاج','النوم الخاطف','على الطريق','على الطريق','السلامة','النوم الكافي','النوم الكافي']
 const art=(s,j,t)=>{
 const accent=j>5&&j<10?coral:ice, isRoad=j>=7&&j<=9
 const fade=g.createLinearGradient(0,145,0,477);fade.addColorStop(0,j===11?'#ffd69c':isRoad?'#233460':'#294773');fade.addColorStop(1,j===11?'#f79572':'#789db3')
 box(0,0,360,640,sky);box(0,154,360,330,fade)
 for(let h=0;h<30;h++)ellipse((h*79+8)%360,165+(h*41)%156,h%3===0?1.2:.6,.85,'#fffbdfaa')
 ellipse(46,215,19,19,sun)
 if(j!==11)ellipse(54,208,17,17,'#344f79')
 for(let b=0;b<14;b++){
 const x=b*30-26,y=313+(b*67)%70
 box(x,y,31,429-y,b%2?'#2b4561':'#385673')
 for(let h=0;h<4;h++)for(let w=0;w<2;w++)if((b+h*w)%3)box(x+6+w*12,y+9+h*14,5,6,'#fdd38788')
 }
 box(0,405,360,80,'#1d304b')
 if(!isRoad){
 for(let x of [0,354])box(x,154,6,250,'#152d4c')
 box(0,390,360,10,'#11243e')
 const bed=s.preset==='bedroom'
 if(bed){
 box(-10,364,94,74,'#5b3e50',9);box(-16,395,136,51,'#e2c8ad',7)
 box(-9,386,56,18,white,10);box(40,392,75,54,'#408787',6)
 }else{
 box(-8,373,88,9,'#e6ab77',3);box(8,379,7,64,'#243452')
 box(9,332,55,37,'#172338',3);box(13,336,47,29,'#74bfc5',2);box(33,367,7,7,white)
 }
 }else{
 for(let h=0;h<6;h++)box((h*86+1532-t*177)%516-80,438,41,4,white)
 }
 if(!isRoad){
 const pose=poses[j*30+Math.min(29,Math.floor(t*6))]
 const scale=[1.12,1.5,1.05,1.29,1.1,1.52,1.1][j%7]
 const x=109+(j%2)*6
 if(scale<1.2)ellipse(x,451,47,7,'#0c152599')
 g.save();g.beginPath();g.rect(0,156,360,322);g.clip();g.translate(x,(scale<1.2?445:454)+(scale-1)*159);g.scale(scale,scale);g.translate(-150,-462)
 for(const {pts,uv} of pose){
 const [[x,y],[u,v],,[w,h]]=pts
 g.save();g.transform(u-x,v-y,w-x,h-y,x,y)
 g.drawImage(img,uv[0]*img.width,(1-uv[1])*img.height,(uv[2]-uv[0])*img.width,(uv[1]-uv[5])*img.height,0,0,1,1);g.restore()
 }
 g.restore()
 }else{
 const x=j===9?(1-(1-Math.min(t/2,1))**2)*114+16:j===8?Math.min(t*.55,1)*150+18:23+168*Math.min(1,t/3)
 box(x+18,356,73,35,sun,11);box(x+25,361,23,19,sky,4);box(x+53,361,30,19,sky,4)
 box(x,380,117,33,sun,10);box(x+105,387,12,9,white,3)
 for(let a of [24,92]){ellipse(x+a,413,13,13,'#0e2033');ellipse(x+a,413,6,6,'#abc1c6')}
 if(j===7){line(26,460,26+283*Math.min(1,t/3),460,ice,4);label(ar(Math.floor(Math.min(1,t/3)*50))+' مترًا',180,283,44,sun)}
 if(j===8){box(305,238,7,175,sky);box(283,218,50,102,sky,10);for(let i=0;i<3;i++)ellipse(308,238+i*30,11,11,i===(t<1?2:0)?(t<1?ice:coral):'#43516b')}
 if(j===9){ellipse(180,265,43,43,ice);line(159,265,175,279,sky,8);line(175,279,201,248,sky,8)}
 }
 const X=257,Y=291+Math.sin(t*1.7)*4
 if(!isRoad){
 ellipse(X,Y,69,69,'#162842');ellipse(X,Y,62,62,'#1e3653')
 if([0,11].includes(j)){
 for(let i=0;i<12;i++)ellipse(X+51*Math.sin(i*PI/6),Y-51*Math.cos(i*PI/6),2,2,white)
 line(X,Y,X-21,Y-12,white,5);line(X,Y,X+40*Math.sin(2*t),Y-40*Math.cos(2*t),sun,4);ellipse(X,Y,5,5,white)
 }else if(j===10){label('٧',X,Y+9,39,sun,100);label('ساعات فأكثر',X,Y+35,15,white,100)}
 else if(j===1){for(let i=0;i<5;i++)box(X-42+i*18,Y+25-(i+1)*11,12,(i+1)*11,t>i*.7?ice:'#4b6080',4)}
 else if(j===2){
 for(let h=0;h<16;h++){const a=h*2.399+t*.4,r=8+10*Math.sqrt(h);ellipse(X+r*Math.sin(a),Y+r*Math.cos(a),5,5,h<t*4?sun:'#486784')}
 }else if(j===3){for(let h=0;h<4;h++)box(X-39,Y-27+17*h,h===3?52:78,7,h===Math.floor(t*1.5)%4?sun:white,3)}
 else if(j===4){ellipse(X-20,Y-10,17,17,sun);ellipse(X-20,Y-10,9,9,'#1e3653');line(X-8,Y+2,X+24,Y+34,sun,10);line(X+18,Y+28,X+29,Y+17,sun,8);label('؟',X+20,Y-9,32,white)}
 else if(j===5){ellipse(X,Y,44,44,sun);for(let x of [-15,15])ellipse(X+x,Y-10,4,6,sky);g.beginPath();g.moveTo(X-19,Y+18);g.quadraticCurveTo(X,Y+18+15*Math.cos(t),X+19,Y+18);g.strokeStyle=sky;g.lineWidth=4;g.stroke()}
 else{const h=1+23*Math.pow(Math.abs(Math.cos(t*1.2)),5);ellipse(X,Y,45,h,white);ellipse(X,Y,Math.min(14,h),Math.min(14,h),sky)}
 }
 box(0,0,360,155,sky);box(0,473,360,167,sky)
 label(topics[j],180,46,16,accent)
 label(s.heading,180,102,30,white)
 for(let i=0;i<12;i++){box(18+i*27,132,22,4,'#38516b',2);if(i<=j)box(18+i*27,132,i===j?22*t/5:22,4,accent,2)}
 const words=s.say.split(' '),lines=[];let text=''
 g.font='bold 23px Arial'
 for(const w of words){const test=(text+' '+w).trim();if(g.measureText(test).width>306){lines.push(text);text=w}else text=test}
 lines.push(text)
 if(lines.length>3)throw Error('caption overrun')
 lines.forEach((txt,i)=>label(txt,180,548+(i-(lines.length-1)/2)*33,23,white))
 label('المشهد '+ar(j+1)+' من ١٢',180,616,14,accent)
 }
 window.paint=(j,f)=>{art(plan.shots[j],j,f/30);return c.toDataURL('image/jpeg',.94).split(',')[1]}
},{src:'data:image/png;base64,'+atlas.toString('base64'),poses,plan,captions})
const frames=async(j,f)=>Buffer.from(await page.evaluate(([j,f])=>window.paint(j,f),[j,f]),'base64')
fs.mkdirSync('proof',{recursive:true})
for(let j=0;j<12;j++)fs.writeFileSync('proof/'+j+'.jpg',await frames(j,66))
console.log('12 boards')
if(!process.argv.includes('--check')){
 const paths=[]
 fs.mkdirSync('segments',{recursive:true})
 for(let j=0;j<12;j++){
  const id=createHash('sha256').update(fs.readFileSync('animatic.mjs')).update(atlas).update(JSON.stringify([plan.shots[j],poses.slice(j*30,(j+1)*30)])).digest('hex').slice(0,14)
  const out='segments/'+j+'-'+id+'.mp4'
  paths.push(out)
  if(fs.existsSync(out)&&fs.existsSync(out+'.ok'))continue
  const batch=[]
  for(let f=0;f<150;f++)batch.push(await frames(j,f))
  execFileSync(ff,['-n','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-crf','17','-preset','veryfast',out],{input:Buffer.concat(batch)})
  fs.writeFileSync(out+'.ok',id)
  console.log('segment',j+1)
 }
 fs.writeFileSync('segments.txt',paths.map(p=>'file '+p).join('\n'))
 execFileSync(ff,['-n','-loglevel','error','-f','concat','-safe','1','-i','segments.txt','-c','copy','sleep24-preview.mp4'])
}
}finally{await browser.close()}