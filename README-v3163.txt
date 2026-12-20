EduShorts Studio | Character Interaction 3.16.3
Backward arrest, hand timing and heel pivots | awaiting visual review

Based on the 3.16.2 candidate and the approved 3.15.2 forward branch. All prior scenes, camera engines, tests and reports are preserved. Use the 3163 entry points in this directory, next to the existing parent node_modules. The existing Playwright browser, FFmpeg and ffprobe are required.

node render-fall-v3163.mjs --mode=backward --check
node contact-v3163.mjs
node render-fall-v3163.mjs --mode=backward --high
node check-limbs-v3163.mjs

The last test reads the high-resolution render report, compares against the included V3.16.2 report and runs inherited regression tests. The new dense check and main export must independently select the same hand targets. See summary-v3163.json for measurements in seconds and metres.

The camera in this inspection scene is slightly more oblique. The 32 variations share the same 3.16.2 body endpoint. Arm reach leads torso rotation on descent with a small timing difference across sides, then follows a separate release curve. The hands retain their previous brace targets. One foot starts rolling 105 ms after the other. Both return flat during the brace. There is no step.

During a roll the contact reference is the world-space rear sole vertex. The entire rigid foot is measured against the planned rotation around that fixed point. The 6 mm error limit applies to every sampled foot vertex relative to its prescribed pose and also to heel displacement relative to the original floor point. Foot gap, floor depth, arm, ankle and motion limits are inherited. The support rectangle uses only foot points close to the floor. The extra test also checks sole gaps within 3 mm, toe excursion, the order of lift, earlier wrist travel and return to the initial pose.

Limitations: fixed heel positions, IK and a Rapier gravity timing proxy. This experiment does not measure pressure or solve full-body force transfer. The static balance proxy is evaluated during stable phases. The short comparison uses two synchronized, cropped views at half speed with the previous version on the left.
