# Security and license review

## Review scope

Static documentation review of the initial import (1,519 source files, checked byte-for-byte by Git blob hash against the public tree). This is not a penetration test, dependency vulnerability assessment, or certification.

A basic secret-pattern scan of the imported files checked common private-key headers, GitHub, Google, OpenAI, Anthropic, AWS and Slack token shapes, bearer/JWT forms and credential assignments, plus sensitive filenames. No matches were reported in the imported source snapshot. This does not prove secrets are absent. Historical ZIP commits were not erased; excluded cache content is outside the scope of this current-tree scan. If a genuine exposed secret is discovered, revoke/rotate it and separately assess history cleanup. Do not post secret values in issues.

Some project notes contain local workstation paths. In future public commits use portable placeholders and avoid exposing personal machine details. Do not execute archived code or install dependencies solely because they occur in a research note.

## Existing license and third-party notices

The root [LICENSE](../LICENSE) is MIT, copyright 2026 zeady1. It was already present and has not been changed. The following inventory records checked-in notices, not a legal opinion or a claim that every third-party file is licensed under MIT.

| Component | Existing notice |
| --- | --- |
| QA skills | [MIT](../.agents/licenses/QA-Skills-MIT-LICENSE.txt) |
| GameDev agent skills | [Apache-2.0](../.agents/licenses/GameDev-Agent-Skills-Apache-2.0-LICENSE.txt) |
| Animation Skill | [MIT](../production-reuse-candidate/vendor/animation-skill/LICENSE) |
| CharAI | [Apache-2.0](../production-reuse-candidate/vendor/charai/LICENSE) |
| RicksClips | [CC BY 4.0](../production-reuse-candidate/vendor/ricksclips/LICENSE) |
| Stick Motion | [MIT](../production-reuse-candidate/vendor/stick-motion/LICENSE) |
| Three-D Hands Contacts | [MIT](../external-skills/three-d-hands-contacts/LICENSE) |
| Animate Human and Robot Hands | [MIT](../production-v362/skills/animate-human-and-robot-hands/LICENSE) |
| Stick Steel | [MIT](../production-v362/vendor/stick-steel/LICENSE) |
| PoseCraft | [MIT](../production-v3701/POSECRAFT-LICENSE.txt) |
| Cartoon Shorts Kit / Mr omi | [notices](../production-v3718/kit/NOTICE.md), [MIT](../production-v3718/kit/LICENSE), [MIT](../production-v3718/kit/LICENSE-mr-omi) |
| Rigby demo evaluation | [asset provenance and limitations](../production-v336/assets/RIGBY-POC-ATTRIBUTION.md) |

## Unresolved items

- The [CMU motion-capture adapter](../integration-v320m/README.md) records the upstream origin of the included BVH and explicitly calls for verification before redistribution. Confirm original data terms and attribution.
- The historical renderer describes RobotExpressive as a free CC0 asset; verify the exact upstream asset license and required attribution rather than treating the root MIT license as proof.
- Confirm provenance/redistribution rights for third-party images, models, vendor copies and generated derivatives, including required CC BY attribution. Preserve notices and remove or replace material only after a maintainer decision.
- A complete dependency inventory, runtime vulnerability scan and license-compatibility review require a reproducible install. The separate Remotion evaluation does not establish blanket redistribution or use rights.

Report suspected security issues privately to the repository maintainer. A dedicated security contact and supported release policy have not yet been established.
