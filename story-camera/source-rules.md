# EduShorts — Story & Camera Planning

## Purpose and scope
Planning-only module adapted from the supplied `explainer3d-reel` skill (`SKILL.md`, `prompts/story.md`, `plan.example.json`). It does not replace EduShorts rendering, animation, physics, audio, or existing schemas. Target visual direction: rigged 2D characters inside a 3D environment; 3D props and cutaways when useful. No VidLab, Seedance, or new paid API dependency. This is a proposed integration, not a tested runtime component.

## 1. Story structure
- Hook: one immediately visual sentence establishing the unusual situation or question and a surprising outcome (without asserting an unverified claim).
- Action: show the premise in one or two short lines.
- Foil: an optional recurring comedic character reacts with one short line.
- Problem: a visible consequence; show rather than explain abstractly.
- Explanation: explain the cause in simple language, with a concrete everyday analogy that gets its own shot when helpful.
- Response: show the solution, or the next consequence; add a second problem/response only if the topic warrants it.
- Payoff: a fact-checked real-world connection.
- Twist: a short final callback or surprising conclusion. No compulsory CTA.

Use natural Saudi Arabic, short sentences, one visual idea per sentence. Verify scientific claims before writing. Not every story needs all beats. Estimate duration using the actual narration rather than the original skill's English word-count target. Use numerals (123) in on-screen captions; narration may spell them out as required by TTS.

## 2. Shot planning and continuity
- After narration is generated, map exact spoken phrases and word timestamps to shot spans. The combined spoken phrases should cover the entire script in order, without gaps or overlap.
- Start with 1.5–5 seconds per shot and roughly 15–20 shots per minute as a flexible heuristic; avoid cuts that interrupt important motion or comprehension.
- Use cross-sections for invisible mechanisms (e.g., organs, pipes, soil layers) when they genuinely clarify the explanation. The original skill targets about 60% cutaways; this is not a requirement for every EduShorts video.
- Keep stable IDs, appearance, scale and spatial continuity for the cast, props and environment. Each shot explicitly names its visible entities, including exclusions if needed. Analogy shots can occupy a separate world.
- Define the initial and final poses and the actual motion, not just a still-image prompt. Reuse existing assets, animation and physics capabilities before proposing new ones.

## 3. Camera and staging
- Wide shot: establish the 3D space and spatial relationships.
- Medium/reaction shot: show a character's action or comedic reaction.
- Close-up: isolate the mechanism or important detail.
- Cutaway: expose hidden objects using real 3D geometry or existing cutaway methods.
- Specify shot framing, camera start/end, target, easing and move type (hold, push, pull, pan, tilt or limited orbit). Keep camera height and screen direction coherent across related shots.
- For flat 2D rigs, avoid edge-on views that expose their flatness unless appropriate; use limited angles or approved alternate views. Do not claim true 3D character rotation where unsupported.
- Original edit uses short motion-blur whips, slow camera moves and occasional punch-ins. Treat these as optional tools; keep science diagrams readable. Do not apply a whip to every cut by default.
- Preserve vertical safe areas for a single Arabic word caption at a time; do not cover faces or the explained object.

## 4. Proposed planning fields (adapt to existing EduShorts schema)
For each shot: `id`, `beat`, `say`, `start`, `end`, `scene_id`, `visible_entities`, `excluded_entities`, `action`, `initial_state`, `final_state`, `cutaway`, `camera` (framing, start/end pose, target, easing), `transition`, `sfx`, `continuity_notes`. These are conceptual fields, not claims about current runtime support. Do not introduce a duplicate scene schema if equivalent fields already exist.

## 5. Integration and acceptance
1. Inspect the current EduShorts repository and find the existing script/scene/camera interfaces. Record the exact version and files.
2. Merge these planning rules into the existing planning layer; use an adapter if needed. Preserve existing rendering and physics interfaces. No parallel project, unnecessary packages or breaking changes.
3. Make one short proof-of-concept (10–15 s) with 2D characters in a 3D environment, one camera movement, a cutaway if relevant, and word-synced Arabic captions. Use existing rendering paths and measure performance on the user's PC (8 GB RAM, i5-4570, GeForce 210).
4. Verify script coverage, asset continuity, framing, actual motion, caption timing and rendered MP4. Report missing capabilities or failures rather than treating placeholders as successful animation.
5. Only after approval of the proof-of-concept expand to a full 30–60 s video. Keep the original skill ZIP as an archive; it need not remain enabled once the adapted rules are integrated and verified.
