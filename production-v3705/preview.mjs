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
await page.setContent('<canvas width="960" height="480"></canvas>')
const sets=[]
for(const style of ['cartoon','advanced-stickman']){
 const path='../production-v3704/raw/'+style+'/',m=JSON.parse(fs.readFileSync(path+'meta.json'))
 const data=new Float32Array(Uint8Array.from(fs.readFileSync(path+'vertices.bin')).buffer)
 const offsets=[];let k=0;for(const p of m.parts){offsets.push(k);k+=p.count*3}
 const src='data:image/png;base64,'+fs.readFileSync('../production-v349/art/'+style+'.png').toString('base64')
 await page.evaluate(async src=>{window.images??=[];const im=new Image();im.src=src;await im.decode();images.push(im)},src)
 sets.push(n=>[-.26,0,.26].map(yaw=>{
 const f=m.frames[n],c=new T.PerspectiveCamera(m.fov,1,.02,80),focus=new T.Vector3(0,1.27,0)
 c.position.fromArray(f.camera.position).sub(focus).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(focus);c.lookAt(focus);c.updateMatrixWorld()
 return f.visibleParts.map(i=>{const p=m.parts[i],q=Array.from({length:4},(_,j)=>new T.Vector3().fromArray(data,n*k+offsets[i]+3*j).project(c));return {uv:p.uv,pts:q.map(v=>[160+v.x*170,120-v.y*170]),z:q.reduce((s,v)=>s+v.z,0)}}).sort((a,b)=>b.z-a.z)
 }))
}
const frames=[]
for(let n=0;n<120;n++){
const url=await page.evaluate(rows=>{
 const c=document.querySelector('canvas'),g=c.getContext('2d')
 rows.forEach((row,i)=>row.forEach((parts,j)=>{
 const im=images[i];g.save();g.translate(j*320,i*240);g.beginPath();g.rect(0,0,319,239);g.clip();g.fillStyle='#b6cad3';g.fillRect(0,0,320,240)
 for(const {uv,pts} of parts){
 const [[x,y],[u,v],,[w,h]]=pts
 g.save();g.transform(u-x,v-y,w-x,h-y,x,y)
 g.drawImage(im,uv[0]*im.width,(1-uv[1])*im.height,(uv[2]-uv[0])*im.width,(uv[1]-uv[5])*im.height,0,0,1,1);g.restore()
 }
 g.restore()
 }));return c.toDataURL('image/jpeg',.92).split(',')[1]
},sets.map(f=>f(n)))
fs.writeFileSync('frames/'+n+'.jpg',Buffer.from(url,'base64'))
}
execFileSync(ff,['-n','-loglevel','error','-f','image2','-framerate','12','-i','frames/%d.jpg','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','review.mp4'])
execFileSync(ff,['-n','-loglevel','error','-ss','4','-i','review.mp4','-frames:v','1','decoded.png'])
}finally{await browser.close()}