# EduShorts V3.33 — silent visual production batch

Additive to V3.32. Visible characters are flat 2D art, driven by the existing hidden GLB skeleton and physics/animation. World, props, and camera are 3D. No audio generation, alignment, or audio/SFX work in this batch; those are deliberately last. The current planner's legacy `rig: 3d` identifies the hidden motion driver, not the on-screen characters.

## Quick preview (Windows or Linux)
From the extracted project root, use Node 22+ and Python 3 with numpy, numba, Pillow (RAQM for Arabic), plus FFmpeg/ffprobe on PATH. `node production-v333/build-silent.mjs production-v333/example-plan.json silent-preview.mp4` runs the existing physical fall and hybrid recovery/walk pipeline, applies the new 2D depth adapter and shot plan, then makes a silent MP4 without requiring WebGL. Choose a new output path each time. It uses local assets and no paid API. For the optional browser viewer, serve this directory via `python -m http.server 8765 --bind 127.0.0.1`, then open `http://127.0.0.1:8765/production-v333-preview.html`; this browser route was not verified. The former viewers are retained.

## Components
- `rig-depth.mjs`: wraps the V3.32 rig, adds a neck connector and per-piece depth while preserving the projected shape. Rendering-only depth approximates occlusion; no exact 2D/3D contact certification. Original native transforms remain read-only.
- `export-2d.mjs`: CPU export bridge derived from the existing native audit/display adapter, reuses production-v327 pusher, V3.30 environment fall, V3.22 recovery, V3.24 walk and story-camera planner. No replacement solver. The existing example uses a single fixed 14 s scenario and draft word times. The proof is one measured-proxy-impact case, not a simultaneous two-body physics solve.
- `render-2d.py`: triangle z-buffer offline preview for 2D pieces and shaded 3D props, with Arabic single-word burn-in. CPU preview does not sample full native textures, shadows or post-processing. 540x960, 30 fps.
- `cutaway.mjs`: actual 3D open pipe geometry and animated flow markers, standalone reusable illustration; not fluid simulation. Export it using `node production-v333/export-cutaway.mjs temp-cutaway`, then `python production-v333/render-2d.py temp-cutaway cutaway.mp4`.
- `render-sequence.mjs`: validated concatenation of compatible silent video files; a manifest is `{ "clips": [{ "file": "first.mp4" }, { "file": "second.mp4" }] }`, with paths relative to manifest. It does not infer a storyboard from free text. `node production-v333/render-sequence.mjs manifest.json combined.mp4`.

## QA
Run `node production-v333/test.mjs`. See the included `qa.json` for actual checks and tested MP4 properties. Old modules and their files are kept byte-for-byte. New code and output have not been benchmarked on the user's Windows PC. Visual art remains a prototype; the full range of environment interactions (sit, grip, carry), richer 2D art, lights/shadows, and script-driven arbitrary scenes still require integration and verification. Audio and true word alignment are intentionally deferred. No final production sign-off.
