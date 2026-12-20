Character Interaction V3.14.1 — isolated partner push / recovery test
Extract alongside character-interaction-v3.14 in D:\ChatGPT\ThreeJS.
Requires the same local Node/Vite/Three.js/Playwright/FFmpeg/Rapier dependencies as prior releases. Existing GLB reused if found.
node test-reaction.mjs
node test-reaction-physics.mjs
node render-reaction.mjs --mode=medium
node render-reaction.mjs --mode=light
node render-reaction.mjs --mode=strong
Optional --check (QA without video), --high (1080x1920 60fps).
Outputs interaction-v3141-{mode}-preview.mp4 and matching -qa.json. A diagnostic video is written even if the quality checks fail. Initial contact calibration rejects collisions and gaps >12mm; if no fit passes, physics force is disabled, and QA cannot pass. 240Hz Rapier damped 65kg root proxy, scheduled 110/255/440 N pulses; not an articulated force simulation. Single open hand push, medium/strong recovery steps, no ragdoll fall. Actual hand/body contact is only audited during the push, not fed back continuously into force. A sampled triangle-edge crossing detector does not prove absence of containment or all continuous-time collisions. Balance uses a hip/shoulder projection and foot support AABB, not measured COM. The 12mm contact tolerance is a new chest-specific test, not a change to prior hand/object tests. No audio or paid generation. All V3.14 files preserved byte-for-byte. Real native mesh/physics/browser runtime unavailable in build environment; run local tests for verification.
