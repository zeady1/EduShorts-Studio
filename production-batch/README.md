# EduShorts V3.32 — integrated production batch (candidate)

Visual direction: **2D illustrated characters inside a 3D world**. The existing RobotExpressive skeleton is an invisible motion driver; it is not intended as visible final character artwork. `rig2d.mjs` reads the original bone transforms and renders a planar articulated proxy (flat ellipse shapes) on a camera-facing plane per actor. The world, camera, physics and old viewer remain unchanged. The existing viewer callback supplies the plan/camera and two actor groups. On seek/reset the adapter disposes and rebinds its shapes. Original mesh visibility is restored on disposal. This is a prototype, not final artwork: per-actor plane depth approximates occlusion, limb layering is fixed, 2D contact, facial acting, floor alignment and native WebGL playback are not certified. The planner still uses its legacy `rig: 3d` field to identify the hidden motion source; the optional new viewer is the actual 2D display layer. No 3D render is claimed as a 2D proof.

## Run
Extract into a separate folder. Run `start-production-batch.ps1` or `python -m http.server 8765 --bind 127.0.0.1` from the project root. Open `http://127.0.0.1:8765/production-batch-preview.html`. The old viewer and all its files remain available. The new viewer is silent and uses draft word times. It has not been run in a WebGL browser in this session.

## Media integration
`timing.mjs` validates an externally supplied word alignment against the script and fixed existing motion duration, and exports one-word SRT captions with Western digits. It rejects missing words, overlaps and shot-crossing words through the existing planner. `export-media.mjs` validates stream duration with ffprobe, then uses local FFmpeg to mux video, audio, and an Arabic selectable subtitle track. No paid API, no actual TTS, no forced alignment, no embedded styled captions yet. The smoke test uses synthetic silent audio, black video and the draft timing as test fixtures only; it is not a narrated proof-of-concept. Requires ffmpeg and ffprobe for media tests/export only. Do not set aligned status unless real word timings are obtained from the narration.

## Batch QA
`node production-batch/run-qa.mjs` runs tests for the 2D adapter, media mux and existing camera/environment/placement components; stops at first failure. The adapter test loads the actual GLB, applies its Walking animation and synthetic tilt with planned cameras at 420 samples; checks transform preservation, finite planar geometry, disposal and reset. It does not certify the actual full fall or two-actor scene visually. No full physics rerun in this batch.

## Remaining delivery gates (do not mark as passed)
- Complete visual 2D art and rig, proper limb depth and world/prop occlusion, and contact retargeting.
- Native browser render of the actual integrated 10–15 s scene; validate user PC performance.
- Finish environment interactions (sit/grasp/move), cutaways, camera staging, lighting/shadows and effects; keep existing engines and use adapters rather than duplicate systems.
- Real Saudi Arabic narration with measured word timing, styled per-word caption burn-in, SFX and final export.
- Script-driven shot orchestration beyond the currently supported fixed scene; production QA of a short proof then expand only after approval under source-rules.md.
