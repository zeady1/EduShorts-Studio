import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './test-fall-v3163.mjs';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)));
const [base,now]=[2,3].map(n=>read('interaction-v316'+n+'-backward-1080p60-qa.json').frameDiagnostics);
const peakLift=[0,1].map(i=>Math.max(...now.map(f=>f.toeLift[i])));
const slip=Math.max(...now.flatMap(f=>f.heelSlip));
assert(slip<.006);
assert(peakLift.every(x=>x>.05&&x<.16));
assert(now.every(f=>f.footGaps.every(g=>Math.abs(g)<.003)));
assert(now.filter(f=>f.t>2.9||f.t<1.29).every(f=>f.toeLift.every(y=>Math.abs(y)<.0001)));
const onset=[0,1].map(i=>now.find(f=>f.toeLift[i]>.01).t);
assert(onset[1]>onset[0]);
const cross=frames=>[2,5].map(i=>frames.find(f=>f.landmarks[i].position[2]<-.45).t);
const earlier=cross(base).map((t,i)=>t-cross(now)[i]);
assert(earlier.every(t=>t>0));
console.log(JSON.stringify({peakLift,slip,onset,earlier}));

