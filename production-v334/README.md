# EduShorts V3.34 — full silent production batch

## Non-negotiable visual direction
**2D illustrated characters inside a 3D world.** The existing GLB skeleton is an invisible motion driver only. The existing Rapier physics, fall/recovery/walk, two-actor, environment, camera and story planner modules are retained. No replacement motion or physics engine is introduced.

## What this batch adds
- A more complete planar illustrated character rig: outlined limbs, torso silhouette, head/hair, eyes/pupils/highlights, brows, nose, mouth variants, fingers, cuffs/socks/shoes and four facial expressions.
- Per-limb camera-depth mapping to preserve 3D occlusion against the existing 3D environment and props.
- CPU rendering with the 3D room/props depth-tested behind the 2D art, soft contact shadows, vertical background grading, vignette and one-word Arabic caption treatment.
- A production-plan wrapper explicitly declaring `visualMode: 2d-in-3d` and `audioPolicy: deferred-final-stage`. The legacy `rig: 3d` field still identifies the hidden motion source only.
- A 3D balance explanatory cutaway, camera fit/safe-area/shake helpers, safe hand-to-prop attachment and detach, kinematic prop sync, seat-anchor extraction and adapters over existing sit/pickup state functions.
- A single-command silent export for the main scene and the cutaway.

## Build
Requirements: Node 22+, Python 3 with numpy, numba and Pillow (RAQM recommended for Arabic), FFmpeg and ffprobe on PATH. No paid API or new runtime package is needed.

Windows: run `start-v334.ps1` from the extracted project root.

Manual (uses the validated preview cache for a quick handoff):
```bash
node production-v334/run-qa.mjs
node production-v334/build-silent.mjs dist-v334
```
To regenerate the main scene from the current storyboard (CPU-heavy), add `--rebuild`; the cutaway remains cached:
```bash
node production-v334/build-silent.mjs dist-v334 --rebuild
```

Outputs:
- `EduShorts-V3.34-Full-Silent-Preview.mp4` — 14 s, 540x960, 30 fps, silent.
- `EduShorts-V3.34-Balance-Cutaway.mp4` — 3 s, 540x960, 30 fps, silent.
- `EduShorts-V3.34-QA.json` — media and pipeline QA.
- `production-v334/regression-qa.json` — regression suite.

The included validated main and cutaway previews were rendered at a 360x640 working resolution then upscaled to 540x960. The optional `--rebuild` path uses a faster 192x340 painter preview for the main scene, then upscales to 540x960. Set `PYTHON` to your Python executable if needed.

## What is and is not finished
Implemented and tested: the procedural illustrated 2D character layer driven by the original skeleton; per-part depth; current two-actor fall/recovery/walk proof; 15 environment presets; safe placement APIs; camera/story plan validation; cutaway geometry; silent H.264 export; prop-to-hand and seat-anchor adapters; existing sit/pickup state integration APIs.

Still not certified: native WebGL browser playback, exact 2D/3D contact and full containment across every action, complete sit/grasp/carry rendered scenes, arbitrary free-text-to-scene generation, final bespoke character artwork, all environment asset replacement, and performance on the user's Windows PC. The existing pusher preflight has a known floor-clearance issue in the old native rig test; the batch does not alter that old motion module. The expensive exhaustive two-actor suite is not part of this quick regression run.

**Audio is intentionally excluded**: no TTS, narration, forced alignment, audio mux, music or SFX is generated in V3.34. Word timings remain draft placeholders until a real narration is added in the final audio stage.
