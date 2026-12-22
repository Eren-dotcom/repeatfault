# MCP / action invocation proof

## In-Atlassian capture — 2026-12-22

On the Forge demo site (`one-atlas-x1d4g.atlassian.net`), Fault Historian was
asked live: "Why does PRESS-03 keep losing clamp pressure?" Atlassian's own
**Debug response** trace for that answer (Request ID
`fded424b-6c2b-41a0-bce8-94bf90c0139d`, Agent: Fault Historian) lists under
"Tools used — The tools used by the agent to provide its response":

| Tool invoked live | Run time |
|---|---|
| Get machine memory | 2.25 seconds |
| Get fault pattern | 2.34 seconds |
| Find expert | 2.20 seconds |

Expanded trace entries showed the real inputs (e.g. `machineId: PRESS-03`,
`faultCode: CLAMP_PRESSURE_LOSS`) and JSON outputs with the cited records.
Evidence, real UI captures only:

- Invocation trace: [`gallery/05-mcp-invocation-trace.png`](gallery/05-mcp-invocation-trace.png)
- Rovo Studio Tools listing (all 3 RepeatFault tools): [`mcp-studio-tools.png`](mcp-studio-tools.png)
- The cited answer itself: [`rovo-answer-2026-12-22.png`](rovo-answer-2026-12-22.png)

**Precise limit:** the trace is Atlassian UI (Debug response), not raw MCP
JSON-RPC wire capture — we do not claim wire-protocol capture. It proves all
three tools were actually invoked in Atlassian during a live answer; it does
not show MCP `tools/list` / `tools/call` framing.

## MCP contract — the three tools

All three tools are read-only (`actionVerb: GET` in
[`manifest.yml`](../manifest.yml)), take one required input, and share
one error behavior. Distinct descriptions in the manifest tell a model
when to call each.

| Tool | Input | Returns | Citation guarantee | Error behavior |
|---|---|---|---|---|
| `get-machine-memory` | `machineCode` (string, required, e.g. `PRESS-03`) | Machine record, relapse verdict, occurrence count, hold-days, repeat cost (USD, modeled), cited fault history, overdue permanent fixes, expert ranking with departed flags | Every history entry carries its Jira issue key, date, summary and resolution; experts carry per-ticket evidence keys | Unknown machine → `{ error: "Unknown machine <code>. Known: …" }`, no invented memory |
| `get-fault-pattern` | `machineCode` (string, required) | Fault record (code, root cause, interim/permanent fix), relapse + collapsing flags, repeat score, hold-days, last fix, cited runbook checks, similar tickets with match score/band/shared terms, plus an instruction to cite keys and never invent steps | Checks come only from the cited runbook section; similar tickets carry issue keys and the shared terms that matched | Same unknown-machine error; no pattern is reported as no pattern, never filled in |
| `find-expert` | `machineCode` (string, required) | Experts ranked by cited repair evidence: name, score, recommended flag, departed/on-shift flags, evidence tickets | Every ranking is backed by the issue keys that person actually resolved | Same unknown-machine error; departed experts are flagged, never recommended |

## Fault Historian transcript (live, 2026-12-22)

Excerpt from the live answer on the Forge demo site
(`one-atlas-x1d4g.atlassian.net`), screenshot:
[`rovo-answer-2026-12-22.png`](rovo-answer-2026-12-22.png). The Debug
response trace for this same answer is the invocation evidence above.

> **Q:** Why does PRESS-03 keep losing clamp pressure?
>
> **Fault Historian (excerpt):** Root cause is varnish/sludge clogging
> proportional valve PV-210 because offline filtration (PM-217) was
> deferred. Cited history: RM-344 (June 2026), RM-612 (Sept 2026),
> RM-871 (Nov 2026). Required checks per §4.2 Hydraulic Runbook include
> oil temperature <55 °C at TT-12, ISO 4406 18/16/13 oil sample, PV-210
> dither signal, replace FE-118 (stores crib B, bin 14), verify 180 bar
> ±5 over 10 cycles. Expert: Priya Nair (handled RM-871); Dana Kovač
> has departed.

