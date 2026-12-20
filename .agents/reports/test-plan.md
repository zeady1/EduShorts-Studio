# EduShorts V3.35 — Skill Integration Test Plan (final results)

## Scope
Install the nine curated agent skills as guidance/reference material only. No runtime code, package versions, camera, physics solver, GLB rig or renderer changes are in scope.

## Entry criteria
- V3.35 source archive passed ZIP integrity.
- A full backup and isolated development copy were created.
- Baseline V3.35 regression suite was captured before installation.
- Existing runtime versions and architecture were recorded.

## Test matrix
| Test | Method | Result |
|---|---|---|
| Archive/path safety | Inspect ZIP entries and file types | PASS — 44 entries, no traversal paths or symlinks |
| Existing skills conflict | Check `.agents/` and `.agents/skills/` before copy | PASS — no pre-existing `.agents`; no skill overwritten |
| License/provenance | Read manifest and both license texts | PASS — four QA skills MIT; five GameDev skills Apache-2.0; both license files preserved |
| Baseline regression | `node production-v335/run-qa.mjs` | PASS — 9/9 suites |
| Post-install regression | Same suite after copying skills | PASS — 9/9 suites |
| Three.js pin | Runtime `THREE.REVISION` | PASS — 187 |
| Rapier pin | Existing integration notes + bundle inspection | PASS WITH NOTE — project notes say 0.21.0; runtime bundle does not export a version constant |
| Fresh silent render | `build-body-preview.mjs` to a new output path | PASS — H.264, 540x960, 30 fps, 420 frames, 14s, no audio |
| Visual review | Extract and inspect frames 0, 65, 200, 419 | PASS — CPU export only; not final art approval |
| Visual repeatability | Compare fresh pre/post-install video and sampled frames | PASS — MP4 SHA-256 identical; sampled frames pixel-identical |
| Asset report helper | Run bundled `asset_report.py` on generated images | PASS — expected dimensions and image metadata |
| Preview-sheet helper | Run bundled `build_preview_sheet.py` to new output | PASS — contact sheet created and inspected |
| Bug reproduction helper | Run `--help`; inspect Git requirement | PASS — help works; full execution BLOCKED because this snapshot has no `.git` |
| Container performance | Timed CPU build | PASS — 35.45s elapsed, reported peak RSS 439,388 KB in Linux container; not representative of user's Windows PC |
| Native WebGL / user PC | Browser/WebGL and user's Windows hardware | NOT TESTED — requires local Windows/browser verification |

## Final state
- Nine skill directories installed with all supplied references and scripts (36 files).
- Two license files, source manifest/policy/deferred-tools and updated live QA context installed.
- 722/722 original project files unchanged; no existing file missing or modified.
- 71 new files total in the development copy: 51 skill/docs/report files and 20 verified output files.
- Runtime dependencies, Three.js, Rapier, Camera Engine V2, GLB skeleton, CPU renderer and existing engines unchanged.

## Known limitations
- Native WebGL and performance on the user's Windows i5-4570 / 8 GB / GeForce 210 remain unverified.
- Full two-actor physics, 2D/3D per-pixel contact/occlusion/grip and the inherited pusher floor-clearance issue remain unresolved from the existing baseline.
- Bug-reproduction's Git bisect/worktree runner cannot run until the project is in a Git repository.
- Rigby2D and audio remain deferred.
