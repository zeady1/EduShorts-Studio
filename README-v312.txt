EduShorts Character Interaction V3.12 — stairs
Extract next to the earlier versions under D:\ChatGPT\ThreeJS. Uses the existing Vite, Three.js, Playwright Chromium and FFmpeg setup. It reuses a valid RobotExpressive.glb from neighboring versions when available; otherwise fetches the public Three.js example model.

PowerShell:
  cd D:\ChatGPT\ThreeJS\character-interaction-v3.12
  node test-stair.mjs
  node render-stair.mjs
  node render-stair.mjs --mode=down
  # optional: --check for QA only, --high for 1080p60
Outputs:
  interaction-v312-up-preview.mp4
  interaction-v312-up-preview-qa.json
  interaction-v312-down-preview.mp4
  interaction-v312-down-preview-qa.json
A 13-second diagnostic render is retained even if the geometry gate fails (exit code 1, REVIEW REQUIRED). Startup/runtime errors instead produce a QA JSON and no video. No paid API calls.

Independent test scene: three 16 cm risers, tread sized to actual reference foot length; step-to gait (both feet on each tread), fixed world foot targets in stance, foot elevation before crossing the riser, native leg IK and detached ankle correction. 72 candidate paths; coarse screen, then up to 8 full 60 Hz scans. Triangle vs stair-box check with 3 mm tolerance, selected limb crossing checks, measured foot surface drift/contact, joint speed and approximate support balance. No physical articulated gait, dynamic stability, continuous collision detection, alternating stair strides, stair approach or turn. Inspection camera only; production camera remains untouched. All files inherited from V3.11.2 are byte-identical. Synthetic assertions and JS syntax checked; real model, browser and Rapier-dependent regressions not executed in build environment.
