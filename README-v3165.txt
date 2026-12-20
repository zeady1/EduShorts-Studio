EduShorts Studio 3.16.5 | Backward catch with a recovery step
Independent candidate based on 3.16.3. Visual approval pending.

The 3.16.4 trial moved the right foot 38 cm. The lower leg penetrated the floor as the foot was planted too early and lifted too late. Keep its source for diagnosis only. In 3.16.5 the foot travels 28 cm. The swing starts at 1.45 s and ends at 2.27 s. It returns between 3.98 and 5.03 s. Contact on the left side remains continuous. The pelvis descends farther and the earlier reach lead was removed. The previous hand fitting, contact count, motion limits and collision tests remain active.

Use the existing parent dependencies and local Chromium with FFmpeg and FFprobe on PATH. Run in the new version directory.
node contact-v3165.mjs
node render-fall-v3165.mjs --mode=backward --high
node check-limbs-v3165.mjs
node angle-fit-v3165.mjs

The limb test consumes the 3.16.3 and 3.16.5 render reports and the new dense inspection. It compares shoulder and wrist vertical excursions at the brace, checks actual right foot travel and lift, enforces support throughout and injects deliberate contact errors. Raw footGaps remain in metres. During the two scheduled swing windows the right sole is checked against the intended height within 3 mm. Outside those windows both soles must stay within 3 mm of the floor. The entire foot mesh follows its prescribed path within 6 mm, ankle linkage within 3 mm. Every frame retains the 3 mm floor penetration limit. See summary-v3165.json for metrics.

The main render uses a side inspection camera. The additional oblique view is separately rendered with the same selected plan. The approved Camera Engine V2 and all baseline files are unchanged. This is an IK experiment with Rapier gravity timing and static support checks. Dynamic load transfer and real contact forces are not simulated.

