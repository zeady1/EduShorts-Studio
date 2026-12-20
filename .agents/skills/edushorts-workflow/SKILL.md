---
name: edushorts-workflow
description: "Use for EduShorts Studio project continuation, مصافحة، تلامس، تحريك الشخصيات، فحص اللقطات، كابشن and Remotion. Select existing project skills and inspect cached evidence before rerunning jobs."
---

# EduShorts

اقرأ PROJECT_STATE.md من D:/ChatGPT/ThreeJS/EduShorts-v3.69 أولاً، ثم تعليمات مجلد العمل والاعتماد. احترم النسخ المحمية. حدّث الحالة بعد التغييرات والاختبارات وقبل الأعمال الطويلة. استخدم مجلداً جديداً لكل تعديل ومخرجاته.

Run from the project or Studio root. Use one route per task.

    node .agents/skills/edushorts-workflow/scripts/focus.mjs hands production-v3704/raw
    node .agents/skills/edushorts-workflow/scripts/focus.mjs motion
    node .agents/skills/edushorts-workflow/scripts/focus.mjs art
    node .agents/skills/edushorts-workflow/scripts/focus.mjs review
    node .agents/skills/edushorts-workflow/scripts/focus.mjs captions
    node .agents/skills/edushorts-workflow/scripts/focus.mjs render

Read the returned SKILL.md sources only for the relevant task, plus mandatory project guidance. For character work start with edushort-character-production, production-v342/WORKFLOW.md, gates.json and the project integration policy. Preserve the existing nine QA skills. Use external skills as reference only. Skip Blender commands, upstream scripts, downloads, cloud rendering, paid features, transcription, new render contexts and replacements of existing engines. Keep camera V2, render.mjs and the hidden skeleton protected. Use local Node, Three.js, Rapier, Playwright and FFmpeg. Defer audio until silent approval.

- hands — Pass the current raw folder explicitly. Cached reports describe that run only. Check model, search mode, version, pose and frame rate before reusing evidence. Compare first, worst and final active frames plus boundaries. Inspect digit labels, thumb direction, opposed normals, moving anchors, signed clearance and triangle crossings independently. Missing clearance blocks acceptance. Keep artwork markers, skin geometry and physical support separate. Retest the changed pose first, then both styles and the complete inherited gates.
- motion — Map anticipation, support changes, contact and release to frames. Preserve masses, joints, limits, self contact, both sides and all three friction settings. Retain every inherited gate including energy and velocity. Log acceleration and active work separately.
- art — Check side-specific pivots, silhouette and pose changes in the actual layered 2D rig. Use character-design-continuity only for identity changes. Never replace the character with visible 3D.
- review — Inspect decoded frames at the reported times with adjacent frames and full framing. Use existing camera angles and cached exports when valid. Record frame-specific issues. Never grant visual approval.
- captions — Use existing Arabic text with word times in milliseconds, test RTL ordering, line breaks and safe areas. Keep provisional timing explicitly provisional.
- render — Reuse EduShorts-Remotion/src/edushort-v368 and cached Three.js frames. Check local usage rights first. Start with one low-resolution still and a short range, one job at a time. Require engineering and preview gates before full output.

The helper only reads local files. Exit 2 means blocked evidence, exit 1 indicates a missing or inconsistent input. Exit 0 only confirms routing or absence of the inspected blockers. Full simulation, inherited regression and visual review remain required.
