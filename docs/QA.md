# Quality assurance: recorded evidence

These are saved development results, not fresh production certification. Inspect the scope and raw artifacts before repeating or extending the tests.

| Scope | Recorded outcome | Evidence / limit |
| --- | --- | --- |
| V3.71.0 calibrated handshake | 601 samples, 0 failed; 181 contact samples, 0 failed | [audit](../production-v3710/audit.json). Physical gripping force was unverified. |
| V3.72.3 review handshake | 73 contact samples at 24 fps; minimum clearance reported as 1.385 mm | [report](../production-v3723/REPORT.md). Sampled deformed geometry; not continuous collision or grip-force proof. No visual approval. |
| V3.72.6 passive falls | 6/6 passed; maximum floor penetration reported about 1.526 mm | [fall data](../production-v3724/fall/qa.json); passive fall only, not active recovery proof. |
| Fall-to-walk transitions | 6/6 passed; maximum measured transition about 0.340 mm | [audit](../production-v3726/audit.json). Sampled CPU GLB vertices, framing limited to before walking. |
| Native interactions | 8/9 passed | [test log](../production-v3724/tests.txt); push exceeded 44 cm in original test. |
| Isolated push correction | 2/2 passed (5 kg and 18 kg); zero recorded lateral drift | [push report](../production-v3724/push-report.json); complete character scene not rerendered. |
| V3.72.6 silent preview | 360 × 640, 30 fps, 1,800 decoded frames, 60 seconds, 12 shots | [audit](../production-v3726/audit.json) and [review frames](../production-v3726/review.jpg); provisional 114-word timing, no audio or final approval. |
| Offline Remotion bridge | 17/17 scoped tests passed | [bridge QA](../production-v369/bridge/bridge-QA.json); no Remotion execution or production approval in that report. |

![Saved silent-preview review frames](../production-v3726/review.jpg)

## Fresh documentation review

- Exact Git blob hashes matched all 1,519 imported source files against the original extracted snapshot.
- A fresh-tree story-camera test was blocked by a missing generated Vite dependency module; no new runtime pass is claimed.
- The current review did not repeat physics, visual, audio, rendering or full integration tests.

## Acceptance practice

Record scope, scene, inputs, frame/sample rate, failed cases and metrics; retain machine-readable QA and representative decoded frames. Keep prior failures and identify new regressions explicitly. Engineering pass and human visual approval are separate requirements. Do not claim final production readiness until the full selected workflow is reproduced and approved.
