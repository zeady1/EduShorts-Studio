Character Interaction V3.8 — stationary vertical toss and catch
Independent extension of V3.7. Existing scene, camera/locomotion, physics/contact, grip, transfer and floor-pickup modules are byte-identical. No audio or paid API.

Extract into D:\ChatGPT\ThreeJS. Reuses the existing parent node_modules, Playwright Chromium, ffmpeg/ffprobe, and RobotExpressive GLB from sibling folders; if missing, attempts the same model download.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.8
  node test.mjs
  node test-toss.mjs
  node render-toss.mjs
  Invoke-Item .\interaction-v38-low-preview.mp4
  node render-toss.mjs --speed=high
  Invoke-Item .\interaction-v38-high-preview.mp4

Optional --check runs preflight without video; --high changes video resolution/rate (1080x1920 60 fps), NOT launch speed. Default video 8 seconds, 540x960 30fps. Reports: interaction-v38-low-preview-qa.json and interaction-v38-high-preview-qa.json. Nonzero exit may mean a completed diagnostic render, not a runtime failure. Previous commands remain unchanged, see README-v37.txt.

Test starts with the 16cm ball held, then wind-up, upward launch at 3s, Rapier free flight at 240Hz, descending catch at predicted height, velocity-matched recovery, return to hold. Low and high launch velocities 2.4 and 3.2 m/s. 120 candidate poses/paths for each speed; 16 coarse complete paths; up to 6 finalists checked at 60Hz plus release/catch event samples. Geometry gate rejects sampled skin penetration >3mm, endpoint error, collisions between selected regions, foot drift, held contact failure, missing visible free-flight separation, or excessive joint/object speed. Strict inherited grip enclosure remains separate and may fail. Report retains all failures; diagnostic video labeled REVIEW if geometry gate fails. No fake PASS.

Limitations: stationary same-hand vertical toss only. Free-flight sphere is simulated with gravity, damping, CCD and floor collider; hands are not Rapier colliders. The catch is planned, not a force-based collision or reactive grasp; hand motion and grip are kinematic. Velocity continuity at release and catch is designed into Hermite paths, not a guarantee of impact realism. Mesh collision checks sample selected regions, not full-body CCD. No real-model/browser/Rapier execution in build environment; synthetic fixture tests do not verify real-world geometry or the Rapier integration. Final visual and actual runtime QA required.
