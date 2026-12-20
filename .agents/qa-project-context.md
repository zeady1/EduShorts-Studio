# EduShorts — Live QA Project Context (refreshed 2026-12-14)

## Project identity and current baseline
- Product: EduShorts Studio, an educational short-video production pipeline.
- Current source snapshot: `3.35-character-body-candidate` (V3.35), based on the available mounted project folder and archive.
- Development workspace used for this integration: `v335-work/character-interaction-v3.26-two-actor` (container snapshot). This is not a direct mount of the user's Windows D: drive.
- Last user-confirmed Windows project root in prior work: `D:\ChatGPT\ThreeJS`; current V3.35 Windows folder was not directly inspected from this session.
- Source project archive: `EduShorts-v3.35-character-body-candidate.zip`.
- Visual direction is mandatory: illustrated 2D characters inside a 3D world (2.5D / 2D-in-3D). Do not replace the 2D presentation with visible 3D characters.

## Architecture to preserve
- Visible character art: procedural vector/2D body parts in `production-v334/rig2d-styled.mjs`.
- Hidden motion source: existing GLB skeleton/animation from `assets/RobotExpressive.glb`; 2D art reads joint positions and must not write to native skeleton transforms.
- Depth/visibility adapter: `production-v334/rig-depth.mjs`.
- CPU export renderer: `production-v334/render-2d.py` with FFmpeg; it is the verified silent-export path.
- Story/shot planning: `story-camera/planner.mjs` and `production-v334/plan.mjs`.
- Camera path is protected, including Camera Engine V2 / inherited camera behavior. `production-v334/camera-tools.mjs` and the existing story/camera path may be inspected, but do not rewrite or replace the camera engine.
- Existing physics, fall/recovery/walk and interaction systems are preserved. Existing Rapier bundle is `.vite-v319/deps/@dimforge_rapier3d-compat.js`; project integration notes identify Rapier 0.21.0, but the bundled module does not export a version constant.
- Three.js runtime import is `.vite-v319/deps/three.js`; runtime check reports `THREE.REVISION === 187` (Three.js r187).
- Environments and placement: `environment-v330/` and related environment modules; 15 environment presets.
- Cutaway: `production-v334/balance-cutaway.mjs` and inherited cutaway modules.
- Audio, voice, music, SFX and final speech alignment are intentionally deferred until after visual integration is stable.

## Current build and test entry points
- Full V3.35 regression suite: `node production-v335/run-qa.mjs` (9 suites).
- Character preview: `node production-v335/build-body-preview.mjs <new-output-folder>`.
- Character turnaround sheet: `node production-v335/build-body-sheet.mjs <new-output-folder>`.
- User entry point: `start-v335.ps1`.
- V3.35 output target: 540x960 H.264, 30 fps, 420 frames, 14 seconds, no audio; working render is 240x426.
- The 3-second cutaway is a separate illustrative geometry sequence, not a full fluid simulation.

## Baseline QA evidence captured for skill integration
- `production-v335/run-qa.mjs`: 9/9 suites passed before skill installation.
- Suites: V3.34 2D/interaction/camera/cutaway adapters; V3.33 story/cutaway baseline; recovery regression; walk regression; environment styling; environment placement; synthetic sit-state; synthetic seat-support; V3.35 body profiles/front-side-back rig.
- `production-v335/test-body-design.mjs` checks four body profiles and front/side/back views, including native skeleton transform invariance.
- Fresh CPU preview built to a separate output folder; FFprobe validated H.264 540x960, 30 fps, 420 frames, 14 seconds, no audio.
- Representative exported frames at 0, 65, 200 and 419 were visually inspected. They are useful for baseline comparison but are not final art approval.

## Known limitations — do not report as passed
- Character artwork is procedural vector artwork, not final hand-authored sprite sheets.
- Native WebGL/browser rendering remains unverified (prior environment reported EGL initialization failure).
- Full per-pixel 2D/3D contact, occlusion, hand grip and exhaustive two-actor collision certification remain incomplete.
- Legacy pusher floor-clearance issue is inherited and remains unresolved.
- Exhaustive V3.27 two-actor test was not completed.
- Full sit/grasp/carry/prop interaction scenes are not yet certified; existing sit/seat checks are synthetic.
- Arbitrary free-text-to-storyboard and automatic scene generation are not certified.
- No benchmark on the user's Windows PC has been performed in this integration.
- The current mounted environment is Linux; Windows path and GPU behavior must be verified on the user's machine separately.

## Workstation constraints
- Target workstation from supplied project context: Intel Core i5-4570, 8 GB RAM, NVIDIA GeForce 210 1 GB.
- Prefer CPU-compatible local workflows, low-resolution previews, bounded memory, and no GPU-only features or large local generative models.
- No paid APIs, hosted rendering, cloud visual-testing services, or new subscriptions.

## Skill integration constraints
- Skills are guidance/reference only. They must not add runtime packages or alter project code merely by being installed.
- Visual testing must use local FFmpeg frame extraction and local image comparison; do not use Chromatic, Percy, Argos CI, BrowserStack or other hosted services.
- Bug reproduction must use deterministic inputs and project-native regression tests. The bundled `regression-check.mjs` requires a Git repository and JUnit test runner; this workspace has no `.git`, so do not run it until a real Git worktree is available.
- `game-feel` and `physics-tuning` are principle references only. Do not copy Godot/Unity code into EduShorts.
- `game-visuals` must stay within the current CPU renderer's supported effects; defer real-time WebGL lighting/material changes.
- `create-game-assets` may use its local scripts for asset reports/contact sheets. Do not install Pillow automatically; check the existing Python environment first.
- `threejs-gltf-loading` must target the existing Three.js r187 and GLB loader path. Do not run `npx`, download decoders, or upgrade Three.js.
- Rigby2D is deferred to a separate proof-of-concept; do not install it into the production path.
- Preserve Camera Engine V2, Three.js r187, Rapier, the hidden GLB skeleton, and the current CPU renderer.
- Do not delete, rename, mass-format, or overwrite existing project files. All outputs must use new paths.
