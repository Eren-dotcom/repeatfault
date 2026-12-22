# MCP / action invocation proof

**Honest label:** local invocation of the exact action handlers deployed in
[`src/index.js`](../src/index.js) — the same `getMachineMemory`,
`getFaultPattern`, and `findExpert` functions [`manifest.yml`](../manifest.yml)
wires to the Fault Historian `rovo:agent` actions and the `rovo:mcp` tools —
run against the seeded demo plant with `@forge/*` stubbed locally
([`scripts/forge-loader.mjs`](../scripts/forge-loader.mjs)).

This is **not** a capture of an in-Atlassian MCP invocation. In Atlassian, the
three tools are enabled/listed in Rovo Studio and the Fault Historian agent
was live-verified answering with citations on the Forge demo site. This
capture proves the handler code returns the cited answers below, reproducibly:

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
