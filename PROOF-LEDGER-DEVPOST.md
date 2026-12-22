<!-- Paste-ready block for the Devpost story, directly after the
     30-second verdict box. Not yet pasted. Everything below is the block. -->

## Proof ledger — what is proven, and what is not

| Claim | Status | Evidence | Not proven |
|---|---|---|---|
| Machine Memory panel + Plant Memory dashboard work in Jira | Live-verified on a fresh site | Seed → PRESS-03 relapse verdict → Apply-last-fix checklist posted once (duplicate-guarded); real screenshots in gallery | Behaviour on a real plant's messy, unlabelled tickets |
| Fault Historian Rovo agent answers with citations | Live-verified, 2 Q&As on the Forge demo site | Cited relapse answer in gallery | Rovo needs a Standard+ site; on Free sites panel + dashboard carry the full verdict |
| MCP tools (`get-machine-memory`, `get-fault-pattern`, `find-expert`) | Manifest + Rovo Studio listing + local invocation proof | `rovo:mcp` in manifest.yml; tools enabled/listed in Studio; exact deployed handlers invoked locally with captured JSON in/out (`docs/MCP-PROOF.md`) | No captured in-Atlassian MCP invocation — we do not claim one |
| Matcher quality | Synthetic corpora only | Seed precision/recall 1.00; extended 25-event corpus recall 1.00, HIGH-band precision 1.00, MEDIUM-band precision 0.61 on same-machine/different-fault hard negatives (EVAL.md) | Field accuracy. Threshold fix for the MEDIUM-band leak is identified and queued, not deployed |
| Impact ($46,800, 92%, 2.4× payback) | Modeled from the seeded plant, formulas shown | Arithmetic in the Impact section; swap in your own downtime rate | No pilot plant, no measured savings. Field protocol: FIELD-VALIDATION-KIT.md in the repo |
| History import | Demo-grade bridge, limits stated | JQL import of machine-labelled tickets | Hardcoded to the 5 seeded machine labels, max 100 tickets, first fault mode per machine, no resolution/downtime capture; classification improvement queued, not deployed |
| Demo video (2:12) | Edited, real captures | Real in-Jira captures + live frontend segment for Apply-last-fix | Not one continuous live recording |
