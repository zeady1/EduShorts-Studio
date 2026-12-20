Character Interaction V3.7 — stationary floor pickup
Independent new scene. V3.6.1 transfer and V3.5 locomotion source files remain byte-identical. No paid API, no audio.

Extract into D:\ChatGPT\ThreeJS. Reuses existing parent node_modules, Playwright Chromium, ffmpeg/ffprobe and the existing RobotExpressive GLB from sibling folders. If missing, the renderer attempts the same free model download.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.7
  node test.mjs
  node render-floor.mjs
  Invoke-Item .\interaction-v37-preview.mp4

Optional --check writes interaction-v37-preflight-qa.json without video; --high renders 1080x1920 at 60fps. Default 12s, 540x960, 30fps. Original transfer test remains available with node render-transfer.mjs; original turning test with node render.mjs.

Timeline: 0–1 ready; 1–4 lower hips, bend knees, reach; 4–5.5 close fingers around stationary ball; 5.5–9.5 rise with ball; 9.5–12 hold. Ball diameter 16cm. No table. Fixed V3.4.2 right grip from the measured render. Independent left-arm posture only; no transfer.

Candidate search: 216 geometry screen poses/routes, 18 coarse complete paths, 36 refined paths, up to 6 finalists evaluated across 12 seconds at 60Hz. Leg IK preserves foot position/orientation and native ankle attachment; root pitch and hip translation use measured leg dimensions. Report includes foot surface drift, knee flexion, ankle linkage, arm endpoint, joint-motion speed, balance proxy, penetration, sampled skin crossing, grip contact and strict enclosure. Rapier validates stationary ball/floor support independently. No full-body physical balance simulation, force-driven grasp or continuous collision detection. Geometric collision checks are sampled; selected arm/leg regions only. The balance estimate is a projected hip/shoulder proxy, not COM. Ball remains at nominal floor height until grip closure, then moves on the programmed continuous path. Strict enclosure remains inherited and may fail; best diagnostic route is rendered with REVIEW if geometry gate fails. Nonzero exit can indicate a completed diagnostic video, not a runtime crash.

Verification: original synthetic tests plus V3.7 synthetic timeline, continuity, flexion and audit gate tests; syntax checks. Real GLB/Three.js/browser render not available in build environment. No real-geometry pass claimed. Send interaction-v37-preview.mp4 and interaction-v37-preview-qa.json after running.
