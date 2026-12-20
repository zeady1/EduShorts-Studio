Character Interaction V3.9 — vertical and forward jump
Independent experiment. All 34 other files from V3.8 are unchanged; prior README is copied to README-v38.txt. Existing camera, locomotion, grip, pickup and toss scenes remain unchanged.

Extract into D:\ChatGPT\ThreeJS. Existing parent node_modules, Chromium, FFmpeg/ffprobe and local RobotExpressive.glb are reused. If the model is not found locally, the existing one-time download fallback is used.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.9
  node test.mjs
  node test-toss.mjs
  node test-jump.mjs
  node render-jump.mjs
  Invoke-Item .\interaction-v39-vertical-preview.mp4
  node render-jump.mjs --mode=forward
  Invoke-Item .\interaction-v39-forward-preview.mp4

Both silent tests are 6s, 540x960 at 30fps. Optional --check runs without exporting video; --high exports 1080x1920 at 60fps. JSON reports have matching stems with -qa.json. Failed QA may still produce a diagnostic MP4 marked REVIEW (exit code 1); runtime failures are separate.

Crouch, push, free flight, landing compression and recovery. Rapier 240Hz calculates a free-flight root proxy at 2.65 m/s vertical launch; forward test adds 1.15 m/s forward velocity. Nominal no-drag apex ~0.36m and forward displacement ~0.62m. Independent leg IK preserves native segment lengths and detached ankle bindings; feet are pinned on ground phases. Arm swing and in-air knee tuck are selected from 72 candidates using complete 6Hz coarse paths and up to 8 60Hz finalists plus launch/landing event samples. QA checks actual sampled skinned mesh floor penetration (3mm), foot drift (4mm), ankle linkage (3mm), knee flexion (2.5rad), selected arm/leg intersections, projected balance, root displacement and joint translation speed. Full-body contact and coplanar/containment cases are not guaranteed by the existing triangle-edge tests.

Limitations: no articulated physical character, ground forces or force-based landing. Ground phases are kinematic; vertical transition velocities designed to match free flight using Hermite squat, horizontal speed starts/stops at flight boundaries. Balance is a projected hip/shoulder proxy. The jump is unladen; held objects and running jumps are not tested. Sampling is not continuous collision detection for skinned geometry. Inspection camera only. Synthetic tests use analytic mock flight, not real Rapier or GLB geometry. Actual runtime render not verified in build environment; report and visual approval required. No paid API.
