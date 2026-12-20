import {spawnSync} from 'node:child_process';
import {writeFile,readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const tasks=[{name:'math',args:['test-ragdoll-v318.mjs']},{name:'ragdoll-and-handoff',args:['run-ragdoll-v318.mjs'],report:'ragdoll-v318-qa.json'},{name:'left-native-geometry',args:['render-fall-left-v318.mjs','--mode=left','--check'],report:'interaction-v318-left-preflight-qa.json'}];
const results=[];for(const task of tasks){console.log(`\n=== ${task.name} ===`);const start=Date.now();const r=spawnSync(process.execPath,task.args,{cwd:dir,stdio:'inherit'});let summary=null;if(task.report){try{const f=join(dir,task.report),q=JSON.parse(await readFile(f,'utf8'));summary={pass:q.pass,audit:q.audit,finePreflight:q.finePreflight,attempts:q.attempts?.map(({frames,...x})=>x),error:q.error};}catch(e){summary={pass:false,error:String(e)};}}results.push({name:task.name,pass:r.status===0&&(!task.report||summary?.pass===true),exitCode:r.status,signal:r.signal,error:r.error?.message,report:task.report,summary,seconds:(Date.now()-start)/1000});}
const pass=results.every(r=>r.pass);await writeFile(join(dir,'integrated-v318-qa.json'),JSON.stringify({version:'3.18-alpha',pass,scope:'Independent left native mesh check and articulated proxy physics plus two handoffs. Not a native full ragdoll or natural get-up approval.',results},null,2));console.log('Integrated test result:',pass?'PASS (component checks only)':'REVIEW REQUIRED');if(!pass)process.exitCode=1;
