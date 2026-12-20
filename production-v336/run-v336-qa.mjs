import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const v336=path.join(root,'production-v336');
const manifest=JSON.parse(fs.readFileSync(path.join(v336,'baseline-manifest.sha256.json'),'utf8'));
const results=[];
function run(label,file){
  const r=spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',timeout:180000,maxBuffer:20*1024*1024});
  const pass=r.status===0&&!r.error;
  results.push({label,file,pass,status:r.status,error:r.error?.message||null,stdout:(r.stdout||'').slice(-9000),stderr:(r.stderr||'').slice(-9000)});
  console.log(`${pass?'PASS':'FAIL'} ${label}`);
  if(!pass)console.log((r.stderr||r.stdout||r.error?.message||'').slice(-5000));
  return pass;
}

// Preserve the original V3.35 report because its historical contents are part of the baseline.
const reportPath=path.join(root,'production-v335','regression-qa.json');
const oldReport=fs.existsSync(reportPath)?fs.readFileSync(reportPath):null;
let baselinePass=false;
try{baselinePass=run('V3.35 baseline regression','production-v335/run-qa.mjs');}
finally{if(oldReport)fs.writeFileSync(reportPath,oldReport);}

const adapterPass=run('Rigby → Three adapter contract','production-v336/test-rigby-three-adapter.mjs');

const hashResults=[];
for(const [rel,expected] of Object.entries(manifest)){
  const file=path.join(root,rel);
  if(!fs.existsSync(file)){hashResults.push({file:rel,status:'MISSING'});continue;}
  const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if(actual!==expected)hashResults.push({file:rel,status:'MODIFIED'});
}
const integrityPass=hashResults.length===0;
console.log(`${integrityPass?'PASS':'FAIL'} original source integrity (${Object.keys(manifest).length} files)`);
const adapterSource=fs.readFileSync(path.join(v336,'rigby-three-adapter.mjs'),'utf8');
const noPixiRenderer=!/new\s+PIXI\.Application|new\s+Application\s*\(/.test(adapterSource);
console.log(`${noPixiRenderer?'PASS':'FAIL'} no Pixi renderer creation in adapter`);
const report={
  version:'3.36-rigby-three-adapter-candidate',
  overall:baselinePass&&adapterPass&&integrityPass&&noPixiRenderer?'PASS_WITH_LIMITATIONS':'FAIL',
  pass:baselinePass&&adapterPass&&integrityPass&&noPixiRenderer,
  checks:{
    baselineRegression:baselinePass?'PASS':'FAIL',
    rigbyThreeAdapterContract:adapterPass?'PASS':'FAIL',
    originalFilesUnchanged:integrityPass?'PASS':'FAIL',
    noPixiRendererCreatedByAdapter:noPixiRenderer?'PASS':'FAIL',
    browserRigbyRuntime:'NOT_RUN_HERE',
    customEduShortsRigImport:'PENDING',
    nativeGLBToRigbyRetarget:'MOCK_CONTRACT_ONLY',
    offlineMP4Export:'NOT_IMPLEMENTED'
  },
  baselineFiles: Object.keys(manifest).length,
  integrityFailures:hashResults,
  tests:results,
  constraints:{
    threeRevision:187,
    rigbyVersion:'0.6.2',
    pixiVersion:'8.22.0',
    cameraEngineV2:'unchanged',
    rapier:'unchanged',
    cpuRenderer:'unchanged',
    audio:'deferred',
    rigbyNila:'evaluation-only-not-shipped'
  },
  generatedAt:new Date().toISOString()
};
fs.writeFileSync(path.join(v336,'qa-v336.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({pass:report.pass,overall:report.overall,checks:report.checks,report:'production-v336/qa-v336.json'},null,2));
if(!report.pass)process.exitCode=1;
