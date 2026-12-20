---
name: edushort-character-production
description: EduShorts 2D character design, layered artwork, gesture direction and rig quality gates for Cartoon 2D and Advanced Stickman. Use when improving bodies, hands, expressions, turnarounds, rigging or interaction previews in V3.41 and later.
---
# EduShorts character production
This is a project-specific workflow adapted from four upstream skills (see `production-v342/SOURCES.md`), not a copy of their full repositories or a new runtime. Read `.agents/EDUSHORTS-SKILL-INTEGRATION-POLICY.md`, then `production-v342/WORKFLOW.md` and `production-v342/gates.json`. Existing approved engines and the nine QA skills remain in force.

1. Freeze the existing engine baseline. Inspect the current artwork and actual rendered clips; neither current character is visually approved.
2. Design an original, coherent silhouette, adult proportions, expressive face, consistent clothing and line weight for each of the two styles. Review turnarounds before rigging.
3. Prepare transparent assets with common scale, anatomical-side labels, consistent pivots and overlap at bending joints. Keep the existing texture atlas and Three.js contract or use an isolated adapter; no external exporter is needed.
4. Treat each hand as an independent pose and orientation control. For a wave, use a readable open palm, thumb on the correct side, wrist orientation distinct from forearm orientation, comfortable elbow and a brief raise-wave-settle. Preserve the native skeleton and existing contact IK.
5. Run `node production-v342/run-qa.mjs`. Review actual renders at delivery size, including the worst wave samples, then test both hands, front/three-quarter/side/back, idle, walk, grasp, handshake, push, seated and stairs. Record defects by frame. Numerical anchor continuity is not visual approval or physical contact proof.
6. Only after short previews pass visual review, render the complete sleep24 scenario. Audio and actual caption timing stay deferred. No paid APIs, new render contexts, new engines, or Camera Engine V2 modifications.
