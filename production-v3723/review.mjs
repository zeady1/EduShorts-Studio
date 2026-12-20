import {room} from './room.mjs'
import {blinkAt,ramp} from '../production-v3718/kit/motion.ts'
import {shade,testLight} from './light.mjs'
testLight()
import fs from 'node:fs'
import * as T from '../.vite-v319/deps/three.js'
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const ff='D:/ChatGPT/EduShorts-Remotion/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
const browser=await chromium.launch({args:['--disable-gpu']})
try{
const page=await browser.newPage()
await page.setContent('<canvas width="640" height="720"></canvas>')
const sets=[]
for(const style of ['cartoon','advanced-stickman']){
 const path='../production-v3722/raw/'+style+'/',m=JSON.parse(fs.readFileSync(path+'meta.json'))
 const data=[path+'vertices.bin','../production-v3722/'+style+'.bin'].map(f=>new Float32Array(Uint8Array.from(fs.readFileSync(f)).buffer))
 const src='data:image/png;base64,'+fs.readFileSync('../production-v349/art/'+style+'.png').toString('base64')
 await page.evaluate(async src=>{window.images??=[];const im=new Image();im.src=src;await im.decode();images.push(im)},src)
 const stage=room(m,data[1])
 await page.evaluate(({faces})=>{
 const layer=document.createElement('canvas');layer.width=1280;layer.height=720
 const paint=layer.getContext('2d');paint.scale(2,2)
 paint.fillStyle='#19293622';paint.beginPath();paint.ellipse(78,276,83,12,-.02,0,Math.PI*2);paint.fill()
 for(const {color,pts} of faces){
 paint.fillStyle=paint.strokeStyle=color;paint.lineWidth=.6;paint.beginPath()
 for(const [x,y] of pts)paint.lineTo(x,y)
 paint.closePath();paint.fill();paint.stroke()
 }
 window.desks??=[];desks.push(layer)
 const im=images.at(-1),canvas=document.createElement('canvas')
 canvas.width=im.width;canvas.height=im.height
 const g=canvas.getContext('2d');g.drawImage(im,0,0)
 const px=g.getImageData(0,0,im.width,im.height),d=px.data
 for(let j=0;j<d.length;j+=4){
 const [r,b,c]=[d[j],d[j+1],d[j+2]]
 if(d[j+3]&&b-r>9&&c-r>8&&Math.abs(b-c)<48){
  d[j]=Math.min(255,1.4*b);d[j+1]=.65*b+.15*r;d[j+2]=.50*c+.14*r
 }
 }
 g.putImageData(px,0,0);window.variants??=[];variants.push(canvas)
 },stage)
 sets.push((n,after,yaw=0)=>{
 const f=m.frames[n],c=new T.PerspectiveCamera(m.fov,1,.02,80)
 const focus=new T.Vector3(0,1.27,0);c.position.fromArray(f.camera.position).sub(focus).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(focus);c.lookAt(focus);c.updateMatrixWorld()
 return f.visibleParts.map(i=>{const p=m.parts[i],q=Array.from({length:4},(_,j)=>new T.Vector3().fromArray(data[after],n*m.count*3+12*i+3*j).project(c));const up=new T.Vector3(0,1,0)
const axis=new T.Vector3().fromArray(data[after],n*m.count*3+12*i).sub(new T.Vector3().fromArray(data[after],n*m.count*3+12*i+9)).normalize();const facing=new T.Vector3(0,0,p.actor?-1:1);facing.addScaledVector(axis,-axis.dot(facing)).normalize()
const view=c.position.clone().sub(new T.Vector3(...f.camera.target)).normalize()
const lighting=shade(facing,up,view);const fade=.92+.08*ramp(n,0,24);lighting.left*=fade;lighting.right*=fade
const blink=after?blinkAt(n,p.actor?[37,131,211]:[16,101,183]):0;return {blink,lighting,name:p.name,actor:p.actor,uv:p.uv,pts:q.map(v=>[320+v.x*290,174-v.y*290]),z:q.reduce((s,v)=>s+v.z,0)}}).sort((a,b)=>b.z-a.z)
 })
}
async function draw(n,after,yaw=0){
const url=await page.evaluate(({rows,n,after,yaw})=>{
 const c=document.querySelector('canvas'),g=c.getContext('2d')
 rows.forEach((parts,i)=>{
 const im=images[i];g.save();g.translate(0,i*360);g.beginPath();g.rect(0,0,640,360);g.clip()
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,col,a=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()}
 const grad=g.createLinearGradient(0,0,0,360);grad.addColorStop(0,i?'#c2d7df':'#f6e6cc');grad.addColorStop(1,i?'#f1f4ec':'#fffbef');rect(0,0,640,360,grad)
 for(const x of [-26,460]){
 rect(x+5,26,201,183,'#324e5a18');rect(x,22,200,182,'#fffef2');rect(x+7,29,186,167,i?'#aacddd':'#b6dce0')
 oval(x+71,79,37,9,'#ffffff99');oval(x+88,73,18,11,'#ffffff99')
 for(let j=0;j<6;j++){const h=25+((j*71)%63);rect(x+7+j*31,196-h,31,h,j%2?'#8cb7c4':'#93bfc0')}
 for(let j=0;j<8;j++)oval(x+18+j*23,184,12,11+j%3*6,j%2?'#85b4a0':'#6ba391')
 rect(x+97,26,6,171,'#fffdf3');rect(x+5,113,190,5,'#fffdf3');rect(x-6,199,212,8,'#fffdf3')
 }
 rect(0,244,640,16,'#fff8eb');rect(0,260,640,100,i?'#b0c0c3':'#dcb994')
 for(let j=0;j<13;j++){g.strokeStyle='#5a52391f';g.beginPath();g.moveTo(j*54,260);g.lineTo(j*82-170,360);g.stroke()}
 for(let j of [262,279,304,341])rect(0,j,640,1,'#5a523926')
 for(let x of [574]){
 oval(x,301,36,5,'#34464125')
 for(let j=-3;j<=3;j++)oval(x+j*9,212+Math.abs(j)*7,10,48-Math.abs(j)*3,j%2?'#337668':'#50957b',j*.32)
 rect(x-21,251,42,48,'#ad6048');rect(x-25,246,50,11,'#da8860');rect(x-18,258,8,39,'#ce7750')
 }
 if(after&&!yaw)g.drawImage(desks[i],0,0,640,360)
 for(const {name,pts} of parts)if(name.startsWith('foot')){
 const y=Math.max(...pts.map(p=>p[1]))-5,x=pts.reduce((a,p)=>a+p[0]/4,0)
 oval(x,y,38,5,'#3038412b')
 }
 for(const {uv,pts,name,actor,lighting,blink} of parts){
 const im=after&&actor===1&&/^(upper|lower|torso|foot|head|thigh)/.test(name)?variants[i]:images[i]
 const [[x,y],[u,v],,[w,h]]=pts
 g.save();g.transform(u-x,v-y,w-x,h-y,x,y)
 const sx=uv[0]*im.width,sy=(1-uv[1])*im.height,sw=(uv[2]-uv[0])*im.width,sh=(uv[1]-uv[5])*im.height
  if(after&&i===0&&name.startsWith('torso')){g.drawImage(im,161,2,164,299,0,0,1,1)}else if(after&&name.startsWith('head')){
 const tile=document.createElement('canvas');tile.width=sw;tile.height=sh
 const ctx=tile.getContext('2d')
 ctx.drawImage(im,sx,sy,sw,sh,0,0,sw,sh)
 if(blink>0){
 const ex=i?(actor?168:41):(actor?132:39),ey=i?140:100
 const rx=i?10:7,ry=i?23:9
 ctx.save();ctx.translate(ex,ey);ctx.rotate((actor?1:-1)*.105)
 ctx.fillStyle=i?'#fff4e4':'#f2b88d';ctx.beginPath();ctx.ellipse(0,0,rx+1,ry+1,0,0,Math.PI*2);ctx.fill()
 if(blink<1){ctx.fillStyle='#161819';ctx.beginPath();ctx.ellipse(0,0,rx*.83,ry*(1-blink),0,0,Math.PI*2);ctx.fill()}
 ctx.lineWidth=i?4:2.7;ctx.strokeStyle='#221c1a';ctx.beginPath();ctx.moveTo(-rx,0);ctx.quadraticCurveTo(0,4,rx,0);ctx.stroke();ctx.restore()
 }
 ctx.globalCompositeOperation='source-atop'
 const tone=ctx.createLinearGradient(0,0,sw,sh*.3)
 tone.addColorStop(0,'rgba(33,44,74,'+lighting.left+')')
 tone.addColorStop(1,'rgba(33,44,74,'+lighting.right+')')
 ctx.fillStyle=tone;ctx.fillRect(0,0,sw,sh)
 g.drawImage(tile,0,0,1,1)
 }else if(after&&name==='handL'&&((n>=80&&n<84)||(n>156&&n<=160))){g.drawImage(im,2,790,sw,sh,0,0,1,1)}else g.drawImage(im,sx,sy,sw,sh,0,0,1,1)
 g.restore()
 }
 rect(0,358,640,2,'#233748');g.restore()
 });return c.toDataURL('image/jpeg',.96).split(',')[1]
},{rows:sets.map(f=>f(n,after,yaw)),n,after,yaw})
return Buffer.from(url,'base64')
}
for(const n of [0,37,82,112,159,238]){
 for(const after of [0,1]){const file=after?'frames/'+n+'.jpg':'before-'+n+'.jpg';if(!fs.existsSync(file))fs.writeFileSync(file,await draw(n,after))}
}
for(const yaw of [-.24,.24])for(const n of [0,112]){const path='angle-'+yaw+'-'+n+'.jpg';if(!fs.existsSync(path))fs.writeFileSync(path,await draw(n,1,yaw))}
if(process.argv.includes('--check'))console.log('preview frames ready')
else{
 for(let n=0;n<240;n++)if(!fs.existsSync('frames/'+n+'.jpg'))fs.writeFileSync('frames/'+n+'.jpg',await draw(n,1))
 execFileSync(ff,['-n','-loglevel','error','-f','image2','-framerate','24','-i','frames/%d.jpg','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','review.mp4'])
}
}finally{await browser.close()}