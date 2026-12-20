V3.18.7 experimental diagnosis and distal joint candidates.
Run node test-ragdoll-v3187.mjs then node run-ragdoll-v3187.mjs.
8 diagnostic runs (left/right, friction .8) isolate self contacts and hinge limits. Diagnostics never qualify for approval. Up to 18 candidate runs, all original cases, 3mm gates, no hidden clipping. New anatomical distal swing is an explicit experimental change, not a relaxation of original sagittal limits. New angle and energy checks must pass. Contact snapshots report earliest energy/depth failures. Existing code unchanged.
Upload ragdoll-v3187-qa.json; traces retained locally.
Rapier runtime not available in build environment. No visual or native skeleton approval.
