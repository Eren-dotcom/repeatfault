# Engine evaluation (seed corpus, labelled pairs)
Same machine + same fault mode = positive pair; anything else = negative.
Threshold: similarity >= 0.52 (MEDIUM band).
Result: TP 18, FP 0, FN 0, TN 54 — precision 1.00, recall 1.00 on the seed corpus.
Honest limit: seed corpus is small and synthetic; this proves the matcher
separates planted patterns without false flags, not field accuracy.
Reproduce: `node scripts/eval.mjs`. Unit tests: `npm test` (9/9).
