# EduShorts — Skill Integration Policy (Pre-Final)

## Purpose
This bundle adds only agent guidance and reference workflows. It does not add a new runtime engine, change project code, install npm packages, or alter existing animation/physics/camera behavior.

## Install location
Copy the included `.agents/skills/` folders into the EduShorts project at `.agents/skills/`.

If a skill with the same name already exists, do not overwrite it. Diff it first and merge only missing material. If `.agents/qa-project-context.md` already exists, compare and merge the EduShorts facts; do not replace project-specific notes silently.

## Skills selected for use before the visual integrated test

### QA
- `risk-based-testing`: rank failure modes and direct test effort to the risky parts of the animation/render pipeline.
- `visual-testing`: compare actual exported frames against reviewed baselines using local tools only.
- `bug-reproduction`: produce deterministic, minimal reproductions and regression checks for animation, physics and rendering defects.
- `test-planning`: produce a concise test matrix and entry/exit criteria for the next integrated scene.

### Game development
- `game-feel`: use the timing, anticipation, impact, settle and follow-through principles; keep visual effects separate from collision bodies.
- `physics-tuning`: apply fixed-step, interpolation, damping, CCD and contact-diagnostic principles to the existing solver only.
- `game-visuals`: define and validate the 2D-in-3D look using lightweight techniques compatible with the current CPU renderer.
- `create-game-assets`: standardize character art, sprite/cutout preparation, transparency, previews, asset manifests and provenance.
- `threejs-gltf-loading`: work with the existing Three.js r187 GLB character/animation path; no version upgrade.

## Explicitly deferred (do not install/use in the production path yet)
- `Rigby2D`: separate proof-of-concept only after the existing v3.33 visual pipeline has a stable baseline. It is not a drop-in Three.js runtime and must not replace the current hidden GLB skeleton without an adapter test.
- `threejs-materials-lighting`: defer until the browser/WebGL rendering route is verified or the CPU renderer gains a supported lighting/shadow path.
- `threejs-scene-setup`: defer because the project already has a camera/scene pipeline and Camera Engine V2 is protected.
- `camera-systems`: defer; the Zack-derived camera planning and existing camera implementation must not be duplicated or rewritten.
- `audio-design`: add when the project starts the audio/SFX and voice-mix stage.
- `release-readiness`: add after the full integrated test has a candidate build and evidence.
- `playwright-automation` and `test-reliability`: add only if the browser preview is verified and browser UI tests become part of the supported path or show flakiness.
- `performance-optimization`: add after a repeatable benchmark identifies a measured bottleneck; do not optimize by guesswork.

## Required order
1. Read `.agents/qa-project-context.md` and inspect the live project, not just this archive.
2. Run the current baseline test and preserve its output.
3. Build the risk matrix and concise test plan.
4. Apply the visual/game-feel/physics/GLB guidance one subsystem at a time.
5. Run automated QA after each code change; capture and inspect MP4 frames.
6. Produce the 10–15 second integrated visual proof using the existing pipeline.
7. Only after the visual proof passes, proceed to audio/caption integration and later deferred skills.

## Stop conditions
Stop and report instead of proceeding if the live project version differs materially from the context, an existing skill conflicts, a test regresses, the change touches protected camera/physics/rig code, an external/paid dependency is proposed, or a required tool/model is unavailable.
