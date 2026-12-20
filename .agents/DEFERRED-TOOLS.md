# Deferred skills and tools — after the first integrated visual test

| Candidate | Why deferred | Re-entry condition |
|---|---|---|
| Rigby2D 0.6.2 | It introduces a separate 2D rig/animation model; EduShorts v3.33 already drives flat 2D pieces from a hidden GLB skeleton. | A standalone POC exports one character animation and proves stable mapping into the existing Three.js/CPU pipeline without replacing the current rig. |
| Three.js materials & lighting | The tested v3.33 export is a CPU triangle z-buffer renderer and explicitly lacks full textures, cast shadows and post-processing. | A browser/WebGL path is verified or a compatible CPU lighting/shadow path is scoped. |
| Three.js scene setup | Existing scene/camera path is present; Camera Engine V2 must remain untouched. | A new isolated preview scene is demonstrably needed. |
| Camera systems | Camera planning was already brought over from Zack and an existing camera engine is protected. | A specific camera defect is reproduced and cannot be fixed within current implementation. |
| Audio design | v3.33 intentionally defers voice, SFX, mixing and alignment. | Visual proof is stable and audio stage begins. |
| Release readiness | The supplied build is explicitly not a final production sign-off. | Full audio/video integrated candidate and QA evidence exist. |
| Playwright automation / test reliability | The browser preview is unverified; the current supported export path is CLI + CPU renderer. | Browser preview is verified and becomes a maintained test surface, or flaky browser tests are observed. |
| Performance optimization | No benchmark on the user's Windows PC is in the supplied QA report. | A repeatable local benchmark identifies a real CPU/memory/render bottleneck. |
