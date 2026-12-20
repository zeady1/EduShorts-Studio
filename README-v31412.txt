Character Interaction V3.14.12 | Contact-safe natural motion experiment
Run from the extracted folder:
node test-reaction-v31412.mjs
node render-reaction-v31412.mjs --mode=strong --check
After pass=true and naturalPass=true, render without --check.
V3.14.11 actual report: all enhanced candidates failed, head intersections and contact-time floor penetration. Small-body-drive failed 13/601 samples (9 head intersections, 4 floor penetration); all reference checks passed. V3.14.12 isolates preparatory and arm-recoil overlays from contact body motion. Optional counterbalanced horizontal drive with compensating negative pitch, no additional contact drop or receiver pitch, and post-release body modulation. Seven non-reference profiles, two support configurations each, reference fallback remains a failure for naturalPass. Added floor mesh and self-intersection diagnostics to candidate failures. All thresholds, force schedule, camera engine and prior files retained. No human mocap, no full-body dynamics. Only synthetic tests and syntax checks in packaging environment; model runtime and visual approval pending.
