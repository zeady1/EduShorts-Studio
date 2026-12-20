EduShorts Studio V3.18-alpha — isolated component test package
Base: original V3.17.1 ZIP; all prior file contents preserved. Not a production approval.
Extract into D:\ChatGPT\ThreeJS. Use existing parent node_modules, Chromium and FFmpeg.
cd D:\ChatGPT\ThreeJS\character-interaction-v3.18-alpha
node test-integrated-v318.mjs
Send integrated-v318-qa.json, ragdoll-v318-qa.json, and interaction-v318-left-preflight-qa.json.
Individual tests:
node test-ragdoll-v318.mjs
node run-ragdoll-v318.mjs
node render-fall-left-v318.mjs --mode=left --check
Only after left QA passes: node render-fall-left-v318.mjs --mode=left --high
Scope: left side native rig mirror (direction, pivot foot, flex side, arm assignment, inspection camera); previous right source and limits unchanged. Left still uses prescribed reverse recovery, which is not yet corrected. Independent articulated proxy: 15 bodies, 14 joints, 65 kg, 240 Hz, 12 solver iterations, 8 CCD substeps; hinge limits on knees/elbows/wrists/ankles/neck, ball joints at hips/shoulders and fixed pelvis-torso. Animation-to-dynamic handoff inherits finite-difference velocity, dynamic-to-kinematic hold only after settling. No native skin retargeting, no animated get-up from ragdoll, no validated anatomical joint limits; not the completed full ragdoll engine. Proxy floor and joint-anchor gates 3 mm. Native geometry and motion thresholds remain unchanged. Tests report failures and try alternative friction values; no hidden threshold reductions. All tests use free local tools; no credits.
References for Rapier API and ragdoll architecture: https://www.rapier.rs/docs/user_guides/javascript/joints/ ; https://github.com/mattvb91/rapierjs-ragdoll . No external project code copied or installed.
Verification in sandbox: 1842 synthetic specification/transition checks, JavaScript syntax checks, original archive byte comparison. Actual Rapier and Three.js runtime not available (packages absent). Local user or Work must execute. No actual visual approval or new video claimed.
