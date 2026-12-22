<!-- Paste-ready Devpost story, proof numbers finalized 2026-12-22. Everything below the comment is the story. -->

# RepeatFault

**Your plant already fixed this. RepeatFault remembers.**

> **The 30-second verdict**
>
> - **Problem:** A breakdown ticket looks new even when the fault is not. The history that proves the last fix failed sits scattered across old Jira tickets, and nobody assembles it at 6:40 AM with the line down.
> - **What RepeatFault does:** It puts the machine's memory on the ticket: occurrence count, collapsing fix hold-time, repeat downtime cost with its formula, the last fix that worked, cited runbook checks, ranked experts with departed-expert warnings, and overdue permanent fixes.
> - **The demo verdict:** PRESS-03 is on its 4th clamp-pressure failure. The fixes held **101 → 72 → 22 days**. Repeat cost so far: **$46,800** (modeled, formula below). The expert who knew this machine retired. The **$6,500** permanent fix is **16 days overdue**. RepeatFault surfaces all of it on the ticket, cited, before anyone picks up a wrench.
> - **How:** A deterministic engine (no LLM in the critical path), cited-or-silent. One brain, three doors: Jira issue panel, Plant Memory dashboard, Fault Historian Rovo agent, plus the same three actions as Atlassian MCP tools.
> - **Proof:** 27/27 tests pass (engine + exact deployed action handlers, incl. Apply-last-fix duplicate guard) · labelled-pair eval precision/recall 1.00 on the seed corpus; extended 25-event corpus recall 1.00 and HIGH-band precision 1.00, with the MEDIUM-band hard-negative limit published in EVAL.md · local invocation proof of the exact deployed handlers with captured JSON in/out (docs/MCP-PROOF.md), plus an in-Atlassian Rovo agent tool-invocation trace captured 2026-12-22 showing all 3 tools invoked live (Debug response, gallery image 5) · Demo video (2:12): https://youtu.be/JYwpajA2Ois · Repo: https://github.com/Eren-dotcom/repeatfault

## Inspiration

At 6:40 AM a press stops. The ticket is new; the fault is not.

PRESS-03, a 200-ton hydraulic press, has lost clamp pressure for the fourth time. The first fix held 101 days. The second held 72. The third held 22. Each repair worked for less time than the one before it, which means the plant is not fixing the fault, it is renting time from it. The senior technician who fixed it twice retired in October. The permanent fix, kidney-loop filtration (PM-217), was raised after the third failure and is now 16 days overdue. Repeat downtime cost so far: $46,800.

Every one of those facts was already in Jira. Nobody had put them on the ticket the technician actually opens.

Most maintenance tools answer "has this happened before?" RepeatFault answers the harder question: **did the last fix actually work?** That is relapse detection, and it changes the decision on the ticket from "repeat the flush that held 22 days" to "approve the $6,500 fix that ends this."

## What it does

**Machine Memory panel** (`jira:issuePanel`) on every breakdown ticket:

