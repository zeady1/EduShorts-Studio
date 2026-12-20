EduShorts Studio | Character Interaction 3.15.2
Forward fall arrest and recovery, independent experiment. Visual sign-off pending.

Extract character-interaction-v3.15.2 beside the original project folders, under the existing ThreeJS root. The dependency-reference folder is informational. Keep the existing parent node_modules. Run from the new folder with FFmpeg and FFprobe available on PATH.

node test-fall-v3152.mjs
node render-fall-v3152.mjs --mode=forward --check
node render-fall-v3152.mjs --mode=forward --high
node contact-v3152.mjs

This branch inherits 210 source, data, asset and documentation files verified with SHA-256. No existing camera or interaction engine was changed. The local inspection view is specific to this scene. All V3.15.1 motion and contact limits remain active. The 300 body candidates are screened before prioritizing forward reach and pitch. There are 144 endpoint candidates and 32 coarse trajectories. The selected path is checked at 60 Hz and independently re-evaluated at 120 Hz with four diagnostic closeups. The corrected contact script labels those images with their actual phase.

Timeline (seconds)
0.00 ready / 0.80 stumble / 1.30 descent / 2.05 two-hand brace / 3.30 recovery / 5.80 rest / 7.00 end.
The 420-frame render has no audio. Original preview and new video provided separately. The archive includes the baseline report, render report and additional audit.
Rapier supplies the gravity timing proxy. Feet are planted and the pose is driven by IK. Near-floor mesh samples measure proximity, not force, palm pressure, or continuous collision detection. Finger support is visibly asymmetric. No claim of full ragdoll dynamics.
