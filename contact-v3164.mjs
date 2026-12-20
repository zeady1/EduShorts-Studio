import {createServer} from 'vite';
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const extra=`
window.denseAudit=()=>{
 const {audit,motion,firstFailures}=assess(selected,120);
 return {audit,motion,firstFailures,targets:selected.targets,shift:selected.shift};
};
window.inspectContact=(t,x)=>{
 const s=actor.pose(t,selected,sim);
 const mid=V(...selected.targets[0]).lerp(V(...selected.targets[1]),.5);
 mid.y=.29;if(t===1.68)mid.set(0,.22,.06);
 const checkCamera=new T.PerspectiveCamera(36,W/H,.02,80);
 checkCamera.position.copy(mid).add(t===1.68?V(-x,.26,.64):V(x,.39,-2.38));checkCamera.lookAt(mid);
 label.textContent=s.tag.toUpperCase(); renderer.render(scene,checkCamera);
 return {time:t,toeLift:s.toeLift,heelSlip:s.heelSlip,contacts:s.handContacts,gaps:s.handGaps};
};`;
let server,browser;
try {
 server=await createServer({root,server:{host:'127.0.0.1',port:5215},logLevel:'error',plugins:[{name:'contact-inspection',enforce:'pre',transform(src,id){if(id.endsWith('/fall-scene-v3164.js'))return src+'\n'+extra;}}]});
 await server.listen();
 browser=await chromium.launch({args:['--enable-webgl','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.text().startsWith('Fall calibration')) console.log(m.text())});
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/fall-v3164.html?mode=backward&w=960&h=540');
 await page.waitForFunction(()=>window.sceneReady||window.sceneFailure,null,{timeout:1800000});
 const report=await page.evaluate(()=>window.denseAudit());
 report.views=[];
 for (const [name,t,x] of [['feet',1.68,1.9],['approach',2.19,0],['back',2.6,0],['side',2.6,1.65],['rise',4.31,-1.2]]){
  report.views.push(await page.evaluate(([t,x])=>window.inspectContact(t,x),[t,x]));
  await page.locator('canvas').screenshot({path:join(root,'rear3164-'+name+'.png')});
 }
 report.errors=errors;
 report.pass=report.audit.pass&&report.audit.samples===841&&report.motion.valid&&!report.motion.reviewFlags.length&&!errors.length;
 console.log(JSON.stringify(report));
 await writeFile(join(root,'contact-qa-v3164.json'),JSON.stringify(report,null,2));
 if(!report.pass)process.exitCode=1;
}finally{await browser?.close();await server?.close()}


