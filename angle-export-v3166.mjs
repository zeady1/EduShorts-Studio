import {createServer} from 'vite';
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
const dir=await mkdtemp(join(tmpdir(),'rear-angle-'));
const extra=`
const sideView=new T.PerspectiveCamera(34,W/H,.02,80);
const projected2=[];
for(let i=0;i<=DURATION*15;i++){actor.pose(i/15,selected,sim);for(const part of actor.bodyParts)for(let k=0;k<part.points.length;k+=6)projected2.push(part.points[k].clone());}
const axis2=V(1.6,1.48,1.20).normalize();
for(let d=2;d<16;d+=.10){
 sideView.position.copy(focus).addScaledVector(axis2,d);
 sideView.lookAt(focus);sideView.updateMatrixWorld(true);
 if(projected2.every(c=>{const q=c.clone().project(sideView);return Math.abs(q.x)<.84&&Math.abs(q.y)<.83&&Math.abs(q.z)<1}))break;
}
window.otherView=t=>{
 const s=actor.pose(t,selected,sim);
 let bound=0;
 for(const part of actor.bodyParts)for(const p of part.points){
  const v=p.clone().project(sideView);bound=Math.max(bound,Math.abs(v.x),Math.abs(v.y));
 }
 if(!(bound<.86)||s.failures.length)throw Error('angle QA '+t+' '+bound+' '+s.failures);
 renderer.render(scene,sideView);
 return [renderer.domElement.toDataURL('image/jpeg',.98).split(',')[1],bound];
};`;
let server,browser;
try {
 server=await createServer({root,server:{host:'127.0.0.1',port:5215},logLevel:'error',plugins:[{name:'contact-inspection',enforce:'pre',transform(src,id){if(id.endsWith('/fall-scene-v3166.js'))return src+'\n'+extra;}}]});
 await server.listen();
 browser=await chromium.launch({args:['--enable-webgl','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.text().startsWith('Fall calibration')) console.log(m.text())});
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/fall-v3166.html?mode=backward&w=960&h=540');
 await page.waitForFunction(()=>window.sceneReady||window.sceneFailure,null,{timeout:1800000});
 const meta=await page.evaluate(()=>window.characterMetadata);
 if(!meta.plan.audit.pass||meta.plan.motion.reviewFlags.length)throw Error('Rejected trajectory');
 let max=0;
 for(let i=0;i<480;i++){
  const [img,b]=await page.evaluate(t=>window.otherView(t),i/60);
  max=Math.max(b,max);await writeFile(join(dir,String(i).padStart(3,'0')+'.jpg'),Buffer.from(img,'base64'));
  if(i%60===0)console.log('Frames',i,dir);
 }
 if(errors.length)throw Error(errors.join());
 execFileSync('ffmpeg',['-v','error','-y','-framerate','60','-i',join(dir,'%03d.jpg'),'-an','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',join(root,'angle-v3166.mp4')]);
 await writeFile(join(root,'angle-v3166.json'),JSON.stringify({max,frames:480,plan:meta.plan,errors}));
}finally{await browser?.close();await server?.close()}



