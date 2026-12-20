# RepeatFault

Your plant already fixed this. RepeatFault remembers.

Relapse detection for factory maintenance, inside Jira. Every breakdown ticket
arrives with the machine's memory: occurrence count, collapsing fix hold-time,
last fix that worked, cited runbook checks, ranked experts (with departed-expert
warnings), overdue permanent fixes, and a live downtime cost ticker.
Deterministic engine, cited-or-silent, no LLM in the critical path.

## Surfaces (one brain, three doors)
- `jira:issuePanel` — Machine Memory panel on the breakdown ticket
- `jira:globalPage` — Plant Memory dashboard + one-click demo seed/reset
- `rovo:agent` — Fault Historian, answers only from cited actions
- `rovo:mcp` — same 3 actions as MCP tools: get-machine-memory,
  get-fault-pattern, find-expert

## Demo
Open Plant Memory → Load demo plant (optionally create tickets in a project) →
open the PRESS-03 ticket labelled `machine-PRESS-03` → 4th occurrence,
hold-time 101 → 72 → 22 days, $46,800 repeat cost, expert retired,
PM-217 16 days overdue, ticker counting at $4,800/hr.

## Develop
```
npm install
npm test        # engine + seed arithmetic (8 tests)
npm run build   # Custom UI bundle -> static/app/build
forge login     # Atlassian email + API token
forge register  # creates app id (or forge create) — paste id into manifest.yml
forge lint
forge deploy
forge install   # pick your Jira site
```
Scopes: read:jira-work, write:jira-work (seed + apply-last-fix comment),
storage:app (KVS demo corpus). No external egress.

Built for Atlassian Codegeist 2026, Specialized Industries.
