Character Interaction V3.11 — bilateral push / pull

Independent scene. All 51 files from V3.10.1 preserved byte-for-byte. No changes to prior locomotion, hand, camera, jump, chair, transfer or physics files. Extract into D:\ChatGPT\ThreeJS; uses existing parent node_modules, Chromium and FFmpeg. Copies existing RobotExpressive.glb from prior versions if available; otherwise the existing one-time free download fallback.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.11
  node test-push.mjs
  node test-push-physics.mjs
  node render-push.mjs
  if (Test-Path .\interaction-v311-light-preview.mp4) { Invoke-Item .\interaction-v311-light-preview.mp4 }
  node render-push.mjs --mode=heavy
  if (Test-Path .\interaction-v311-heavy-preview.mp4) { Invoke-Item .\interaction-v311-heavy-preview.mp4 }

Silent 11s 540x960 30fps videos and matching -qa.json reports. Optional --check produces diagnostic report without exporting video; --high exports 1080x1920 60fps. A nonzero exit may indicate a completed diagnostic video; check the report. A runtime exception does not produce a usable new video. test-push-physics.mjs exercises Rapier directly, without browser; it must be run in the user's installed environment. The runner still exports a diagnostic preview if the physics or geometry gate fails.

5kg vs 18kg; same friction coefficient 0.32, force cap 85N, desired forward travel 24cm and return. Rapier crate rigid body with mass, floor contact, gravity, friction, 240Hz steps, CCD, and bounded position/velocity feedback force. No direct setting of dynamic position during motion. Rotations and lateral x movement constrained. The rendering follows actual physics samples including vertical settling; visible knobs/stems are geometrically attached, not separate Rapier colliders. Force controller is not supplied by hands; force is timed to the commanded engaged phases, with actual measured skin contact evaluated afterward. A geometry failure invalidates the hand-driven illusion, even when crate physics passes. The heavier case uses more crouch and forward lean. Stationary planted feet, no walking or turning.

0–0.5 ready; 0.5–2 approach; 2–3 close; 3–5 push; 5–6 hold; 6–8 pull; 8–9 settle; 9–10 open; 10–11 withdraw. Dual independent native hand adapters use previously measured 16cm sphere grip angles; two knobs with stems are attached to one box. Search 108 combinations of box distance, grip height, two forearm rolls, and elbow pole. Whole path screening at 4Hz; up to 8 finalists checked at 60Hz. Checks: actual skinned triangle proximity for each knob, digit intersections vs rest baseline, selected limb crossings, triangle intersection with inset box/stems, foot drift, ankle connection, floor penetration, knee flexion, endpoint error, balance proxy and joint speed. Strict enclosure remains separate from geometric contact; known inherited grips may fail strict enclosure. Reports preserve all violations; no QA threshold relaxation. Best failing candidate marked REVIEW, not a pass.

Limitations: not a full articulated force/contact solver or hand-generated force. No physical walking or dynamic balance. Sampled geometry, not continuous collision detection for character; triangle tests do not guarantee detection of all fully contained volumes. No direct runtime testing with real GLB, Rapier or browser in build environment. Synthetic tests and syntax checks are not actual animation validation. No paid API.