- Relapse verdict in plain words: "This is a relapse, not a new fault. The last 3 fixes held 101 → 72 → 22 days."
- Occurrence count, hold-time timeline, and a collapsing-hold flag when each fix lasts less time than the last.
- Repeat cost with the formula printed next to it, plus a live downtime ticker on the open ticket ($80/minute at PRESS-03's configured rate).
- The last fix that worked, cited to its ticket, and runbook checks cited to their section (PRESS-03 Hydraulic Runbook §4.2).
- Ranked experts scored from the tickets they actually resolved, with a departed warning: Dana Kovač fixed PRESS-03 twice and retired Oct 31, so the panel recommends Priya Nair, who fixed it last and is on shift.
- Overdue permanent fixes with priority banding: PM-217, 16 days overdue, P1.
- **Apply last fix** posts the cited checklist as a ticket comment, duplicate-guarded, so the technician starts from the proven checks instead of a blank comment box.
- Why-this-match explainability: the score contributions (component, asset type, failure mode, labels, text) sum exactly to the raw score, so a technician can audit every point.

**Plant Memory dashboard** (`jira:globalPage`) ranks every machine by repeat-fault risk and booked downtime cost, so a reliability lead sees where the next relapse is forming, not just where the last one landed. It also carries the one-click demo seed and the JQL import of real machine-labelled tickets.

**Fault Historian** (`rovo:agent`) answers maintenance questions ("Why does PRESS-03 keep losing clamp pressure?", "Who knows PRESS-03 best?", "Which permanent fixes are overdue?") only from the cited actions. It leads with the relapse verdict and never invents repair steps beyond the cited checks.

**MCP tools** (`rovo:mcp`) expose the same three actions, `get-machine-memory`, `get-fault-pattern`, and `find-expert`, as Atlassian MCP tools with a `skill.md`, so other agents get the same cited answer the panel shows.

Cited-or-silent throughout: an unknown machine gets a plain "no pattern", a first occurrence is logged as a first occurrence and not flagged, and every claim links to its source ticket or runbook.

## Impact

All dollar figures in this section are **modeled from the seeded demo plant**, with the formula shown for each number. We use no external industry statistics. A plant replaces the configured rate with its own and the arithmetic is identical.

### The PRESS-03 arithmetic

PRESS-03's configured downtime rate is **$4,800/hour** ($4,800 ÷ 60 = **$80/minute**). Its three prior clamp-pressure failures:

| Occurrence | Ticket | Downtime | Cost (hours × $4,800) |
|---|---|---|---|
| 1st | RM-344 | 3.5 h | $16,800 |
| 2nd | RM-612 | 2.0 h | $9,600 |
| 3rd | RM-871 | 4.25 h | $20,400 |
| **Repeat cost so far** | | **9.75 h** | **$46,800** |

The open 4th occurrence started 45 minutes ago in the seed, so the ticker already reads 45 × $80 = **$3,600** and climbs $80 every minute the press stays down. That ticker is the point: an overdue permanent fix stops being a date on a backlog and becomes money leaving at a visible rate.

### The permanent-fix decision, priced

- **Expected cost of the next failure (modeled):** mean prior downtime = 9.75 h ÷ 3 = 3.25 h, so 3.25 × $4,800 = **$15,600**. This is a mean of three events, not a prediction; the honest reading is "one more failure costs roughly fifteen thousand dollars at this rate."
- **Permanent fix:** PM-217 kidney-loop filtration, **$6,500**.
- **Payback:** $6,500 ÷ $4,800/hour = 1.35 hours, about **81 minutes of avoided downtime**. The fix costs 42% of one average failure ($6,500 ÷ $15,600). Preventing a single average recurrence returns **2.4×** the fix cost ($15,600 ÷ $6,500).
- **Cost of waiting so far:** repeat cost already booked is **7.2×** the fix ($46,800 ÷ $6,500). Occurrences 2 and 3 alone cost (2.0 + 4.25) × $4,800 = $30,000; a fix that had prevented both would have netted $30,000 − $6,500 = $23,500. That is a modeled counterfactual: it assumes the filtration fix works, which the seed illustrates on CONV-07 (below) but does not prove for PRESS-03.
- **Hold-time collapse is the early warning:** 101 → 72 → 22 days means the interim flush is buying less time each cycle. The decision window is closing while the overdue counter runs. RepeatFault flags the collapse on the ticket where the approval decision gets made.

The same pattern holds plant-wide in the seed. Total booked downtime across the five seeded machines is $60,425. The two repeat fault modes account for $46,800 (PRESS-03) + $8,550 (CONV-07: 4.5 h × $1,900/hour) = $55,350, which is **92% of all booked downtime cost** ($55,350 ÷ $60,425). In this plant, downtime cost is repeat-fault cost. CONV-07 also shows the other ending: its $4,200 permanent fix (PM-198 tensioner upgrade) was completed, and the seed shows no recurrence since. The dashboard ranks machines exactly so a lead can spend the next fix budget where this arithmetic is worst.

### Who it is for

The maintenance or reliability lead at a plant that already runs breakdown work in Jira: the person who approves permanent fixes, assigns technicians, and gets asked why the same machine stopped again. The technician on shift is the second user; the panel is built for the ticket they open, with the checklist, the expert who is actually still employed, and the checks cited to the runbook. The lead gets the Plant Memory ranking and the priced overdue list; the technician gets a head start instead of a blank ticket.

### Adoption path

1. **Install** from the judge installation link (or the Marketplace listing later). Minimal scopes: `read:jira-work`, `write:jira-work`, `storage:app`. No external egress; data stays on Atlassian.
2. **Seed** with one click on Plant Memory: "Load demo plant" is zero-config and idempotent, safe to click twice on a fresh site, and can create real tickets under a project key you enter. A judge or a plant lead sees the full PRESS-03 story in under a minute.
3. **Import real history:** "Import plant history" reads your actual machine-labelled tickets (for example `machine-PRESS-03`) via JQL and builds the same memory from your plant's own record. No data migration, no new system of record: Jira stays the source, RepeatFault reads it.

### Why Jira-native beats a CMMS rip-out

A CMMS replacement asks a plant to migrate asset history, retrain technicians, and run two systems during the switch, all to get analytics on data that, in a Jira plant, already lives in Jira. RepeatFault skips that trade. The tickets, labels, resolvers, and comments are already there; the missing piece was never storage, it was assembly at the moment of failure. Installing a Forge app takes minutes, the panel appears on the ticket technicians already open, and the Rovo agent and MCP tools answer from the same cited actions. For plants whose history genuinely lives outside Jira, CMMS import is on the roadmap (see What's next); for plants already in Jira, a rip-out buys risk and delays the first useful verdict by months.

## Innovation: how RepeatFault differs

| Approach | What it gives you | What it misses | RepeatFault's difference |
|---|---|---|---|
| Jira search / JQL | Matching tickets, if you know the right query and read every result yourself | No verdict, no hold-time, no cost, no ranking; the assembly work lands on the busiest person at the worst moment | The assembly is done before the ticket is opened: verdict, hold-time chain, priced repeat cost, cited checks, on the ticket |
| Generic Rovo chat | Fluent answers over whatever context it can reach | Can invent repair steps; no guaranteed citations; same question can draw different answers | Cited-or-silent by construction: the agent must call the actions, cite issue keys for every claim, and say "no pattern" when there is none |
| CMMS | Asset records, PM schedules, work-order history in its own system | Requires migration and a second system of record; relapse analysis still depends on someone building the report | Jira-native: reads the history where it already lives, no migration, verdict on the working ticket |
| Recurrence counters | "This fault happened 4 times" | A count cannot tell a stable annual fault from a fix that is failing faster each time; no cost, no expert, no overdue fix | Relapse detection: hold-time collapse (101 → 72 → 22), recency-weighted repeat score, priced consequences, and the overdue permanent fix attached |

Four design choices carry the difference:

- **Relapse, not recurrence.** A prior counts toward the pattern only if it is resolved, on the same component, scores at or above the medium band, and occurred within 365 days. A relapse verdict needs at least two such priors and a recency-decayed repeat score at or above 0.55. Hold-time collapse is flagged when the latest fix held less than 60% as long as the one before. A first occurrence and a stable, well-separated repeat do not get flagged; the red-herring case is in the test suite.
- **Cited-or-silent.** Every claim carries its ticket key or runbook section. Unknown machine, no pattern, no runbook: the app says so plainly instead of filling the gap. In maintenance, a confident invented step is worse than no answer.
- **Explainability that sums exactly.** The match score is five weighted contributions (component 0.30, text 0.25, asset type 0.20, failure mode 0.15, labels 0.10) that add up to the raw score with no rounding gap. When the component does not match, the displayed score is capped and labelled ANALOGOUS, so a similar fault on a different machine can never masquerade as a relapse on this one.
- **Deterministic, no LLM in the critical path.** Field-weighted TF-IDF over summary, description, and resolution, plus structured component/asset/failure-mode/label matching, computed by a ~160-line pure-function engine. Same tickets in, same verdict out, every time, on every surface. The LLM in Rovo only narrates what the actions return.
- **One brain, three doors.** Panel, dashboard, Rovo agent, and MCP tools all call the same three actions (`get-machine-memory`, `get-fault-pattern`, `find-expert`), so the answer cannot drift between surfaces.

## How we built it

Atlassian Forge, end to end: `jira:issuePanel` and `jira:globalPage` Custom UI, `rovo:agent` (Fault Historian), `rovo:mcp` tools, three shared actions, Forge KVS storage. The engine (`src/engine.mjs`) is pure functions with an injected clock, which is what makes the seed story identical whenever a judge loads it: seed dates are relative, so PRESS-03 always shows 101 → 72 → 22 days and PM-217 always sits 16 days overdue.

Scoring details, because judges should be able to check them: text similarity is TF-IDF cosine per field (summary 0.40, description 0.35, resolution 0.25); structured signals carry the rest of the weight; bands are HIGH ≥ 0.70, MEDIUM ≥ 0.52, LOW ≥ 0.38. Expert ranking decays evidence with age and never recommends a departed expert. Overdue priority blends overdue days, repeat score, machine criticality, and fix cost into a P1/P2/P3 band. Minimal scopes (`read:jira-work`, `write:jira-work` for the seed and the Apply-last-fix comment, `storage:app`), no external egress, Runs on Atlassian.

## Judge path (5 steps, about 2 minutes)

1. **Install** RepeatFault via the judge installation link on this submission.
2. **Seed:** open **Apps → RepeatFault Plant Memory** and click **Load demo plant**. Zero-config and idempotent; enter a project key if you want real tickets created. (Or click **Import plant history** to run it on your own machine-labelled tickets via JQL.)
3. **Open the PRESS-03 ticket** labelled `machine-PRESS-03`. The Machine Memory panel shows the relapse verdict, 101 → 72 → 22 day hold-times, $46,800 repeat cost with formula, the retired-expert warning with Priya Nair recommended, PM-217 overdue at P1, and the downtime ticker counting at $80/minute.
4. **Click Apply last fix.** A cited checklist comment posts to the ticket. Click it again: the duplicate guard stops a second copy.
5. **Ask Fault Historian** (Rovo, Standard+ sites): "Why does PRESS-03 keep losing clamp pressure?" The answer leads with the relapse verdict and cites the tickets. On a Free site, steps 1 to 4 still work in full; only the Rovo door needs Standard+.

## Proof

| Claim | Evidence | Reproduce |
|---|---|---|
| Engine arithmetic, relapse detection, red-herring rejection, explainability sums exactly | 27/27 tests pass (engine + exact deployed action handlers, incl. Apply-last-fix duplicate guard) | `npm test` |
| Matcher separates planted fault patterns; hard-negative limit measured and published | labelled-pair eval precision/recall 1.00 on the seed corpus; extended 25-event corpus recall 1.00 and HIGH-band precision 1.00, with the MEDIUM-band hard-negative limit published in EVAL.md | `node scripts/eval.mjs` (see `EVAL.md`) |
| MCP tools are real, not manifest decoration | Tools enabled and listed in Rovo Studio; local invocation proof of the exact deployed handlers with captured JSON in/out (docs/MCP-PROOF.md); in-Atlassian Rovo agent tool-invocation trace captured 2026-12-22 — Debug response shows Get machine memory (2.25s), Get fault pattern (2.34s) and Find expert (2.20s) invoked live with inputs/outputs, Request ID `fded424b-6c2b-41a0-bce8-94bf90c0139d` (gallery image 5). Trace is Atlassian UI (Debug response), not raw MCP JSON-RPC wire capture — we do not claim wire-protocol capture | `manifest.yml` (`rovo:mcp` module), `skill.md`, `docs/gallery/05-mcp-invocation-trace.svg` |
| It runs in Atlassian, not a mockup | Gallery screenshots are real captures from the deployed Forge app; demo video (2:12) combines real in-Jira captures with a live frontend segment for Apply-last-fix | https://youtu.be/JYwpajA2Ois |
| Rovo agent answers with citations | Fault Historian live-verified on the Forge demo site; gallery screenshot shows the cited answer | Ask it about PRESS-03 (Standard+ site) |
| Seed numbers in this story are the seed numbers in the code | $46,800 repeat cost, $60,425 plant total, 101 → 72 → 22 hold-days all derive from `src/seed.mjs` and are asserted in tests | Read `src/seed.mjs`, run `npm test` |

Repo: https://github.com/Eren-dotcom/repeatfault (MIT). CI runs the tests and the eval on every push.

## Challenges we ran into

Rovo is invisible on Free Atlassian sites; it needs Standard+. Fault Historian was verified live on the Forge demo site, and the panel and dashboard were built to carry the full verdict without it, so a judge on a Free site still sees the core product. A Marketplace submission would have killed the judge installation link, so the link stays on the main app. The seed had to work zero-config and idempotently on a fresh judge site, including not counting the open demo ticket as its own prior occurrence, and relative dates had to keep the story identical no matter when a judge clicks. The subtlest bug class was trust-shaped: a similar fault on a different machine must never read as a relapse, which is why the component gate caps and relabels those matches instead of letting text similarity carry them.

## Accomplishments that we're proud of

The full loop works live on a fresh site: seed creates the plant, the panel verdict matches the hand-computed arithmetic, Apply-last-fix posts the cited checklist once and only once, Fault Historian answers with citations, the MCP tools are enabled and listed in Rovo Studio, and Atlassian's own Debug response trace shows all three tools invoked live during that answer. The explainability sums exactly, with no rounding theater. And the red herring holds: CNC-01's first ATC misload is logged as a first occurrence, not dressed up as a pattern. An app that cries relapse on every ticket would be uninstalled in a week; this one stays silent until the evidence earns the verdict.

## What we learned

Explainability that sums exactly beats a smarter black box for maintenance trust. Technicians do not need the app to be clever; they need it to show its work, cite its sources, and price the decision in front of them. The second lesson: the most persuasive number on the ticket is not the score, it is the ticker. $80 a minute, counting, turns "PM-217 is overdue" from backlog trivia into a decision with a price.

## What's next for RepeatFault

Teamwork Graph connector so machines, people, and runbooks link as first-class nodes. Confluence runbook capture so checks cite live pages instead of seeded sections. Per-machine downtime-rate configuration in the UI (rates are configured per machine in the data model today). CMMS import for plants whose history lives outside Jira. And a larger, messier evaluation corpus with real ticket text, because the current eval proves clean separation on planted patterns, not field accuracy.

## Honest limits

- **Demo numbers are modeled.** The seeded plant, its $4,800/hour PRESS-03 rate, and every dollar figure derived from them are illustrative. Formulas are shown so a plant can substitute its own rate; we claim no industry statistics and cite none.
- **The eval corpus is small and synthetic.** It proves the matcher separates planted fault patterns without false flags. It does not prove accuracy on real, messy ticket text. That needs a field corpus we do not have yet.
- **The expected next-failure cost is a mean of three events.** $15,600 is arithmetic on the seed, not a forecast. Real plants should read it as an order-of-magnitude price for one more recurrence.
- **MCP proof is bounded.** The tools are enabled and listed in Rovo Studio, the exact deployed handlers are invoked locally with captured cited output (docs/MCP-PROOF.md), and an in-Atlassian Rovo agent tool-invocation trace was captured 2026-12-22 (Debug response: all 3 tools invoked live with inputs/outputs/runtimes, gallery image 5). Trace is Atlassian UI (Debug response), not raw MCP JSON-RPC wire capture — we do not claim wire-protocol capture.
- **The demo video (2:12)** combines real in-Jira captures with a live frontend segment for Apply-last-fix. It is not presented as one continuous live recording.
- **Rovo needs a Standard+ site.** On Free sites the panel and dashboard work fully; the Fault Historian door does not appear.
- **Matching quality depends on ticket hygiene.** Component identity and machine labels carry the strongest signals. Plants with unlabelled, free-text-only tickets will get weaker matches until import labelling improves; the ANALOGOUS cap keeps those matches honest in the meantime.

RepeatFault's claim is narrow and checkable: the history to catch a failing fix is already in Jira, and putting it on the ticket, cited and priced, changes the decision. Install it, load the demo plant, open PRESS-03, and check the arithmetic yourself.
