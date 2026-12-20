import {spawnSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const tests=[
 ['production-v334/test.mjs','2D rig, interaction, camera and cutaway adapters'],
 ['production-v333/test.mjs','previous 2D/cutaway/story baseline'],
 ['production-v322/test.mjs','recovery regression'],
 ['production-v324/test-walk.mjs','walk regression'],
 ['environment-v330/test.mjs','environment styling regression'],
 ['environment-v330/test-placement.mjs','environment placement regression'],
 ['test-sit.mjs','sit-state synthetic regression'],
 ['test-seat-support.mjs','seat-support synthetic regression'],
 ['production-v335/test-body-design.mjs','bespoke body profiles and front/side/back rig']
];
const results=[];for(const [file,label] of tests){const r=spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',timeout:90000,maxBuffer:12*1024*1024});const pass=r.status===0&&!r.error;results.push({file,label,pass,status:r.status,error:r.error?.message||null,stdout:(r.stdout||'').slice(-5000),stderr:(r.stderr||'').slice(-5000)});console.log(`${pass?'PASS':'FAIL'} ${label}`);if(!pass)console.log((r.stderr||r.stdout||r.error?.message||'').slice(-5000));}
const report={version:'3.35-character-body-candidate',pass:results.every(r=>r.pass),passed:results.filter(r=>r.pass).length,total:results.length,results,visualMode:'2d-in-3d',audio:'deferred-final-stage'};fs.writeFileSync(path.join(root,'production-v335','regression-qa.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,passed:report.passed,total:report.total,report:'production-v335/regression-qa.json'},null,2));if(!report.pass)process.exitCode=1;
