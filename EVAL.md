# Engine evaluation (labelled pairs, synthetic corpora)

Positive pair = same machine + same fault mode; anything else = negative.
Prediction = product prior gate: similarity ≥ band AND same fault (failure-mode
match or ≥2 shared symptom words, machine-code tokens excluded).
Reproduce: `node scripts/eval.mjs`. Unit/handler tests: `npm test` (31/31).

## Results (2026-12-22, after same-fault gate)

| Corpus | Band | TP | FP | FN | TN | Precision | Recall |
|---|---|---:|---:|---:|---:|---:|---:|
| Seed plant (9 events, demo corpus) | MEDIUM ≥0.52 | 18 | 0 | 0 | 54 | 1.00 | 1.00 |
| Seed plant | HIGH ≥0.70 | 18 | 0 | 0 | 54 | 1.00 | 1.00 |
| Extended generated (25 events, 8 fault families, 5 machines) | MEDIUM ≥0.52 | 54 | 0 | 0 | 546 | 1.00 | 1.00 |
| Extended generated | HIGH ≥0.70 | 54 | 0 | 0 | 546 | 1.00 | 1.00 |

Before the gate, extended MEDIUM precision was 0.61 (34 FP): machine identity
alone scores 0.60 (component 0.30 + assetType 0.20 + labels 0.10), above the
0.52 prior threshold, so any same-machine ticket counted as a prior — four
unrelated PRESS-03 faults all read as relapses. The gate removes all 34 false
positives at unchanged recall; regression tests cover the four unrelated
faults, the RM-871 occurrence wording, and CONV-07 verdict consistency.

## Honest reading — circularity disclosed

- Both corpora are synthetic, and the label is partly an input: positives are
  defined by same machine + same failure mode, and both feed the score. These
  numbers are a regression test that the gate separates planted patterns —
  not field accuracy on a real plant's tickets.
- Ablation (withhold failureMode + resolution, as a brand-new ticket looks;
  labels unchanged): seed corpus stays 1.00/1.00; extended MEDIUM precision
  1.00, recall 0.85; extended HIGH precision 1.00, recall 0.30. The symptom
  gate keeps precision; recall without structured fields is the weak point.
- Mitigations in the product: a relapse verdict needs ≥2 resolved
  same-component, same-fault priors inside 365 days plus repeat score ≥0.55;
  every match shows its band and why-this-match contributions (summing exactly
  to the score); a new fault on a known machine is labelled as such, never as
  a relapse; occurrence wording always matches the prior count.
- Field accuracy needs a pilot on real tickets — protocol in
  FIELD-VALIDATION-KIT.md. No field claim is made.
