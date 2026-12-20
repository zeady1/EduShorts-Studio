EduShorts Studio - V3.17.1 (independent right-side fall candidate)
Base: exact approved EduShorts-v3.16.7.zip SHA256 4357b7d563534b0671286d2950c5b56ebbfd52a14e507b62fc7afa04a9c5213f.
This is a new candidate, not the unpublished Work V3.17 source. All original archive members are retained unchanged. No paid services or new model downloads are necessary if the included GLB is valid.
Extract into D:\ChatGPT\ThreeJS using the existing parent node_modules and FFmpeg.
cd D:\ChatGPT\ThreeJS\character-interaction-v3.17.1
node test-fall-v3171.mjs
node render-fall-v3171.mjs --mode=right --check
If the report passes, render:
node render-fall-v3171.mjs --mode=right --high
Send interaction-v3171-right-preflight-qa.json (and, only if pass, interaction-v3171-right-1080p60.mp4).
Motion: full native rig rotates about the right sole; both legs follow the body with native ankle linkage. Arms sweep forward, neck counter-roll and bounded offset provide helmet clearance. Floor alignment is based on actual skin vertices; this is a kinematic correction, not physical collision response. 243 candidate profiles screened, best 12 dense 120 Hz candidates audited. 8-second motion, side landing 2.65-3.85 seconds. Existing floor, ankle, head clearance, contact gap, balance and motion thresholds retained where applicable. New side-specific gates: torso-to-ground gap <=12 mm for full hold, both feet travel >=20 cm, both legs extended >=91% of native lengths, full side roll >=1.45 rad, rest closure <=6 mm. No guarantee of passing actual skin clearance; actual mesh collision/framing and visual approval required. Recovery is a prescribed roll/return experiment, not yet a physically validated kneeling get-up. Rapier gravity timing proxy only; no articulated load transfer or new motion capture. New inspection camera does not change Camera Engine V2.
Verified in sandbox: prior V3.16.7 recorded QA regression, syntax checks, 934590 new synthetic assertions. Browser runtime unavailable: npm installation failed with DNS EAI_AGAIN, and the required packages were not installed. Actual side-fall preflight and rendering must run in the local installed environment or Work with project access. Do not mark V3.17.1 approved based on synthetic tests alone.
