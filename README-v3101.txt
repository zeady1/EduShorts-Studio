V3.10.1 — startup repair for Missing hip/upper-thigh skin region.
Extract into D:\ChatGPT\ThreeJS. Reuses V3.10 or earlier local GLB and parent node_modules.
  cd D:\ChatGPT\ThreeJS\character-interaction-v3.10.1
  node test-sit.mjs
  node test-seat-support.mjs
  node render-sit.mjs
  node render-sit.mjs --mode=low
Output: interaction-v3101-standard-preview.mp4, interaction-v3101-low-preview.mp4 and matching -qa.json files. Optional --check writes preflight only. Nonzero exit may still mean a completed diagnostic video.
Changes only to new chair scene and its runner: select actual lower-torso/upper-leg triangles by measured hip/knee rest geometry, independent of exact mesh names or direct bone weights. Exclude mapped arm and foot triangles; report region counts and meshes. No fabricated contact or removed collision checks. Chair contact and all prior QA thresholds retained. If no support geometry can be identified, runtime report includes diagnostics instead of silently bypassing validation. Existing V3.9 files byte-identical. Synthetic tests and syntax checked, not tested with actual GLB/Three.js or real browser render. A real runtime/geometry pass is not guaranteed. No paid API.
