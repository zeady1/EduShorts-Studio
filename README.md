# EduShorts Studio

![EduShorts Studio wordmark](docs/brand/edushort-logo.svg)

**A local-first animation and educational video research framework.**

EduShorts Studio develops a workflow for creating expressive **2D characters inside 3D environments**, combining rig-driven animation, physics-based interactions, cinematic camera planning and video export. Its initial focus is Arabic educational storytelling, with reusable components intended for educators and independent creators.

> **Status: active research and development.** This repository is a development snapshot, not a production-ready editor or a verified one-command installation. Public adoption and download figures have not been established.

![EduShorts development preview: comparative character rendering](production-v3723/comparison.png)

*Saved V3.72.3 review image from the development process; not final production artwork.*

## Why this project exists

Professional animation workflows can require costly tools, demanding hardware and multiple disconnected applications. EduShorts explores whether a local, modular toolchain can reduce those barriers through reusable motion, scene planning, automated geometry checks and incremental rendering. It is particularly motivated by creators with limited hardware and budget.

## Capabilities and scope

- **Hybrid animation:** illustrated characters over a hidden rig, supported by Three.js scene geometry.
- **Motion and contact:** locomotion, falls, grasping, handshake, seating, stairs and other experimental interactions; IK and Rapier-based physics.
- **Camera and storytelling:** existing Camera Engine V2 plus a separate story-camera planning layer.
- **Scene design:** environment catalogs, placement checks and character/environment collision diagnostics.
- **Media:** local Playwright capture, FFmpeg encoding, provisional captions and a separate Remotion review bridge.
- **Evidence-first development:** saved JSON audits, reports and visual comparison frames with explicit acceptance limits.

## Repository guide

| Area | Start here |
| --- | --- |
| Project history and decisions | [PROJECT_STATE.md](PROJECT_STATE.md) (Arabic, development notes) |
| Architecture and setup status | [Architecture](docs/ARCHITECTURE.md) |
| Story and camera planning | [story-camera](story-camera/README.md) |
| Physics and interaction evidence | [QA evidence](docs/QA.md) |
| Silent educational-video experiment | [V3.72.6 report](production-v3726/REPORT.md) |
| Future work | [Roadmap](docs/ROADMAP.md) |
| Contributing | [Contribution guide](CONTRIBUTING.md) |
| Security and third-party notices | [Review](docs/SECURITY-LICENSE-REVIEW.md) |

## Getting started

Clone the repository and read the architecture notes before running any legacy script.

```sh
git clone https://github.com/zeady1/EduShorts-Studio.git
cd EduShorts-Studio
```

The original development environment used Node.js, Python, Three.js, Rapier, Vite, Playwright, Chromium and FFmpeg; Remotion was evaluated in a separate workspace. Some archived scripts reference a generated Vite dependency cache and local media that are not included in this repository. A portable dependency/bootstrap workflow is a roadmap item. See [setup limitations](docs/ARCHITECTURE.md#local-setup-and-reproducibility).

## Evidence, not production claims

The saved V3.72.6 report records six passive-fall cases and six fall-to-walk transitions passing within their documented scope, an eight-of-nine native interaction result, two isolated push cases passing, and a decoded silent 60-second preview. These are historical test results, not a new full-system validation. See [the QA table](docs/QA.md) for measurements, failures and limitations.

## License

The repository already contains an [MIT license](LICENSE). Third-party code and assets retain their own applicable notices and terms. The [third-party review](docs/SECURITY-LICENSE-REVIEW.md) identifies unresolved provenance questions; a root license does not replace those terms.

Contributions and reproducible bug reports are welcome.
