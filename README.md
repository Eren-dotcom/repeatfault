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

**Demo video (2:12, live in Jira):** https://youtu.be/JYwpajA2Ois
**Devpost:** https://devpost.com/software/repeatfault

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
6. Or import your own history: **Import plant history** reads real
   machine-labelled tickets via JQL.

## Proof

| Claim | Evidence | Reproduce |
|---|---|---|
| Engine correct on seed arithmetic, relapse detection, red-herring rejection, explainability sums exactly to score | **9/9 unit tests pass** (fresh clone verified 2026-12-22) | `npm test` |
| Matcher separates planted fault patterns with no false flags | Labelled-pair eval: **TP 18, FP 0, FN 0, TN 54 — precision 1.00, recall 1.00** on seed corpus | `node scripts/eval.mjs` ([EVAL.md](EVAL.md)) |
| Live in Atlassian, not a mockup | Screenshots above are real captures from the deployed Forge app; demo video shows it running in Jira | https://youtu.be/JYwpajA2Ois |
| Rovo agent answers with citations | Fault Historian live-verified on the Forge demo site (screenshot above) | Ask it about PRESS-03 |
| MCP tools real | `rovo:mcp` module in [manifest.yml](manifest.yml), tools enabled/listed in Rovo Studio | [skill.md](skill.md) |

Honest limits: the eval corpus is small and synthetic — it proves the
matcher separates planted patterns without false flags, not field accuracy.
Demo dollar figures are modeled from seeded data with formulas shown.
Rovo requires a Standard+ Atlassian site; on Free sites the panel and
dashboard still work fully.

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
npm test        # engine + seed arithmetic (9 tests)
npm run build   # Custom UI bundle -> static/app/build
forge login     # Atlassian email + API token
forge register  # creates app id (or forge create) — paste id into manifest.yml
forge lint
forge deploy
forge install   # pick your Jira site
```

Built for Atlassian Codegeist 2026, Specialized Industries. MIT licensed.
