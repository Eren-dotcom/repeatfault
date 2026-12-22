# RepeatFault

**Your plant already fixed this. RepeatFault remembers.**

Relapse detection for factory maintenance, inside Jira. Most maintenance
tools answer "has this happened before?" RepeatFault answers the harder
question: **did the last fix actually work?** Every breakdown ticket arrives
with the machine's memory — occurrence count, collapsing fix hold-time, the
last fix that worked, cited runbook checks, ranked experts (with
departed-expert warnings), overdue permanent fixes, and a live downtime
cost ticker. Deterministic engine, cited-or-silent, no LLM in the critical
path.

> The app knew the fix failed before the machine did.

**Demo video (2:12):** https://youtu.be/JYwpajA2Ois
**Devpost:** https://devpost.com/software/repeatfault
**Judge receipt (one image):** [docs/gallery/00-judge-receipt.png](docs/gallery/00-judge-receipt.png)
**MCP contract + live transcript:** [docs/MCP-PROOF.md](docs/MCP-PROOF.md)
**Decision packet (verdict → approval request):** [DECISION-PACKET.md](DECISION-PACKET.md)

## Proof ledger — what is proven, and what is not

| Claim | Status | Evidence | Not proven |
|---|---|---|---|
| Machine Memory panel + Plant Memory dashboard work in Jira | Live-verified on a fresh site | Seed → PRESS-03 relapse verdict → Apply-last-fix checklist posted once (duplicate-guarded); real screenshots below | Behaviour on a real plant's messy, unlabelled tickets |
| Fault Historian Rovo agent answers with citations | Live-verified, 2 Q&As on the Forge demo site | Cited relapse answer, screenshot below | Rovo needs a Standard+ site; on Free sites the panel + dashboard carry the full verdict |
| MCP tools (`get-machine-memory`, `get-fault-pattern`, `find-expert`) | Manifest + Rovo Studio listing + local handler proof + in-Atlassian Rovo agent tool-invocation trace captured 2026-12-22 | `rovo:mcp` in [manifest.yml](manifest.yml); tools enabled/listed in Rovo Studio ([screenshot](docs/mcp-studio-tools.png)); exact deployed handlers invoked locally with captured JSON in/out ([docs/MCP-PROOF.md](docs/MCP-PROOF.md)); live Debug response trace shows all 3 tools invoked in Atlassian with inputs/outputs/runtimes 2.25s/2.34s/2.20s, Request ID `fded424b-6c2b-41a0-bce8-94bf90c0139d` ([screenshot](docs/gallery/05-mcp-invocation-trace.png)) | Trace is Atlassian UI (Debug response), not raw MCP JSON-RPC wire capture — we do not claim wire-protocol capture |
| Matcher quality | Synthetic corpora only | Seed precision/recall 1.00; extended 25-event corpus recall 1.00, HIGH-band precision 1.00, MEDIUM-band precision **0.61** on same-machine/different-fault hard negatives ([EVAL.md](EVAL.md)) | Field accuracy. The threshold fix for the MEDIUM-band leak is identified and queued, **not deployed** |
| Impact ($46,800, 92%, 2.4× payback) | Modeled from the seeded plant, formulas shown | Arithmetic in the Impact section below; swap in your own downtime rate | No pilot plant, no measured savings. Field protocol: [FIELD-VALIDATION-KIT.md](FIELD-VALIDATION-KIT.md) |
| History import | Demo-grade bridge, limits stated | JQL import of machine-labelled tickets (see "Import limits" below) | Arbitrary machine codes, per-ticket fault classification, resolution/downtime capture — queued, **not deployed** |
| Demo video (2:12) | Edited, real captures | Real in-Jira captures + live frontend segment for Apply-last-fix | Not one continuous live recording |

![Machine Memory panel on the PRESS-03 breakdown ticket](docs/shots/machine-memory-panel.png)

## The demo story (seeded plant, formulas shown)

PRESS-03, a 200-ton hydraulic press, stops for the **fourth** time with the
same clamp-pressure fault (F-104). The fixes held **101 → 72 → 22 days** —
each repair working for less time than the one before. Repeat cost so far:
**$46,800** (3.5h + 2h + 4.25h downtime × $4,800/hr configured rate). The
expert who knew this machine retired in October. The $6,500 permanent fix
(PM-217, kidney-loop filtration) is **16 days overdue**. Every one of those
facts was already in Jira. RepeatFault puts them on the ticket, cited.

