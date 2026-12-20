# Architecture and reproducibility

This diagram is a documentation-level view of the checked-in research components and their intended relationships; it is not a claim that every stage is a single integrated executable.

```mermaid
flowchart TD
  A[Story and scene planning] --> B[Shot and camera plan]
  C[Motion and contact solvers] --> D[Hidden GLB rig and geometry]
  E[Environment placement and physics] --> D
  D --> F[2D character presentation inside 3D world]
  B --> G[Existing Camera Engine V2]
  G --> H[Local preview and frame capture]
  F --> H
  H --> I[FFmpeg media encoding]
  H --> J[Separate Remotion review bridge]
  K[Geometry audits and human review] --> C
  K --> H
```

| Layer | Example source / evidence |
| --- | --- |
| Story and camera planning | [planner.mjs](../story-camera/planner.mjs), [source rules](../story-camera/source-rules.md) |
| Legacy motion and interaction | [locomotion.mjs](../locomotion.mjs), [interaction.mjs](../interaction.mjs), [handshake-contact.mjs](../handshake-contact.mjs) |
| Physics | [fall-physics-v315.mjs](../fall-physics-v315.mjs), [push-physics.mjs](../push-physics.mjs) |
| Hybrid character and environment | [V3.72.3 report](../production-v3723/REPORT.md), [environment catalog](../environment-v329/README.md) |
| Render and capture | [render.mjs](../render.mjs), [V3.72.6 preview report](../production-v3726/REPORT.md) |
| Review bridge | [bridge documentation](../production-v369/bridge/README-AR.md) |

## Local setup and reproducibility

The repository preserves a historical working source snapshot. The author developed on Windows with a parent Node dependency directory, browser and FFmpeg installed locally. A root package manifest/lockfile is absent; do not assume `npm install` at the root reproduces the original environment. No paid rendering service is required by the documented local workflow.

During the documentation review, 203 JavaScript/TypeScript files contained references to `.vite-v319/deps/`. The cache was intentionally excluded from the first public source import. A fresh-tree attempt to run `node story-camera/test.mjs` stopped at a missing cached Three.js module; this is a setup blocker, not evidence that camera behavior failed. Some verification scripts also refer to local generated MP4/raw files that were not archived.

Before reproducing a specific scene, consult its versioned README and [PROJECT_STATE.md](../PROJECT_STATE.md), restore dependencies in a separate test workspace, and use a fresh output directory. Do not download models or dependencies silently, rewrite earlier experiments or modify the protected Camera Engine V2, physics/motion core, or legacy renderer as part of documentation work.

A portable manifest, dependency resolution strategy and automated fresh-clone smoke test remain outstanding. The later V3.74.19 environment patch is not part of the currently imported tree.
