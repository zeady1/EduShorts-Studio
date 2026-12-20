Character Interaction V3.11.1 — push/pull reach and posture correction

Extract into D:\ChatGPT\ThreeJS. Uses same installed parent dependencies and cached model. All V3.10.1 and earlier sources are unchanged. Only the V3.11 push scene, runner and push-motion settings are changed, plus new reach helper and test.

  cd D:\ChatGPT\ThreeJS\character-interaction-v3.11.1
  node test-push-reach.mjs
  node test-push-physics.mjs
  node render-push.mjs
  if (Test-Path .\interaction-v3111-light-preview.mp4) { Invoke-Item .\interaction-v3111-light-preview.mp4 }
  node render-push.mjs --mode=heavy
  if (Test-Path .\interaction-v3111-heavy-preview.mp4) { Invoke-Item .\interaction-v3111-heavy-preview.mp4 }

Video 11 seconds, same two masses. Optional --check emits a preflight report without video. Actual geometry checks remain at 60 Hz for finalists. An unreachable arm target no longer returns the arm to its rest pose; a bounded IK target is used for the diagnostic pose and the original target error remains in QA. Closer handle positions, shorter commanded travel (16 cm instead of 24 cm), continuous rest-to-handle approach with clearance, and torso effort varying during push versus pull. Distinct handle material and a more side-on inspection view. 144 candidate combinations, up to 12 finalists. Existing geometry/strict grip tolerances unchanged. Movement with missing bilateral contact is reported as a physical violation. No actual hand-driven force: physics still uses a scheduled controller and any failing video is diagnostic only. No guarantee of real mesh pass before local execution. Test-push-reach and test-push pass on synthetic input; browser/model and Rapier dependency not available in build environment. No paid API.
