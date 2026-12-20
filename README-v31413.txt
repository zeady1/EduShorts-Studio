Character Interaction V3.14.13 | Hybrid Motion Capture + IK, stage 1 (strong only)
All prior files are unchanged. The exact control tracks from the user's successful V3.14.12 strong preflight are saved as hybrid-reference-v31413.json and re-audited on the loaded rig. The new arm direction layer uses real BVH recordings; it is not a full-body motion-capture implementation. Pushing arm IK remains unchanged until after withdrawal; free arms are layered before real skin-mesh QA. Both actors must show >=30mm actual palm movement difference vs reference. Reference fallback is a FAIL, not an improvement. Six profiles tested in descending planned strength until first actual pass. Source selection uses a 1.8s arm-motion energy heuristic, so source action alignment needs visual review. Root/torso and foot trajectories retain the verified procedural solution. Physics force and geometry/motion criteria are unchanged. Camera Engine V2 remains locked. Preview-only camera unchanged from V3.14.12.

Run:
node test-reaction-v31413.mjs
node render-reaction-v31413.mjs --mode=strong --check
If pass AND hybridPass, render without --check. Report name: interaction-v31413-strong-preflight-qa.json

Free data downloaded once at runtime (or manually put the exact BVHs in assets/mocap):
https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/081/81_05.bvh
https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/023/23_12.bvh
81_05: push heavy object; 23_12: participant B during A stumbling into B. These are DIFFERENT actions, not a synchronized partner push. No paid API.
The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
CMU permits use in commercial products but prohibits reselling its data directly (including converted forms). See https://mocap.cs.cmu.edu/ and https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt . BVH conversion by Bruce Hahne. Source data not distributed in this ZIP. SHA256 and frame count recorded on user's machine.

Limitations: no actual source asset downloads or GLB/Three browser tests in the packaging environment (network DNS unavailable). Synthetic math, input validation and syntax tests only. Actual retarget, frame selection, collision and motion audit and visual acceptance require user runtime. If bone mapping fails, report the exact error and source bone names; no synthetic fallback. Original 1D scheduled force proxy, sampled triangle QA and heuristic motion thresholds are not validated human realism or dynamics.