Demo numbers are modeled from the seeded plant; every formula is shown in
the UI next to the number it produced.

## Surfaces — one brain, three doors

| Surface | What it does |
|---|---|
| `jira:issuePanel` — Machine Memory | Relapse verdict, hold-time timeline, repeat cost, last fix, cited runbook checks, ranked experts, overdue PM, live ticker, Apply-last-fix |
| `jira:globalPage` — Plant Memory | Dashboard ranking every machine by repeat-fault risk + one-click demo seed/reset + JQL import of real machine-labelled tickets |
| `rovo:agent` — Fault Historian | Answers maintenance questions only from cited actions; never invents repair steps |
| `rovo:mcp` — MCP tools | Same 3 actions as Atlassian MCP tools: `get-machine-memory`, `get-fault-pattern`, `find-expert` (see [skill.md](skill.md)) |

![Plant Memory dashboard](docs/shots/plant-memory-dashboard.png)

![Fault Historian Rovo agent answering with citations](docs/shots/fault-historian-rovo.png)

![In-Atlassian Debug response trace: all three RepeatFault tools invoked live by Fault Historian, with run times](docs/gallery/05-mcp-invocation-trace.png)

## Judge path (2 minutes)

1. Install via the judge installation link on the Devpost submission.
2. Open **Apps → RepeatFault Plant Memory** → **Load demo plant**
   (zero-config, idempotent — safe to click twice; optionally enter a
   project key to create real tickets).
3. Open the PRESS-03 ticket labelled `machine-PRESS-03`. The Machine
   Memory panel shows the relapse verdict, 101 → 72 → 22 day hold-times,
   $46,800 repeat cost, retired-expert warning, PM-217 overdue, and the
   downtime ticker counting.
4. Click **Apply last fix** — a cited checklist comment posts to the ticket
   (duplicate-guarded).
5. Ask Fault Historian (Rovo, Standard+ sites): *"Why does PRESS-03 keep
   losing clamp pressure?"* — cited answer, relapse verdict first.
6. Or import history: **Import plant history** reads tickets carrying
   the five seeded `machine-<code>` labels via JQL (limits in
   "Import limits" below — arbitrary machine codes are queued, not
   deployed).

## Proof

| Claim | Evidence | Reproduce |
|---|---|---|
| Engine + deployed handlers correct: seed arithmetic, relapse detection, red-herring rejection, explainability sums exactly, Apply-last-fix duplicate guard, unknown-machine cited-or-silent | **27/27 tests pass** (engine + exact `src/index.js` action/resolver handlers with `@forge/*` stubbed locally) | `npm test` |
| Matcher separates planted fault patterns; hard-negative limit measured, not hidden | Seed corpus precision/recall **1.00/1.00**; extended 25-event corpus recall **1.00**, HIGH-band precision **1.00**, MEDIUM-band precision 0.61 on same-machine/different-fault pairs | `node scripts/eval.mjs` ([EVAL.md](EVAL.md)) |
| Live in Atlassian, not a mockup | Screenshots are real captures from the deployed Forge app; demo video combines real in-Jira captures with a live frontend segment (not one continuous recording) | https://youtu.be/JYwpajA2Ois |
| Rovo agent answers with citations | Fault Historian live-verified on the Forge demo site (screenshot above) | Ask it about PRESS-03 |
| MCP tools real, invoked live in Atlassian | `rovo:mcp` module in [manifest.yml](manifest.yml), tools enabled/listed in Rovo Studio, local invocation proof of the exact deployed handlers with captured JSON in/out, plus in-Atlassian Rovo agent tool-invocation trace captured 2026-12-22 (Debug response: all 3 tools invoked live with inputs/outputs/runtimes; [screenshot](docs/gallery/05-mcp-invocation-trace.png)). Trace is Atlassian UI (Debug response), not raw MCP JSON-RPC wire capture — we do not claim wire-protocol capture | `node scripts/mcp-proof.mjs` ([docs/MCP-PROOF.md](docs/MCP-PROOF.md), [skill.md](skill.md)) |

Honest limits: both eval corpora are synthetic — they prove the matcher
separates planted patterns (and exactly where MEDIUM-band hard negatives
leak), not field accuracy. The field procedure that would earn a real
number — 12-month export, label schema, 30-day shadow mode, success
criteria, false-positive cost tracking — is in
[FIELD-VALIDATION-KIT.md](FIELD-VALIDATION-KIT.md); no pilot has run yet.
Demo dollar figures are modeled from seeded data with formulas shown.
Rovo requires a Standard+ Atlassian site; on Free sites the panel and
dashboard still work fully.

