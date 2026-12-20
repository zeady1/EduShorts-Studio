# EduShorts 3.24 Walk candidate

Run start-v324.ps1 from extracted directory; open http://127.0.0.1:8765/production-v324.html?dir=left&mu=0.8. Fresh Rapier fall, hybrid recovery, then four seconds of native Walking with stance correction and two-bone IK. Timeline: 480 recovery frames + 240 walking frames at 60 Hz. Change dir to right or mu to 0.6 / 1.05 for other supported cases.

CPU audit: node production-v324/test-walk.mjs left 0.8 (repeat for six cases). Audited cached fall/recovery inputs. No browser rendering approval; localhost navigation blocked in test environment. Existing 3.23 files unchanged. See qa.json.
