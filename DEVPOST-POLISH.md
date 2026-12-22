# Devpost polish — paste-ready (apply before Dec 23, 2026 01:30 IST)
Video already updated: https://youtu.be/JYwpajA2Ois ✓ (verified embedded)
Gallery: upload docs/shots/machine-memory-panel.png, plant-memory-dashboard.png,
fault-historian-rovo.png + docs/thumbnail.png if gallery is empty/thin.
Built-with tags to confirm: atlassian-forge, jira, rovo, mcp, javascript, nodejs

## Inspiration
At 6:40 AM a press stops. The ticket is new; the fault is not. Fourth
clamp-pressure failure on PRESS-03. The fixes held 101, then 72, then 22
days — each repair working for less time than the one before. The expert
who knew this machine retired in October. The $6,500 permanent fix is 16
days overdue. Repeat cost so far: $46,800. Every fact was already in Jira;
nobody had put them on the ticket.

Most maintenance tools answer "has this happened before?" RepeatFault
answers the harder question: did the last fix actually work? It is relapse
detection for factory maintenance — the app knew the fix failed before the
machine did.

## What it does
Machine Memory panel on every breakdown ticket: occurrence count, collapsing
fix hold-time (101 → 72 → 22 days in the demo), repeat cost with its formula
shown, the last fix that worked, cited runbook checks, ranked experts with
departed-expert warnings, overdue permanent fixes, and a live downtime cost
ticker. Why-this-match explainability contributions sum exactly to the
score, so a technician can audit every point. Apply-last-fix posts the cited
checklist as a comment (duplicate-guarded).

Plant Memory dashboard ranks every machine by repeat-fault risk. One-click
demo seed (zero-config, idempotent — safe on a fresh judge site) plus JQL
import of real machine-labelled tickets, so it works on your plant's actual
history, not just our demo.

One brain, three doors: the panel, the dashboard, the Fault Historian Rovo
agent, and the same three actions exposed as Atlassian MCP tools
(get-machine-memory, get-fault-pattern, find-expert, with skill.md) all give
the same cited answer. Cited-or-silent: unknown machine gets a plain "no
pattern", never a guess; a first occurrence is correctly not flagged.
Demo numbers are modeled from the seeded plant, formulas shown in the UI.

## How we built it
Atlassian Forge: jira:issuePanel + jira:globalPage Custom UI, rovo:agent,
rovo:mcp, three shared actions, Forge KVS. Deterministic engine (~160
lines): field-weighted TF-IDF + component/asset/failure-mode/label
structure, relapse score with recency decay. No LLM in the critical path —
maintenance trust needs arithmetic a technician can check, not a black box.
Minimal scopes (read:jira-work, write:jira-work, storage:app), no external
egress, Runs on Atlassian.

Proof: 9/9 unit tests (seed arithmetic, relapse detection, red-herring
rejection, explainability sums exactly); labelled-pair eval TP 18 / FP 0 /
FN 0 / TN 54, precision and recall 1.00 on the seed corpus — honest limit:
small synthetic corpus, proves clean separation of planted patterns, not
field accuracy. Both reproduce from the repo: npm test, node
scripts/eval.mjs. CI runs both on every push.

## Challenges we ran into
Rovo is invisible on Free Atlassian sites (needs Standard+), so Fault
Historian was verified live on the Forge demo site while the panel and
dashboard work everywhere. A Marketplace submission would kill the judge
installation link, so the link stays on the main app. The seed had to work
zero-config and idempotently on a fresh judge site — including not counting
the open demo ticket as its own prior occurrence.

## Accomplishments that we're proud of
Live-verified end to end on a fresh site: seed created 9 tickets, panel
verdict correct with cited evidence, Apply-last-fix posted the checklist,
Fault Historian answered two questions with citations, MCP tools enabled
and listed in Rovo Studio. The explainability sums exactly — no rounding
theater. And the red herring works: a genuinely new fault is not flagged as
a relapse.

## What we learned
Explainability that sums exactly beats a smarter black box for maintenance
trust. Technicians don't need the app to be clever; they need it to show its
work and cite its sources.

## What's next for RepeatFault
Teamwork Graph connector (machine ↔ people ↔ runbooks), Confluence runbook
capture so checks cite live pages, per-machine downtime-rate config, CMMS
import for plants whose history lives outside Jira.
