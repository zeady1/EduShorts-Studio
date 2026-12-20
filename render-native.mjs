import {createServer} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const preview=process.argv.includes('--preview'),check=process.argv.includes("--check"),width=preview?640:960;
const server=await createServer({cacheDir:'.vite-v319',server:{strictPort:false,host:'127.0.0.1',port:5299},logLevel:'error'});
await server.listen();
const b=await chromium.launch({args:['--enable-webgl','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage();
p.on('pageerror',e=>console.log(e.message));
p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
for(const mu of (check?[.8,.6,1.05]:[.8]))for(const dir of (check?['left','right']:[process.argv[2]||'left'])){
await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/native.html?w='+width+'&dir='+dir+'&mu='+mu);
await p.waitForFunction(()=>window.draw||window.sceneFailure,null,{timeout:150000});
const err=await p.evaluate(()=>window.sceneFailure);if(err)throw Error(err);
fs.mkdirSync(dir+'-frames',{recursive:true});
if(check){
 const rows=[];
 for(let start=0;start<480;start+=30){
  rows.push(...await p.evaluate(start=>Array.from({length:30},(_,i)=>window.draw(start+i,false)),start));
 }
 fs.writeFileSync(dir+mu+'-projected.json',JSON.stringify(rows));console.log(dir,'checked',rows.at(-1).offset);continue;}
const audit=[];
for(const i of (preview?[0,45,72,94,106,125,189,251,283,314,345,373,400,424,451,479]:Array.from({length:480},(_,i)=>i))){
const {jpeg,...a}=await p.evaluate(i=>window.draw(i),i);
if(i%60===0)fs.writeFileSync(dir+i+'.jpg',Buffer.from(jpeg,'base64'));fs.writeFileSync(dir+'-frames/'+String(audit.length).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'));audit.push(a);
if(i%60===0)console.log(dir,i,a.floor,a.support);
}
const name=dir+(preview?'-preview':'');
fs.writeFileSync(name+'-mesh.json',JSON.stringify(audit));
const args=preview?['-vf','scale=360:202,tile=4x4','-frames:v','1',name+'.jpg']:['-frames:v','480','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'];
let r=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','60','-i',dir+'-frames/%04d.jpg',...args],{stdio:'inherit'});
if(r.status!==0)throw Error('ffmpeg failed');
}
}finally{await b.close();await server.close()}
