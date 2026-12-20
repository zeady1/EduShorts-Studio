EduShorts Studio | Character Interaction 3.16.2
Backward fall arrest and recovery | visual sign-off pending

Base: approved character-interaction-v3.15.2. This archive preserves all inherited files, the forward test and the prior cameras. It includes separate V3.16, V3.16.1 and V3.16.2 entry points. The 3.16 preflight is a historical failed experiment. Only use the 3162 entry points for this candidate.

Place character-interaction-v3.16.2 beside the prior versions under the existing ThreeJS root. Use existing node_modules, local Chromium, FFmpeg and FFprobe on PATH. The dependency-reference folder documents the original parent environment. From the new version folder run:

node render-fall-v3162.mjs --mode=backward --check
node contact-v3162.mjs
node render-fall-v3162.mjs --mode=backward --high
node test-fall-v3162.mjs

The contact test uses an independent rear inspection view. The final test reads both the dense and the high render reports. Run it after export. The video is delivered separately.

Changes
3.16 screened 150 body poses and 192 fitted hand layouts, then checked 32 trajectories. All 12 finalists exceeded 100 m/s^2 at 60 Hz. The diagnostics are retained.
3.16.1 lengthened descent from 0.75 to 1.20 seconds. It ranked paths by peak acceleration and checked at 120 Hz before selection. The fit was asymmetric across wrists.
3.16.2 corrects the sign of the mirrored palm normal, wraps forearm roll to the shorter turn and checks paired target height within 40 mm. The approved geometric limits remain in force. Pitch is stored as a positive magnitude and applied as a negative rotation. The tests also verify backward head travel, both hands behind the starting position and recovery to the original pose.

Ready 0.00 / stumble 0.80 / descent 1.20 / brace 2.40 / recovery 3.65 / rest 6.15 / end 7.00 seconds.
This is controlled IK with fixed feet and a gravity timing proxy from Rapier. Hand proximity uses sampled native vertices. Ground reaction forces and full-body dynamics are not simulated. The static support check applies during ready, brace and rest. Dynamic balance and continuous collision-free motion are not certified. The rear support pose resembles a bridge. The recovery retraces the pose path with different timing.
