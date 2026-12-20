# EduShorts V3.36 — Rigby2D adapter candidate

## What changed
This is an isolated development layer added under `production-v336/`. No existing project file was modified. The adapter converts Rigby2D's generated Pixi mesh buffers into Three.js `BufferGeometry` objects and lets the existing Three.js renderer draw them.

### Why this path
The earlier POC used two WebGL renderers: PixiJS and Three.js. This candidate deliberately does not create `PIXI.Application`; it uses the pinned Rigby2D 0.6.2 runtime to evaluate the rig and expose its generated mesh buffers, then renders them with Three.js r187 only. The Rigby Pixi runtime's `RigbySkeleton` exposes its current pose, bone transforms and mesh container; the adapter uses version-pinned internal pose/draw hooks for the native-joint bridge. See the official PixiJS runtime API and custom-renderer core contract:
- `RigbySkeleton.pose`, `update`, `boneTransform`, and `meshCount`
- `drawSkeletonGeometry` emits world-space positions, UVs, triangles and tint data for a renderer
- `Pose.setWorlds` is an internal implementation hook in the 0.6.2 source; this adapter fails closed if it is unavailable.

## Protected invariants
- Camera Engine V2 unchanged.
- Three.js r187 unchanged.
- Rapier and existing physics unchanged.
- Existing hidden GLB skeleton and motion code unchanged.
- Existing vector 2D rig and CPU renderer unchanged.
- No new production dependencies or paid services.
- Rigby POC dependencies are resolved from the already isolated `_Rigby2D-POC-v0.1` node_modules folder at test time; no root `package.json` or lockfile is modified.
- Audio remains deferred.

## Adapter API
`rigby-three-adapter.mjs` exports:
- `createRigbyThreeAdapter(...)`: convert Rigby's Pixi mesh buffers into Three.js meshes; no Pixi renderer.
- `loadRigbyThreeAdapter(...)`: load `.json/.skel + .atlas + image pages` through the existing Pixi/Rigby runtime.
- `applyNativePoseBridge(...)`: project mapped GLB joint transforms into Rigby 2D world transforms.
- `estimateRigbyUnitsPerMeter(...)`: estimate scale from the Rigby pose height and native GLB bounds.

### Important implementation limitation
Rigby 0.6.2 does not expose a public setter for arbitrary bone world transforms. The bridge therefore uses `pose.setWorlds(...)` and `RigbySkeleton._draw()` from the pinned 0.6.2 implementation. These are checked at runtime and are not claimed to be stable public APIs. The adapter is a candidate, not a production integration. A later version change must rerun the adapter contract tests before use.

The bridge is a 2D projection of existing GLB joint positions into the character plane. It preserves the existing motion/physics source; it does not make the 2D artwork volumetric. Camera yaw/turnarounds and per-part occlusion need the custom EduShorts rig and further visual QA.

## Browser proof
Run from the existing project root:
```powershell
powershell -ExecutionPolicy Bypass -File .\production-v336\scripts\start-v336-rigby-three.ps1
```
The script copies the NILA evaluation-only rig from the isolated earlier POC into the temporary V3.36 preview folder, reuses its already-installed Pixi/Rigby/Vite packages, and opens `http://127.0.0.1:4180/`.

Run the 15-second test and save:
- `EduShorts-V3.36-Rigby-Three-QA.json`
- `EduShorts-V3.36-Rigby-Three-Preview.png`

The corrected benchmark records raw frame intervals (not capped) and uses one WebGL context. Initial gate: average FPS >= 24 and P95 <= 50 ms. `renderer.info.memory` is renderer resource counts, not total Windows RAM.

## EduShorts-owned artwork
The original layered SVG is in `production-v336/assets/edushort-character-layered.svg`. Import it into the Rigby2D editor using `RIGBY-IMPORT-GUIDE-AR.md`, AutoRig it, and export a JSON/SKEL + atlas. Do not use NILA in final content. Update `rigby-bone-map-template.json` to match the actual exported bone names before enabling the native pose bridge.

## What is not certified yet
- Custom EduShorts Rigby rig import/export.
- Exact GLB-to-Rigby joint mapping on the custom character.
- Full fall/recovery/walk/sit/hand-grip visual continuity.
- Occlusion against props from multiple camera angles.
- Offline CPU MP4 export with Rigby atlas textures.
- Windows performance on the final custom rig.
