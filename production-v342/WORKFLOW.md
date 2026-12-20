# Character workflow V3.42 — integration only

## Production order
| Stage | Evidence required | Current status |
|---|---|---|
| Character continuity | reviewed model sheets for cartoon and stickman; fixed silhouette, height/width ratios, palette, facial landmarks, 4 views | blocked: user rejected V3.41 design |
| Asset intake | art provenance, transparent parts, pivot coordinates, atlas bounds, alpha occupancy | automated structural check available |
| Rig controls | anatomical L/R map, independently controlled wrist, pose-specific artwork, overlap | blocked: current wrist follows forearm |
| Acting | intentional pose sequence with rest/raise/wave/settle and controlled wrist arc | blocked: wave rejected |
| Visual regression | clean frames, close-up hands and full body at actual output resolution; no visible gaps/flips | pending new renders |
| Interaction regression | contact and clearance for new proportions with grip, handshake, push, seat and stairs | pending |
| Full silent output | approved short clips followed by sleep24 | blocked |

## Hand poses to implement (not existing assets)
Each anatomical side requires open-palm, relaxed, fist, point, grip, handshake, thumbs-up, flat-palm and pinch; supply side-specific art where mirroring changes the thumb or clothing. Store atlas rectangle, pivot and intended axis, view, grip attachment point where applicable, provenance, and compatible actions. No arbitrary reuse of a relaxed hand for waving. Pose switching should be explicit and reproducible by frame.

## Proposed regression thresholds
The 20-degree difference between native middle-finger-base axis and the cutout hand axis is a *diagnostic trigger*, not an anatomy or image acceptance threshold. Use the same camera/clip and report the sampled angles for each style. Native motion can also be artistically wrong; rendered approval still required. For hand-object interactions use actual contact targets and geometric clearance, not the axis metric. Preserve physics colliders and native bones. Do not accept design via automatic tests alone.

## Commands (project root)
`node production-v342/run-qa.mjs` performs atlas manifest checks, existing regression and illustrated checks, and wave diagnostics. It stores a report in the new folder and does not invoke any API. Existing regression writes its own report (as before). For the full production visual gate, manual approval and new render evidence remain mandatory.
