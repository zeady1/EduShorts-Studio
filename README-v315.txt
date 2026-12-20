EDUSHORTS STUDIO / CHARACTER INTERACTION V3.15
First experiment: FORWARD FALL ARREST AND RECOVERY

All 196 files from the V3.14.16 archive are byte-for-byte unchanged.
Strong partner push remains the approved V3.14.15 experiment; light/medium
remain V3.14.16. Camera Engine V2 and other approved engines are untouched.

PowerShell (extract archive to D:\ChatGPT\ThreeJS first):
  cd D:\ChatGPT\ThreeJS\character-interaction-v3.15
  node test-fall-v315.mjs
  node render-fall-v315.mjs --mode=forward --check

Send interaction-v315-forward-preflight-qa.json for review. Even if QA fails,
the report includes selected plan, endpoint/trajectory candidates, failure
counts, native joint and mesh measurements, or startup/runtime error.
After engineering PASS, render the silent preview using:
  node render-fall-v315.mjs --mode=forward

Timeline: 0-0.8s ready, 0.8-1.55s stumble, 1.55-3.05s forward descent,
3.05-4.30s two-handed brace, 4.30-7.30s rise, 7.30-9s rest.
A real Rapier gravity-driven sphere proxy is configured for 240Hz, 12 solver
iterations, 8 CCD substeps, floor collider and settling check; its descent
shapes the time-stretched kinematic IK progression. The character is NOT
a ragdoll or force-driven articulated simulation. Both feet remain planted
for this bounded first experiment. No prone body impact, backward/side fall,
new motion capture, or recovery step is implemented yet.

108 pose layouts, 24 coarse paths at 12Hz, up to 8 fine audits at 60Hz
(541 samples including endpoint), 270 samples at 30Hz for check. Hand/floor
fit uses actual skinned palm/digit vertices. At least 3 distinct sampled
vertices near the floor per hand while braced. QA limits floor depth 3mm,
foot error 6mm, ankle error 3mm, arm endpoint 8mm, support gap 12mm, braced
hand target drift 8mm, head clearance 50mm, static support proxy 180mm,
selected limb/torso triangle intersections zero. Existing heuristic joint
motion warning thresholds are preserved. No continuous collision proof,
physical load-bearing validation, or dynamic center-of-mass balance claim.
Independent static inspection camera; no edits to Camera Engine V2.

Uses existing local RobotExpressive GLB where available, otherwise downloads
from the previous public source. Existing Three.js, Vite, Playwright,
Rapier and FFmpeg dependencies required. No paid service or API called.
Syntax and pure synthetic tests executed in packaging environment. Actual
Rapier execution, GLB mapping, browser and visual result not tested here.
