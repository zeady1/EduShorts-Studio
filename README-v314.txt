V3.14 — Phase A: synchronized group locomotion
Extract to D:\ChatGPT\ThreeJS\character-interaction-v3.14.
Run node test-group.mjs (pure JS, synthetic assertions).
Run node render-group.mjs (15s: synchronized walk, run, deceleration, 90-degree turn, stop).
Run node render-group.mjs --mode=straight (same walk/run timeline without turn).
Optional --check (no video), --high (1080p60).
Outputs: interaction-v314-turn-preview.mp4 and -qa.json; straight equivalent.
The renderer preserves diagnostic MP4 even if quality fails and sets exit code 1. Inspect QA before approval.
Dependencies: existing parent Three.js, Vite, Playwright Chromium, FFmpeg, FFprobe. Reuses an existing local RobotExpressive.glb or downloads the original free model if absent. No paid generation or APIs.
Two independent cloned skeletons use the same native gait phase; explicit Body, lower-leg and independent foot track binding and ankle correction follow the existing gait approach. A bounded weighted-sole center path and rotating measured side-by-side separation are sampled at 120Hz. Both offsets are included in the support residual. Candidate arm swing poses are checked on native skin, then selected from 9 candidates (early exit on successful full-amplitude candidate). Actual inter-character separation is audited by projected full-mesh bounds; if they overlap, sampled edge-triangle intersections are checked. Selected self-collision regions are checked each rendered frame. The preflight is 30Hz, not continuous collision detection. The same clip phase on the inner and outer path is a known limitation: turns can cause sole slip. No independent turn clips or full-body IK. No push/reaction, force contact, or general crowd avoidance yet; these are a separate phase. Local inspection camera only. Previous files are byte-identical. Native model and browser runtime not available in packaging environment; actual visual validation is required.
