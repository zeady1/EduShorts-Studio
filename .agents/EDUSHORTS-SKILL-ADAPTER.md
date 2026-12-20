# EduShorts Skill Adapter — V3.35

This file has precedence over generic examples in the bundled skills when they conflict with the live EduShorts architecture.

## Non-negotiable invariants
1. Product look: 2D illustrated characters in a 3D world. The hidden GLB skeleton is only the motion source; visible characters remain 2D vector/cutout parts.
2. Preserve Camera Engine V2 and the existing story/camera path.
3. Preserve Three.js r187, the current Rapier bundle/solver, the existing hidden GLB rig, and the CPU triangle depth renderer.
4. No paid services, subscriptions, hosted visual testing, new physics engines, runtime packages, or automatic dependency upgrades.
5. No project code edits are authorized merely by installing a skill. Any future code change must be isolated, reversible, narrowly scoped, and regression-tested.

## Skill-by-skill use
- `risk-based-testing`: rank character silhouette/depth/occlusion, 2D-to-3D contact, fall/recovery, camera framing, export integrity, memory and Windows compatibility first. Use a short risk register, not a broad business/revenue template.
- `visual-testing`: use the current CPU export, FFmpeg/ffprobe, representative frame extraction and local pixel/image-diff tools. Hosted services and cloud screenshot APIs are prohibited.
- `bug-reproduction`: deterministic inputs, fixed output paths, minimal reproductions and project-native regression tests. The supplied Git bisect/worktree script is not runnable in this snapshot because no `.git` directory exists; keep it as an optional reference, do not invoke it.
- `test-planning`: one concise integrated test plan with entry/exit criteria and PASS/FAIL/BLOCKED/NOT TESTED labels.
- `game-feel`: apply anticipation, impact, settle and follow-through only to the visible 2D presentation layer. Never alter collision geometry or camera shake behavior without a separately measured, approved change.
- `physics-tuning`: principles only. Any future tuning must target the existing Rapier solver, one parameter at a time, with before/after metrics. Do not copy Godot or Unity snippets.
- `game-visuals`: stylized lightweight visual treatment supported by the current CPU renderer. Do not assume WebGL, real-time global illumination, expensive particles, texture sampling or cast shadows are available.
- `create-game-assets`: maintain consistent body profiles, front/side/back turnarounds, alpha/transparency checks, dimensions, pivots, asset manifest, provenance and license records. Use the bundled local scripts only when the relevant raster assets exist.
- `threejs-gltf-loading`: existing Three.js r187 and GLB loader only. Inspect existing loader behavior before any change; no `npx`, decoder downloads, flattening, hierarchy joins or version upgrades.

## Explicitly deferred
- Rigby2D: separate isolated POC only after the current 2D visual pipeline is stable; no production integration now.
- Three.js materials/lighting, scene setup, camera systems, audio design, release readiness, Playwright automation, test reliability and performance optimization: follow the re-entry criteria in `DEFERRED-TOOLS.md`.
- Audio, narration, music, SFX and speech-aligned captions remain the final stage, after visual integration.

## Local tool safety
- `asset_report.py` is read-only.
- `build_preview_sheet.py` writes only to the explicit `--out` path.
- `regression-check.mjs` creates temporary Git worktrees and removes them on completion; it requires a Git repository and JUnit-compatible runner. It was not run in this no-Git snapshot.
- Never run commands from generic skill examples without translating them to this project and checking their effects first.
