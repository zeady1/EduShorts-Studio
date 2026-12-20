# EduShorts V3.35 — Risk Register for Skill Integration

Scoring: impact (1–5) × likelihood (1–5). Focus is on production failure, not generic game/business risks.

| ID | Failure mode | Impact | Likelihood | Score | Evidence / coverage | Priority |
|---|---|---:|---:|---:|---|---|
| R1 | 2D parts detach, flip, disappear or lose depth order against the hidden GLB skeleton | 5 | 4 | 20 | V3.35 body-design suite checks four profiles × front/side/back; rendered frames still need visual review | Critical |
| R2 | 2D body/hand/foot contact does not match 3D collision or props | 5 | 4 | 20 | Existing tests do not certify full per-pixel contact/grip; two-actor test incomplete | Critical |
| R3 | Camera framing regresses or Camera Engine V2 is changed | 5 | 2 | 10 | Camera files protected; no camera source touched by skill installation | High |
| R4 | Fall/recovery/walk or Rapier behavior regresses | 5 | 3 | 15 | Existing regression suite includes recovery and walk; inherited pusher clearance issue remains | Critical |
| R5 | GLB loading/animation path breaks under a loader or Three.js change | 4 | 2 | 8 | Existing GLTFLoader and r187 are exercised by tests; no dependency change | Medium |
| R6 | CPU renderer produces malformed frames, wrong dimensions or bad H.264 output | 4 | 3 | 12 | Fresh 420-frame preview built and ffprobe checked; local frame review performed | High |
| R7 | Asset provenance/licensing or transparency errors enter production | 3 | 3 | 9 | Asset QA and provenance skill added; current procedural vector art has no third-party image pack added | Medium |
| R8 | Generic skill examples introduce hosted services, new packages or incompatible Godot/Unity code | 4 | 3 | 12 | Project adapter forbids these; no packages installed | High |
| R9 | Windows/i5/8GB/GeForce 210 performance differs from the Linux container | 4 | 4 | 16 | No user-PC benchmark possible from this workspace | Critical |
| R10 | Automated test results are overstated as visual or production certification | 5 | 3 | 15 | Reports distinguish synthetic, CPU-rendered, browser-blocked and not-tested evidence | Critical |
