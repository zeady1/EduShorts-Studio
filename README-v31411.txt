Character Interaction V3.14.11 | Natural Body Motion experiment
Run from extracted folder on the existing Three.js workstation:
node test-reaction-v31411.mjs
node render-reaction-v31411.mjs --mode=strong --check
If pass and naturalPass are true, render:
node render-reaction-v31411.mjs --mode=strong
Five authored profiles, two support-track variants each, plus unchanged reference fallback. Body drive, reaction and arm directions use separate smooth envelopes. The same altered body state is used for support planning and actual rendering. Original force, contact period and QA thresholds retained. Reference fallback is intentionally marked naturalPass=false; inspect metadata.naturalMotion. Preview framing uses sampled actual geometry projected onto camera axes, not changes to production camera. Only mathematical/syntax validation was run in packaging environment; actual GLB, mesh audit and visual quality require the user's runtime. Not mocap or full-body physics. All earlier files retained byte-for-byte.
