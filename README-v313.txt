EDUSHORTS CHARACTER INTERACTION V3.13 - Phase D1: TWO CHARACTERS

Extract into D:\ChatGPT\ThreeJS\character-interaction-v3.13.
Use the existing Node / Three.js / Vite / Playwright / FFmpeg setup. No paid API.
PowerShell:
  node test-partner.mjs
  node render-partner.mjs
  node render-partner.mjs --mode=handoff
The renderer produces interaction-v313-handshake-preview.mp4 and
interaction-v313-handoff-preview.mp4, each 10 seconds, plus matching -qa.json.
Optional --check (no video) or --high (1080p60). The local model is copied from
an earlier folder if present. Otherwise the existing free model download is used.
A nonzero exit status with a video means QA review required, not a rendering crash.

Two independent native RobotExpressive skeletons, different material tints.
Stationary foot support, calibrated arm lengths, bounded reach, individual
finger joints, a shared handshake centre with two gentle shake cycles, and
continuous ball path with donor, dual hold and recipient phases. Contact is
measured on the actual skinned triangles. Character/character intersection
counts are capped at 100 per sampled pose. Finger crossings compared to native
rest baseline. Handshake palm gap threshold 12 mm, at least two nearby digits
per hand; vertex/triangle proximity, not proof of a natural interlocked grip.
Handoff keeps inherited strict sphere grip QA (3 mm skin depth, finger contacts,
2 mm palm gap and enclosure). A failed candidate is not accepted just because
its video exists. Foot bone drift is a stationary-support proxy, not dynamic balance.
Candidate search: spacing, shoulder height offset, side, forearm roll, palm
separation, then local refinement and 60 Hz final candidate QA. All paths are
kinematic. No hand forces, full own-body collision, continuous collision detection,
closed-volume containment test or physical handshake constraint. No walk/push
between characters in this phase. Local inspection camera, not a modification
of Camera Engine V2. Prior files copied without edits. Model/browser render
not executed in build environment; visual fit is not confirmed by timeline tests.
