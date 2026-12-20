Character Interaction V3.10 — sitting and standing

Independent experiment; every V3.9 file is unchanged (including its README.txt). Existing model, camera, grip, locomotion, pickup, toss, and jump modules remain untouched.

Extract the ZIP into D:\ChatGPT\ThreeJS. Uses existing parent node_modules (three, vite, playwright), Chromium and FFmpeg/ffprobe. Reuses RobotExpressive.glb from V3.9 or other prior folders; otherwise uses the existing one-time free download fallback.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.10
  node test-sit.mjs
  node render-sit.mjs
  Invoke-Item .\interaction-v310-standard-preview.mp4
  node render-sit.mjs --mode=low
  Invoke-Item .\interaction-v310-low-preview.mp4

Both 9s previews are silent, 540x960 at 30fps. Matching reports: interaction-v310-standard-preview-qa.json and interaction-v310-low-preview-qa.json. Optional --check performs preflight without exporting video; --high exports 1080x1920 at 60fps. If no candidate meets the thresholds, the best diagnostic path is marked REVIEW and process exits 1 after producing the report and (unless --check) video. Runtime failures produce a separate error report. No paid API.

Schedule: 0–0.8s standing; 0.8–1.3 preparation; 1.3–3.3 descent; 3.3–5.4 seated; 5.4–6 leaning forward; 6–8 rising; 8–9 standing.

Chair top height computed from native ankle height plus lower leg length, minus 7cm (standard) or 16cm (low), minimum 24cm. Width derived from rig; seat depth 47cm. Each candidate fixes chair position before depth calibration. 72 combinations of backward hip shift, final trunk pitch, preparatory lean, seat front edge and arm angle; 13 bounded depth calibration iterations per candidate; complete paths screened at 8Hz, up to 10 finalists at 60Hz plus event boundaries. Actual skin triangles clipped to the seat footprint to estimate hip/thigh support contact; seat gap tolerance -3mm to +8mm. Chair boxes tested against skinned triangles with 3mm inset. Checks pinned feet (4mm), ankle connection (3mm), floor depth (3mm), knee flexion (2.5rad), selected limb intersections, root tracking (3mm), balance proxy and joint speed (4m/s). No support contact during standing is required.

Limitations: this is kinematic animation and static geometry, not a force-based seat or articulated balance solver. Seat contact is geometric; no force or load transfer simulation. Balance proxy uses hip/shoulder projection. Triangle/box checks do not guarantee fully contained volume detection, and selected limb triangle checks do not cover all body pairs or continuous collisions. Seat penetration metric is support surface undercut when seat box intersects, not full volumetric depth. Only two chair heights and stationary aligned approach. Runtime model geometry and browser render not exercised in build environment. Synthetic assertions do not prove actual animation quality. Review both reports and videos before approval.
