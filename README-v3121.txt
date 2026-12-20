EduShorts Character Interaction V3.12.1 — stair contact correction
Extract under D:\ChatGPT\ThreeJS beside the earlier releases. Run:
  cd D:\ChatGPT\ThreeJS\character-interaction-v3.12.1
  node test-stair.mjs
  node render-stair.mjs
  node render-stair.mjs --mode=high
  node render-stair.mjs --mode=down
Default rise 16 cm; --mode=high or --rise=high selects 20 cm; --high remains 1080p60. The --mode=down option can be combined with --rise=high. Duration 13 seconds. --check runs geometry checks without encoding.
Outputs: interaction-v3121-up-preview.mp4 / -qa.json; interaction-v3121-up-high-preview.mp4 / -qa.json; interaction-v3121-down-preview.mp4 / -qa.json.
Changes: delay vertical root transfer until lead foot lands; preserve double-support period; project pelvis height into the common reachable interval using actual rig segment lengths, without stretching bones; if reach is impossible use bounded leg solution for diagnostic preview and flag failure; raise and bend both arms and reduce counter-swing; separate 25 mm expanded stair box vs arm skin triangle check. All existing geometry and quality thresholds retained, plus reach and arm clearance diagnostics. The hand buffer is conservative and sampled, not continuous collision detection. Both up/down share the corrected planner. No production camera, Rapier, grip or earlier interaction modifications. Synthetic tests do not validate the real GLB, actual contacts, or visual result. No paid service calls.
