import assert from 'node:assert/strict';
import {simulateCrate} from './push-physics.mjs';
import {MASSES} from './push-motion.mjs';
const reports={};for(const [mode,mass] of Object.entries(MASSES)){const sim=simulateCrate(mass,[.54,.5,.24]);reports[mode]=sim.report;console.log(mode,JSON.stringify(sim.report,null,2));}
assert.ok(reports.light.pass&&reports.heavy.pass,'Rapier trajectory did not pass (see report above)');assert.ok(reports.heavy.pushImpulse>reports.light.pushImpulse,'Expected heavier crate to require greater impulse');console.log('PASS: actual Rapier crate trajectory checks');
