# V3.28 environment preview
V3.27's movement preview was visually approved by the user for production reference. See `approval-v3.27.json` in the project root for exact scope and outstanding engineering items.

Open `production-v328.html` via `start-v328.ps1`; `env=room` (default) or `env=studio`; existing `dir` and `mu` parameters are unchanged. The new environment is a separate non-Group scene node to preserve legacy actor lookup. Floor surface y=0, open-front room with static walls and simple furniture. Materials/lighting are provisional. Static collision descriptors are available but are NOT wired into Rapier. Do not place obstacles inside the action area until collision-aware placement is integrated.

Run `node environment-v328/test-environment.mjs` from the project root. The test uses combined actor AABBs derived from all 420 frames of the approved CPU preview (left0.8), not a new physics simulation. Both presets pass conservative clearance tests. Browser rendering and other scenarios remain untested for this environment. No existing V3.27 files were edited. 
