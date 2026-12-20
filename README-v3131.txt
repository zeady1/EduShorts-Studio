EDUSHORTS CHARACTER INTERACTION V3.13.1 — HANDSHAKE CORRECTION
Extract to D:\ChatGPT\ThreeJS\character-interaction-v3.13.1.
Run: node test-handshake-orientation.mjs
     node render-partner.mjs
Outputs: interaction-v3131-handshake-preview.mp4 and matching -qa.json.
Only handshake behaviour changed. Handoff retains the V3.13 movement path,
with the updated output filename. All earlier-stage files are unchanged.
Changes: use the real thumb-side vector to solve the forearm twist with thumb up;
check opposing palm normals during contact; restrict roll refinements; retain
hand reach until fingers open at 7.4s; withdraw along an outward arc; return
exactly to the calibrated rest pose with elbows and hands outside torso.
Check each actor's distal arms against its own body, both arms against legs,
and arms against each other using skin-weighted triangle regions and edge tests.
Shoulder seams excluded from torso tests to avoid expected joint contact.
Existing inter-character, endpoint, digit and contact checks retained.
Limitations: sampled edge/triangle crossing, not volumetric containment or CCD;
thumb-side orientation is an anatomical proxy, not proof of natural grip.
The new tests exercise the mathematical roll and timeline only. The native GLB,
Three.js and browser render were not run in the build environment. Visual QA
must still be done on the local rendered preview. No paid API is used.
