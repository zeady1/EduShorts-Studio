# EduShorts V3.35 — Character Body Design

## Visual direction
2D illustrated characters inside a 3D world (2.5D). The existing GLB skeleton remains an invisible, read-only motion source. The existing Rapier, fall/recovery/walk, interaction, environment, camera, story-planning and silent-render pipelines are reused.

## Character artwork changes
- Four reusable body profiles: Athletic, Relaxed, Slim and Stocky.
- Anatomical torso silhouette with broad shoulders, chest, tapered waist and pelvis bridge.
- Tapered upper/lower arms and legs sized relative to the existing skeleton.
- Defined hands with four fingers and a thumb, sleeve/wrist cuffs, knee caps and trouser seams.
- Shaped shoes and soles, socks, belt and buckle, collar and chest pocket.
- Refined jaw/head shape, hairstyle variation, ears and facial detail.
- Front/side/back facial presentation; side view shows one near eye and back view suppresses facial features.
- Per-part 3D depth and per-frame mesh visibility are preserved in CPU exports.

## Safety of integration
- No changes to the native GLB skeleton, animation clips, Rapier world, fall/recovery/walk solver, or environment engine.
- The 2D rig reads existing joints and hides original visible meshes; it does not write to native joint transforms.
- The prior V3.34 package is preserved as the baseline. Only the presentation rig, depth adapter and export visibility metadata/renderer were extended in this candidate.

## Run
At the extracted project root, run `start-v335.ps1`. It executes the previous regression suites plus the new body design suite, then creates a 14-second silent 540x960 preview and a four-profile front/side/back turnaround sheet.

Manual commands:
```powershell
node .\production-v335\run-qa.mjs
node .\production-v335\build-body-preview.mjs .\dist-v335
node .\production-v335\build-body-sheet.mjs .\dist-v335
```

## Not yet certified
The artwork is a procedural vector prototype, not final hand-authored sprite sheets. Full per-pixel 2D/3D contact, native WebGL, and performance on the user's PC remain unverified. Audio remains deferred to the final stage.