**Unknown-machine refusal (handler-level, not a live capture):** all
three tools return `Unknown machine NOPE-99. Known: PRESS-03, …` for an
unknown code — asserted in `test/actions.test.mjs` ("unknown machine is
cited-or-silent on all three tools") and in `scripts/mcp-proof.mjs`.
The agent prompt instructs Fault Historian to say so plainly rather
than invent a machine.

## Local handler invocation proof (reproducible)

**Honest label:** local invocation of the exact action handlers deployed in
[`src/index.js`](../src/index.js) — the same `getMachineMemory`,
`getFaultPattern`, and `findExpert` functions [`manifest.yml`](../manifest.yml)
wires to the Fault Historian `rovo:agent` actions and the `rovo:mcp` tools —
run against the seeded demo plant with `@forge/*` stubbed locally
([`scripts/forge-loader.mjs`](../scripts/forge-loader.mjs)).

This local run is not itself an in-Atlassian capture — that evidence is the
2026-12-22 Debug response trace above. This capture proves the handler code
returns the cited answers below, reproducibly:

```
node scripts/mcp-proof.mjs
```

Assertions in the script: occurrence 4, hold-days [101, 72, 22], repeat cost
$46,800, relapse + collapsing true, last fix RM-871, ≥5 cited runbook checks,
Priya Nair recommended, Dana Kovač departed and not recommended, unknown
machine returns a plain error listing known machines (cited-or-silent).

Captured output (seed dates are relative, so timestamps move; every number
above is asserted on each run):

```json
[
  {
    "tool": "get-machine-memory",
    "input": {
      "machineCode": "PRESS-03"
    },
    "output": {
      "machine": {
        "code": "PRESS-03",
        "name": "Apex H-200 hydraulic press (200 t)",
        "line": "Line 2 · Stamping",
        "criticality": 1,
        "costPerHourUsd": 4800,
        "assetType": "press"
      },
      "verdict": "This is a relapse, not a new fault. The last 3 fixes held 101 → 72 → 22 days.",
      "occurrence": 4,
      "holdDays": [
        101,
        72,
        22
      ],
      "repeatCostUsd": 46800,
      "history": [
        {
          "issueKey": "RM-344",
          "occurredAt": "2026-06-10T12:48:21.659Z",
          "summary": "PRESS-03 clamp pressure drop mid-cycle",
          "resolution": "Flushed PV-210, replaced return filter FE-118, reset clamp pressure to 180 bar"
        },
        {
          "issueKey": "RM-612",
          "occurredAt": "2026-09-19T12:48:21.659Z",
          "summary": "PRESS-03 clamp pressure drift again, slow cycle",
          "resolution": "Flushed PV-210, replaced filter FE-118. Oil dark, varnish smell. Recommend offline filtration"
        },
        {
          "issueKey": "RM-871",
          "occurredAt": "2026-11-30T12:48:21.659Z",
          "summary": "PRESS-03 clamp pressure losing, parts flashing",
          "resolution": "Flushed PV-210, replaced return filter FE-118, reset to 180 bar. Temporary only. Filtration upgrade required — raised PM-217"
        }
      ],
      "overdue": [
        {
          "id": "pm217",
          "issueKey": "PM-217",
          "componentId": "PRESS-03",
          "failureMode": "F-104",
          "title": "Install kidney-loop filtration — permanent fix for F-104",
          "dueDate": "2026-12-06T12:48:21.659Z",
          "status": "open",
          "ownerName": "Elena Ruiz",
          "estimatedCostUsd": 6500,
          "createdFromIssue": "RM-871",
          "overdueDays": 16,
          "priority": 0.716,
          "band": "P1"
        }
      ],
      "experts": [
        {
          "name": "Dana Kovač",
          "score": 92,
          "departed": true,
          "evidence": [
            {
              "issueKey": "RM-344",
              "score": 0.9,
              "occurredAt": "2026-06-10T12:48:21.659Z"
            },
            {
              "issueKey": "RM-612",
              "score": 0.88,
              "occurredAt": "2026-09-19T12:48:21.659Z"
            }
          ]
        },
        {
          "name": "Priya Nair",
          "score": 61,
          "departed": false,
          "evidence": [
            {
              "issueKey": "RM-871",
              "score": 0.9,
              "occurredAt": "2026-11-30T12:48:21.659Z"
            }
          ]
        }
      ]
    }
  },
  {
    "tool": "get-fault-pattern",
    "input": {
      "machineCode": "PRESS-03"
    },
    "output": {
      "machine": "PRESS-03",
      "fault": {
        "code": "F-104",
        "machineCode": "PRESS-03",
        "title": "Clamp pressure drift",
        "status": "active",
        "rootCause": "Varnish on proportional valve PV-210 from oil contamination.",
        "interimFix": "Flush PV-210, replace return filter FE-118, reset to 180 bar.",
        "permanentFix": "Kidney-loop filtration + quarterly oil analysis (PM-217).",
        "runbook": {
          "title": "PRESS-03 Hydraulic Runbook",
          "section": "§4.2 Pressure drift response"
        },
        "checks": [
          "Verify oil temperature < 55 °C at gauge TT-12",
          "Draw oil sample — ISO 4406 cleanliness target 18/16/13",
          "Inspect PV-210 dither signal on controller diagnostics",
          "Replace return-line filter element FE-118 (stores crib B, bin 14)",
          "Verify clamp pressure 180 bar ± 5 over 10 test cycles"
        ]
      },
      "relapse": true,
      "repeatScore": 0.597,
      "holdDays": [
        101,
        72,
        22
      ],
      "collapsing": true,
      "verdict": "This is a relapse, not a new fault. The last 3 fixes held 101 → 72 → 22 days.",
      "lastFix": {
        "issueKey": "RM-871",
        "occurredAt": "2026-11-30T12:48:21.664Z",
        "summary": "PRESS-03 clamp pressure losing, parts flashing",
        "resolution": "Flushed PV-210, replaced return filter FE-118, reset to 180 bar. Temporary only. Filtration upgrade required — raised PM-217"
      },
      "checks": [
        "Verify oil temperature < 55 °C at gauge TT-12",
        "Draw oil sample — ISO 4406 cleanliness target 18/16/13",
        "Inspect PV-210 dither signal on controller diagnostics",
        "Replace return-line filter element FE-118 (stores crib B, bin 14)",
        "Verify clamp pressure 180 bar ± 5 over 10 test cycles"
      ],
      "runbook": {
        "title": "PRESS-03 Hydraulic Runbook",
        "section": "§4.2 Pressure drift response"
      },
      "similar": [
        {
          "issueKey": "RM-344",
          "occurredAt": "2026-06-10T12:48:21.664Z",
          "summary": "PRESS-03 clamp pressure drop mid-cycle",
          "resolution": "Flushed PV-210, replaced return filter FE-118, reset clamp pressure to 180 bar",
          "score": 0.9,
          "band": "HIGH",
          "sharedTerms": [
            "mid",
            "cycle",
            "pres",
            "03",
            "clamp"
          ]
        },
        {
          "issueKey": "RM-871",
          "occurredAt": "2026-11-30T12:48:21.664Z",
          "summary": "PRESS-03 clamp pressure losing, parts flashing",
          "resolution": "Flushed PV-210, replaced return filter FE-118, reset to 180 bar. Temporary only. Filtration upgrade required — raised PM-217",
          "score": 0.9,
          "band": "HIGH",
          "sharedTerms": [
            "pres",
            "03",
            "clamp",
            "pressure"
          ]
        },
        {
          "issueKey": "RM-612",
          "occurredAt": "2026-09-19T12:48:21.664Z",
          "summary": "PRESS-03 clamp pressure drift again, slow cycle",
          "resolution": "Flushed PV-210, replaced filter FE-118. Oil dark, varnish smell. Recommend offline filtration",
          "score": 0.88,
          "band": "HIGH",
          "sharedTerms": [
            "cycle",
            "pres",
            "03",
            "clamp",
            "pressure"
          ]
        }
      ],
      "instruction": "Cite issue keys. Never invent repair steps beyond the cited checks."
    }
  },
  {
    "tool": "find-expert",
    "input": {
      "machineCode": "PRESS-03"
    },
    "output": {
      "machine": "PRESS-03",
      "experts": [
        {
          "name": "Dana Kovač",
          "score": 92,
          "recommended": false,
          "departed": true,
          "onShift": false,
          "evidence": [
            {
              "issueKey": "RM-344",
              "score": 0.9,
              "occurredAt": "2026-06-10T12:48:21.666Z"
            },
            {
              "issueKey": "RM-612",
              "score": 0.88,
              "occurredAt": "2026-09-19T12:48:21.666Z"
            }
          ]
        },
        {
          "name": "Priya Nair",
          "score": 61,
          "recommended": true,
          "departed": false,
          "onShift": true,
          "evidence": [
            {
              "issueKey": "RM-871",
              "score": 0.9,
              "occurredAt": "2026-11-30T12:48:21.666Z"
            }
          ]
        }
      ]
    }
  },
  {
    "tool": "get-machine-memory (unknown machine)",
    "input": {
      "machineCode": "NOPE-99"
    },
    "output": {
      "error": "Unknown machine NOPE-99. Known: PRESS-03, CNC-01, CONV-07, ROBOT-05, OVEN-02"
    }
  }
]
```
