# Field validation kit — proving RepeatFault on a real plant

**Status: protocol only. No field validation has been run yet, and this
document makes no field-accuracy claim.** Everything RepeatFault has proven
so far is on synthetic corpora (see [EVAL.md](EVAL.md)). This kit is the
exact procedure a plant — or we, with a pilot plant — would follow to earn
a field number instead of asserting one.

## 1. Export 12 months of machine-labelled history

RepeatFault reads history where it already lives: Jira. A ticket is usable
history if it carries an exact machine label (see §2). Export the last
12 months for the pilot machines with JQL:

```jql
labels IN ("machine-PRESS-03", "machine-CNC-01", "machine-CONV-07",
           "machine-ROBOT-05", "machine-OVEN-02")
AND created >= -365d
ORDER BY created ASC
```

For a plant's own machines, substitute its codes — one label per machine:

```jql
labels ~ "machine-*" AND created >= -365d ORDER BY created ASC
```

(If the site's JQL does not support label wildcards, list the labels
explicitly as in the first query.) Scope to the maintenance project if
labels are reused elsewhere:

```jql
project = MAINT AND labels IN ("machine-PRESS-03")
AND created >= -365d ORDER BY created ASC
```

Fields to export per ticket (CSV or the Jira REST search API):
`key, summary, description, labels, status, created, resolutiondate,
assignee, reporter`, plus the resolution/comment text where the fix is
recorded. The current in-app import (`importHistory`) fetches
summary/description/labels/status/created/resolutiondate/assignee for up
to 100 tickets; the export above is the offline ground-truth set the
shadow protocol (§3) is scored against, so export it in full even if it
exceeds 100 rows.

## 2. Label schema (what "machine-labelled" means today)

| Label | Meaning | Required? |
|---|---|---|
| `machine-<CODE>` | Exact machine identity, e.g. `machine-PRESS-03`. Case-insensitive match on the full label. | **Yes** — the only machine signal import trusts |
| `repeatfault-demo` | Seeded demo ticket created by RepeatFault. | Demo only; exclude from field scoring |

Honest limits of the current import, verified in `src/index.js`:

- The in-app JQL is hardcoded to the five seeded machine labels
  (`machine-PRESS-03`, `machine-CNC-01`, `machine-CONV-07`,
  `machine-ROBOT-05`, `machine-OVEN-02`), optionally scoped to one
  project key, capped at 100 tickets. A plant whose machines have other
  codes cannot import them with the deployed build.
- Every imported ticket is assigned the **first fault mode registered for
  its machine** — there is no per-ticket fault classification on import.
  A lubrication ticket on PRESS-03 imports as the clamp-pressure fault.
- Imported tickets carry no resolution text and zero downtime minutes,
  and the recorded "resolver" is the ticket assignee. Hold-time and
  cost arithmetic therefore cannot be field-checked from imported data
  alone; the export in §1 must supply resolution text and downtime.
- Tickets without an exact `machine-<code>` label are skipped, however
  obvious the machine is from the summary.

Classification on import (fault mode from ticket text, arbitrary machine
codes, resolution/downtime capture) is queued work, **not deployed**.
Until it ships, field validation measures the matcher on exported data
offline, and the in-app import is a demo-grade bridge for the five seeded
machines only.

## 3. 30-day shadow-mode protocol

Shadow mode = RepeatFault runs and records verdicts; nobody acts on them.
The plant's normal process is untouched.

**Setup (day 0)**

1. Pick 3–5 pilot machines with the densest labelled history. Export
   their last 12 months per §1 and freeze the export as the baseline.
2. Two maintenance staff independently label the baseline export:
   for each resolved ticket, its fault mode; for each pair of tickets on
   the same machine, same-fault or different-fault. Disagreements are
   adjudicated by the reliability lead. This labelled set is ground
   truth; RepeatFault never sees the labels.
3. Record each machine's configured downtime rate ($/hour) from plant
   finance — the field replacement for the seeded $4,800/hr.
4. Agree the verdict log format: one row per new breakdown ticket —
   date, ticket key, machine, RepeatFault verdict (relapse / first
   occurrence / no pattern), band, cited priors, hold-times shown.

**Run (days 1–30)**

5. On every new breakdown ticket for a pilot machine, log the panel
   verdict **before** the technician's diagnosis is known. Timestamp
   the log entry; no retro-editing.
6. The technician diagnoses and fixes as usual, blind to the verdict
   where practical. Record the actual fault mode, downtime minutes,
   and whether the applied fix repeated a previous fix.
7. Weekly, the reliability lead reviews the log for safety issues only
   (a verdict that would have misled if followed). No tuning during
   the 30 days — thresholds stay frozen so the result means something.

**Score (day 31)**

8. Unblind and score against ground truth (§4). Publish the full log,
   including every miss, alongside the scores.

## 4. Success criteria (agreed before day 1, not after)

| Metric | Definition | Pass bar |
|---|---|---|
| Relapse precision | Flagged relapses that ground truth confirms as same-fault repeats ÷ all flagged | ≥ 0.80 |
| Relapse recall | Confirmed same-fault repeats that were flagged ÷ all confirmed repeats | ≥ 0.70 |
| First-occurrence honesty | Genuinely new faults incorrectly flagged as relapse | 0 |
| Cross-machine false flags | Priors cited from a different machine | 0 |
| Citation completeness | Verdict claims with a resolvable source ticket ÷ all claims | 1.00 |
| Hold-time accuracy | Shown hold-days vs export dates, per cited prior | exact |

Report MEDIUM-band and HIGH-band results separately. The synthetic
extended corpus puts MEDIUM-band pair precision at 0.61 (same-machine /
different-fault hard negatives, [EVAL.md](EVAL.md)); if the field number
lands near there, the queued threshold fix (raise prior threshold toward
0.60 or require a failure-mode match) ships and the protocol re-runs —
that is a result, not a failure to hide.

A 30-day window on 3–5 machines may produce few breakdowns. If fewer
than 10 scored tickets accumulate, extend to 60 days rather than
lowering the bars or reporting percentages on single digits.

## 5. False-positive cost tracking

A false relapse flag is not free: it can push a plant toward an
unnecessary permanent fix or a repeated flush that was never the answer.
Track the cost of every flag, true or false:

| Field | How |
|---|---|
| Flagged ticket + verdict + band | From the shadow log |
| Ground-truth outcome | Same-fault repeat / different fault / new fault |
| Action the verdict would have caused | e.g. "approve $6,500 filtration", "repeat flush" |
| Cost if acted on | Fix cost, or downtime minutes × machine rate |
| Cost actually incurred | From the real repair record |
| Technician time spent checking the verdict | Self-reported minutes per ticket |

Two derived numbers close the pilot:

- **False-positive exposure** = Σ cost-if-acted-on over false flags.
  This is the money shadow mode saved by not acting yet, and the risk
  budget for going live.
- **Net verdict value** = (downtime avoided on true flags, priced at
  the machine rate) − false-positive exposure − checking time priced
  at the technician rate. Go-live requires this to be positive on
  field data, not on the seeded plant.

## What this kit does not claim

- No pilot plant, no field tickets, and no field accuracy number exist
  yet. The $46,800 / 92% / 2.4× figures in the README are modeled from
  the seeded demo plant with formulas shown.
- The protocol validates verdict quality. It does not by itself prove
  downtime savings; that needs a follow-on live period comparing
  repeat-fault downtime before and after adoption, priced at the
  plant's own rate.
