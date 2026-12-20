import assert from 'node:assert/strict';
import {simulateCrate} from './free-x.mjs';
import {MASSES} from '../push-motion.mjs';
const reports={};for(const [mode,mass] of Object.entries(MASSES)){const sim=simulateCrate(mass,[.54,.5,.24]);reports[mode]=sim.report;const maxX=Math.max(...sim.frames.map(f=>Math.abs(f.x)));assert.equal(maxX,0);reports[mode].lateralDrift=maxX;console.log(mode,JSON.stringify(sim.report,null,2));}
assert.ok(reports.light.pass&&reports.heavy.pass,'Rapier trajectory did not pass (see report above)');assert.ok(reports.heavy.pushImpulse>reports.light.pushImpulse,'Expected heavier crate to require greater impulse');console.log('PASS: actual Rapier crate trajectory checks');

import fs from 'node:fs';fs.writeFileSync(new URL('./push-report.json',import.meta.url),JSON.stringify(reports,null,2),{flag:'wx'});