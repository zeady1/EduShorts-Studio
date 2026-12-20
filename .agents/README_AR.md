# EduShorts — Curated Pre-Final Skills Pack v1

## What this is
A deliberately small, selected set of agent skills from the two uploaded archives. It is prepared for the EduShorts 2D-in-3D workflow and the inspected `production-v333` baseline. It is not a code patch and has not been installed into the user's D: drive project.

## Included now
**9 skills** under `.agents/skills/`:

### QA (4)
1. `risk-based-testing`
2. `visual-testing`
3. `bug-reproduction`
4. `test-planning`

### GameDev (5)
5. `game-feel`
6. `physics-tuning`
7. `game-visuals`
8. `create-game-assets`
9. `threejs-gltf-loading`

All selected skill directories include their original `SKILL.md` and bundled references/scripts/assets. Source material is preserved; EduShorts-specific restrictions and routing are in `EDUSHORTS-SKILL-INTEGRATION-POLICY.md` and `.agents/qa-project-context.md`.

## Intentionally not included in the active set
- Rigby2D: separate POC later, not a drop-in runtime.
- Three.js materials/lighting and scene setup: defer until the browser/WebGL path is verified; current tested v3.33 MP4 path is CPU-based and camera changes are protected.
- Audio design: after visual baseline.
- Release readiness: after the integrated candidate exists.
- Playwright automation and test reliability: only if browser preview becomes a supported test surface or flakiness is observed.
- Performance optimization: after a repeatable benchmark.

## Install into EduShorts
1. Extract this ZIP into a temporary folder.
2. Copy its `.agents/skills/` folder into the live EduShorts project's `.agents/skills/` folder.
3. If a skill folder already exists, compare before merging; never overwrite it blindly.
4. Merge `.agents/qa-project-context.md` with any existing QA context; do not overwrite local project notes.
5. Read `EDUSHORTS-SKILL-INTEGRATION-POLICY.md` before using the skills.
6. Do not change project runtime code just by installing skills. First run the current baseline test and preserve the results.

## Important
Skills are agent instructions, not runtime dependencies. This ZIP does not install npm packages, alter Three.js/Rapier, modify Camera Engine V2, or add a new renderer.
