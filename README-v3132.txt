V3.13.2 — Handshake contact calibration (experimental)
Extract into D:\ChatGPT\ThreeJS\character-interaction-v3.13.2.
Run: node test-handshake-contact.mjs
Run: node render-handshake.mjs --check  (optional, geometry diagnostics without video)
Run: node render-handshake.mjs          (diagnostic MP4 even on failed QA)
Output: interaction-v3132-handshake-preview.mp4 and matching -qa.json.
Handoff remains unchanged: node render-partner.mjs --mode=handoff (old version filename).
The new handshake uses the native mesh with independent palm spacing, longitudinal and vertical offsets, independent digit scales and roll, separated approach, release and reduced shake amplitude. Static contact fitting precedes path calibration. A joint-space approach interpolates from the exact native park pose to a reachable separated pose. The full mesh collision and original contact thresholds are retained. No collision pair is exempted. The report includes contactDiagnostics for all contact frames. Candidate search may be slower than the prior build. The actual RobotExpressive asset, Three.js and browser were unavailable at packaging time, so success on native geometry is unverified. This is not a force-driven or continuous collision solver. Diagnostic output is not approval.
