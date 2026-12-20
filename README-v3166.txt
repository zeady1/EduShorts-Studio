EduShorts Studio 3.16.6 | Full backward fall and recovery
Independent experiment from V3.16.5. Visual sign-off pending.

The character descends onto its back. Both legs swing forward, the soles rotate toward vertical, and the heels settle on the floor. The second leg follows the first to avoid an unsupported interval. Both hips, knees and ankles move. During recovery the knees draw back in and the feet plant before the torso returns upright. The 8 s timeline includes a deliberate pause with both legs extended from 2.68 s to 3.67 s. Back and palm support extends from 2.40 s to 4.55 s.

Run from this version folder under the existing ThreeJS parent with local node_modules, Playwright Chromium, FFmpeg and FFprobe available:
node render-fall-v3166.mjs --mode=backward --high
node angle-export-v3166.mjs
node test-fall-v3166.mjs

The 120 Hz pass is integrated into the scene. The extra view uses its own inspection camera. The final test checks actual ankle, knee and torso positions and rejects synthetic errors in contact, knee height and extension. Full extension means the hip-to-ankle distance exceeds 98.5 percent of the sum of both segment lengths. Rear torso vertices must remain within the support band throughout the hold. At least one sole or the back must remain in ground proximity. Other limits retain the prior tolerances. The independent inspection view has no phase text. The main video labels the fully extended phase SUPINE.

The articulated neck spacer is local to this test and keeps the oversized helmet clear of the torso and floor. Original model files and Camera Engine V2 are unchanged. Motion uses joint targets, sampled triangle checks and gravity timing from Rapier. This does not model impact forces, muscle tension or full-body ragdoll dynamics. The balance estimate is checked during stable poses only. Floor contact is measured as mesh proximity rather than pressure.

