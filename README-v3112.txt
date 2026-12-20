Character Interaction V3.11.2 — grip-only refinement
Extract under D:\ChatGPT\ThreeJS. Run:
  node test-push-grip.mjs
  node render-push.mjs
  node render-push.mjs --mode=heavy
Output: interaction-v3112-light-preview.mp4 / interaction-v3112-heavy-preview.mp4 and matching -qa.json.
The initial V3.11.1 motion planner still selects the crate placement and body trajectory. A second search changes only independent finger calibrations (fixed ball-anchor coordinates) and forearm roll around the virtual anchor. Original grip is retained as a fallback. 100 combinations are screened at 4 Hz; up to eight finalists are evaluated at 60 Hz. Existing collision thresholds are unchanged. Baseline grip metrics, fit options and selected grip metrics are included in the report. REVIEW means diagnostic output, not approval.
The physics, posture, crate geometry, camera and schedule are unmodified. Actual force is still scheduled, not produced by physical hands. No real model/browser/Rapier run in the authoring environment. No guarantee of solving all visible grip defects or strict geometric enclosure. A fallback may reproduce the original result if no tested improvement is found.
