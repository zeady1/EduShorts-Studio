// Full legacy search audit only; generated adapter stays in this isolated directory.
import {loadNative} from './native-bridge.mjs';
import fs from 'node:fs';
const [kind,mode,out]=process.argv.slice(2);if(process.env.EDU_SEARCH!=='full')throw Error('Set EDU_SEARCH=full');
const n=await loadNative(kind,mode);const samples=[];for(let f=0;f<Math.ceil(n.duration*12);f++){const s=n.at(f/12).sample;samples.push({t:f/12,tag:s.tag,failures:s.failures});}
const r={kind,mode,search:n.metadata.search,plan:n.metadata.plan.audit,frames:samples.length,failedFrames:samples.filter(s=>s.failures.length).length,samples};fs.writeFileSync(out,JSON.stringify(r,null,2));console.log(JSON.stringify({kind,mode,plan:r.plan,failedFrames:r.failedFrames}));
