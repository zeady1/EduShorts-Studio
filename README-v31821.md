# EduShorts Studio 3.18.21

This is a side-fall test build for visual review. All 359 files from the 3.18.7 archive are preserved byte for byte. The new renderer is render-native.mjs. It uses its own test camera. Keep the existing shared node_modules in the parent directory and FFmpeg on PATH.

## Reproduce from this directory

    node test-ragdoll-v3187.mjs
    node benchmark.mjs
    node render-native.mjs --check
    node audit.mjs
    node render-native.mjs left
    node render-native.mjs right

The original full benchmark is node run-ragdoll-v3187.mjs. Its failing QA report is included in history. The first 8 runs are diagnostic and the other 18 cover three configurations. The original arithmetic suite is independent of the actual physics cases.

## Changes and limits

* 3.18.8 was a workspace for solver and contact probes. History contains separate exploratory scripts, some with shortened time windows. Only complete 8 second runs determine acceptance.
* 3.18.9 passed five of six. Changing constraint order in 3.18.10 did not resolve the right side impact reliably. Both 3.18.11 and 3.18.12 passed six full cases. This build uses 3.18.11 for its lower linear damping. The raw QA and all six 60 Hz tracks are included.
* Rapier integrates 15 original masses and 14 joints at 1920 Hz. Joint limits and self-contact remain active. The model uses a rigid flat slab, supplemental progressive compression and damping at penetrating corners, hinge resistance and temporary protective shoulder and hip torques. It retains the original hinge configuration for distal joints. No post-step position or speed clamp is used in the physics run. Strong damping is an artistic calibration and may look slow. Energy is measured with the original translational, rotational and gravitational terms relative to release.
* 3.18.13 through 3.18.18 add RobotExpressive, correct arm posture, compress shoulder travel to fit the head, track independent feet, smooth the presentation and transfer ground support. 3.18.19 expands the audit. 3.18.20 expands framing and checks projected vertices. 3.18.21 isolates the runner name and restores every inherited file from the source ZIP. The animation and camera are identical to 3.18.20.
* The 19 native bone transforms use world rotations and preserve native lengths. Vertical ground alignment is computed from the lowest skinned vertex. The mesh is driven one way. It does not feed collision forces back into the proxy. After stable hold, the stand-up is keyframed with contact-based horizontal positioning. It does not simulate muscle forces.
* native-qa.json covers 480 frames per case, including projected framing, ankle closure, ground clearance, finite transforms, both feet at rest and motion rates. Acceleration is a diagnostic in m/s^2, with no original numeric gate. Full mesh self-intersection, foot slip at every frame and arbitrary pushes are outside this certification. Visual approval is pending.
