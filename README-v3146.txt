V3.14.6: strong-only recovery repair candidate.
Light and medium: use original V3.14.5 renderer, which passed actual preflights.
Strong: run node test-reaction-v3146.mjs, then node render-reaction-v3146.mjs --mode=strong --check.
The V3.14.5 report shows six 60Hz leg reach/ankle failures at 4.1167–4.2s, zero contact failures and zero detected inter-character crossings. A smooth temporary additional pelvis lowering during support exchange is screened at 60Hz, then tested on the entire 601-sample sequence. No QA threshold or force changed. Actual native rig runtime remains unverified in the build environment. Do not treat synthetic tests as geometry validation.
After strong passes, render light and medium with V3.14.5 and strong with V3.14.6.
