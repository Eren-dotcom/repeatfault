# Engine evaluation (labelled pairs, synthetic corpora)

Positive pair = same machine + same fault mode; anything else = negative.
Reproduce: `node scripts/eval.mjs`. Unit/handler tests: `npm test`.

## Results (2026-12-22)

| Corpus | Band | TP | FP | FN | TN | Precision | Recall |
|---|---|---:|---:|---:|---:|---:|---:|
| Seed plant (9 events, demo corpus) | MEDIUM ≥0.52 | 18 | 0 | 0 | 54 | 1.00 | 1.00 |
| Seed plant | HIGH ≥0.70 | 18 | 0 | 0 | 54 | 1.00 | 1.00 |
| Extended generated (25 events, 8 fault families, 5 machines) | MEDIUM ≥0.52 | 54 | 34 | 0 | 512 | 0.61 | 1.00 |
| Extended generated | HIGH ≥0.70 | 54 | 0 | 0 | 546 | 1.00 | 1.00 |

## Honest reading

- Both corpora are synthetic. This proves the matcher separates planted
  fault patterns; it does not prove field accuracy on a real plant's tickets.
- The extended corpus includes hard negatives: same machine, different fault
  (e.g. PRESS-03 clamp-pressure vs PRESS-03 lubrication). Those pairs score
  between 0.52 and 0.60 — component + asset-type structure contributes 0.50
  before any text evidence — so MEDIUM-band pair precision drops to 0.61
  while recall stays 1.00. Every false positive is a same-machine,
  different-fault pair; there are zero cross-machine false positives.
- Mitigations already in the product: a relapse verdict needs ≥2 resolved
  same-component priors inside 365 days plus a repeat score ≥0.55, every
  match shows its band and why-this-match contributions (which sum exactly
  to the score), and a first occurrence is never flagged.
- Known next fix (not in the deployed build): raise the prior threshold
  toward 0.60 or require a failure-mode match for priors. On the extended
  corpus that removes all 34 false positives with no recall loss; it needs a
  redeploy + judge-link re-verification, so it is queued rather than rushed
  before the submission lock.