### Import limits (verified in `src/index.js`, stated plainly)

`importHistory` is a demo-grade bridge, not plant onboarding:

- The JQL is hardcoded to the five seeded machine labels
  (`machine-PRESS-03`, `machine-CNC-01`, `machine-CONV-07`,
  `machine-ROBOT-05`, `machine-OVEN-02`), optionally scoped to one
  project key, capped at 100 tickets. Exact `machine-<code>` labels are
  required; unlabelled tickets are skipped however obvious the machine.
- Every imported ticket is assigned the **first fault mode registered
  for its machine** — no per-ticket fault classification on import.
- Imported tickets carry no resolution text and zero downtime minutes,
  and the recorded resolver is the ticket assignee.

Fault classification on import, arbitrary machine codes, and
resolution/downtime capture are queued improvements, **not deployed**
(no redeploy before the submission lock; the judge install link stays
exactly as verified).

## Impact (modeled, formulas shown)

PRESS-03 downtime rate is configured at $4,800/hr ($80/min). Prior failures:
3.5h + 2h + 4.25h = 9.75h × $4,800 = **$46,800** repeat cost. Mean prior
failure: 9.75h ÷ 3 = 3.25h ≈ **$15,600** (a mean of three, not a forecast).
The $6,500 permanent fix (PM-217) pays back after $6,500 ÷ $4,800 ≈ **81
minutes** of avoided downtime; preventing one mean recurrence returns
**2.4×** its cost. Plant-wide, repeat fault modes are $55,350 of $60,425
booked downtime cost (**92%**) in the seeded plant. No external industry
statistics; a plant swaps in its own rate and the arithmetic is identical.

Persona: the maintenance/reliability lead at a plant already running Jira,
and the technician who opens the 6:40 AM breakdown ticket. Adoption:
install → load demo plant (or import real machine-labelled history via JQL)
→ memory appears on the ticket. No CMMS rip-out, no new system to feed:
RepeatFault reads the history Jira already holds.

## Why this is not the obvious build

| | Jira search/JQL | Generic Rovo chat | CMMS | Recurrence counter | RepeatFault |
|---|---|---|---|---|---|
| Question answered | "Find old tickets" | "Summarize this" | "Schedule work" | "Happened before?" | **"Did the last fix work?"** |
| Hold-time collapse 101→72→22 | manual | if prompted | no | no | **computed + flagged** |
| Every claim cited | n/a | not guaranteed | partial | n/a | **cited-or-silent** |
| Score audit | n/a | black box | n/a | count only | **contributions sum exactly** |
| Adoption cost | none | none | rip-out + migration | plugin | **Forge install, reads existing Jira** |

## How it works

- **Deterministic engine** ([src/engine.mjs](src/engine.mjs), ~160 lines):
  field-weighted TF-IDF + component/asset/failure-mode/label structure,
  relapse score with recency decay. Why-this-match contributions sum
  exactly to the raw score — a technician can audit every point.
- **Cited-or-silent:** every claim links to its source ticket/runbook.
  Unknown machine → plain "no pattern", never a guess. A first occurrence
  is correctly *not* flagged (red-herring test in the suite).
- **One brain, three doors:** panel, dashboard, Rovo agent, and MCP tools
  all call the same three actions, so every surface gives the same answer.
- **Runs on Atlassian:** Forge KVS storage, minimal scopes
  (`read:jira-work`, `write:jira-work` for seed + apply-last-fix comment,
  `storage:app`), **no external egress**, no LLM in the critical path.
  See [PRIVACY.md](PRIVACY.md).

## Develop

```
npm install
npm test        # engine + deployed handlers (27 tests)
node scripts/eval.mjs       # labelled-pair eval, both corpora/bands
node scripts/mcp-proof.mjs  # invoke the 3 MCP/action handlers, captured JSON
npm run build   # Custom UI bundle -> static/app/build
forge login     # Atlassian email + API token
forge register  # creates app id (or forge create) — paste id into manifest.yml
forge lint
forge deploy
forge install   # pick your Jira site
```

Built for Atlassian Codegeist 2026, Specialized Industries. MIT licensed.
