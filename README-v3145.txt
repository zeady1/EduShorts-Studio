V3.14.5 — isolated approach path / recovery timing calibration patch.
All 117 V3.14.4 files are preserved byte-for-byte.
Medium V3.14.4 report: 2/300 failed, 6/601 at 60 Hz, physics enabled.
New candidates vary the continuous hand approach arc, delay recovery foot lift
without changing the force schedule, and optionally follow lateral pelvis correction
in the chest target. Select finalists by actual 60 Hz QA, not coarse QA alone.
Retains the previous medium candidate for comparison if its initial fit passes.
Reports the finalists and the chosen plan's exact fine failure samples.
Run:
  node test-reaction-v3145.mjs
  node render-reaction-v3145.mjs --mode=medium --check
Then repeat with --mode=light and --mode=strong if medium passes.
Only after engineering checks, run the same commands without --check for preview.
Existing quality thresholds and Rapier force schedule unchanged. The support
compensation is kinematic, and force is not fully contact-coupled. The search
is finite and may still return a failing diagnostic plan. Fine validation uses
sampled mesh intersections, not continuous collision detection. No actual GLB,
Rapier or browser runtime test was performed in the build environment.
