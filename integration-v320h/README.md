# V3.20 Hybrid — experimental, not final
Two isolated approaches: direct CMU reference with root support adjustment (rejected), and exact replay of previously approved assisted-origin fall/recovery trajectories. The latter is a cached animation, not a dynamic stand-up. No runtime recovery torque. Original files untouched.

Run from version directory:
- `node integration-v320h/build.mjs` (six direct reference candidates; generates diagnostic tracks, not approved)
- `node integration-v320h/test-playback.mjs` (six exact replay/pose/shape tests)
- `node integration-v320h/native-audit.mjs right 0.8 cached` (actual native GLB CPU mesh check, may take time). Repeat for left/right and .6/.8/1.05. Use `mocap` instead of cached only for diagnostic reference.
- Serve version directory via a local static HTTP server and open `hybrid-v320.html?dir=left&mu=0.8`. Only for exact saved fall states. Browser rendering not rerun here. Existing approved renderer remains unchanged.

The summary records partial native results. Never claim full engineering pass. Do not route arbitrary dynamic falls to the cached track. Retain CMU source attribution and verify source terms.
