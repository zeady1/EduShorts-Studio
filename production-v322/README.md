# EduShorts V3.22 Preview

Purpose: a production-oriented kinematic get-up, not a force-driven robotics controller. This version is based on V3.20 Hybrid; V3.21 RC7 remains separate research history. Existing approved files are unchanged.

## Run
1. Extract the archive to a new directory (do not overwrite an older project).
2. Run `python -m http.server 8765 --bind 127.0.0.1` from that directory, or run `start-v322.ps1` in PowerShell.
3. Open `http://127.0.0.1:8765/production-v322.html?dir=left&mu=0.8` in a local browser. Use `dir=right` and `mu=0.6`, `0.8`, or `1.05` for the six known cases. Play/Pause and seek are provided. Seeking reconstructs support history and can be slower than playback.
4. `node production-v322/test.mjs` re-runs the pose tests. `node production-v322/native-audit.mjs left 0.8 cached` re-runs the native GLB CPU audit. Both use bundled dependencies.

## Architecture
`makeClip` builds a library of six saved assisted-origin recovery tracks. `planRecovery` accepts a settled physical pose with linear/angular velocity, validates floor and joint constraints, selects the closest yaw/horizontal aligned reference, rejects unmatched/moving poses, and blends bounded joint-local differences into the clip using forward kinematics. This is animation playback with no runtime recovery torque. The preview loads prerecorded physical falls; the existing native retarget adapter provides support correction and hand IK. No new live Rapier simulation or locomotion handoff is wired into this preview. The separate planRecovery interface can accept a live solver snapshot when integrated. Do not assume general terrain, arbitrary fall poses or obstacle clearance are supported.

## QA and release gate
- Six saved physical fall + recovery tracks match the old approved-origin track numerically; twelve synthetic aligned/offset variants pass proxy floor, joint, velocity and standing tests. They are not independent live falls; the 8 mm vertical offset is a narrow blend test.
- Six original cases pass the CPU native GLB sampled mesh audit at 60 Hz. The twelve variants have not passed a native GLB audit; adjacent groups and inter-frame/containment intersections are not comprehensively checked. Proxy collision overlaps inherited from V3.20 remain a diagnostic, not certified safe physics.
- Browser execution in the current environment was blocked (ERR_BLOCKED_BY_ADMINISTRATOR). New preview rendering and visual sign-off are pending. Do not claim new video or visual approval.
- Next: confirm playback in a browser, run visual review, integrate with live settled snapshots and standing-to-walking controller, and add front/back regressions. Keep RC7 as research only.
