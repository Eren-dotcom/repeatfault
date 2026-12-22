# Decision packet — from relapse verdict to approval request

RepeatFault's verdict is only useful if it survives the trip from the
breakdown ticket to whoever approves the permanent fix. This is that
trip, in five lines a reliability lead can paste into a CAPEX request,
a maintenance budget note, or the permanent-fix ticket itself.

## Filled example (seeded demo plant, modeled numbers)

> **PRESS-03 (Apex H-200 hydraulic press), fault F-104 clamp-pressure drift — 4th occurrence.**
> Previous fixes held 101 → 72 → 22 days: each repair is working for less
> time than the one before, so this is a relapse, not a new fault.
> Repeat cost so far: **$46,800** modeled (3.5h + 2h + 4.25h downtime ×
> $4,800/hr configured rate; mean recurrence $15,600).
> Permanent fix PM-217 (kidney-loop filtration): **$6,500**, 16 days
> overdue — it pays back in ~81 minutes of avoided downtime, and one
> prevented mean recurrence returns 2.4× its cost. Waiting has already
> cost 7.2× the fix.
> Evidence: RM-344, RM-612, RM-871 (cited in the Machine Memory panel);
> expert who handled the last fix: Priya Nair. Original expert Dana
> Kovač has departed — do not assign.

## Blank template (your plant)

> **<MACHINE> (<asset>), fault <CODE> <title> — <N>th occurrence.**
> Previous fixes held <d1> → <d2> → <d3> days: <collapsing / stable>, so
> this is <a relapse / a recurrence>, not a new fault.
> Repeat cost so far: **$<total>** (<h1>h + <h2>h + … downtime ×
> $<rate>/hr configured rate; mean recurrence $<mean>).
> Permanent fix <TICKET> (<title>): **$<cost>**, <days> days overdue —
> payback ~<minutes> minutes of avoided downtime; one prevented mean
> recurrence returns <ratio>× its cost.
> Evidence: <issue keys cited by the panel>; expert: <name>
> (<departed / on-shift warning if any>).

## Honest limits

Every dollar above is modeled from a configured downtime rate, not
measured savings — swap in your plant's rate and the arithmetic still
holds. The demo numbers come from the seeded plant; no pilot has run.
Field protocol: [FIELD-VALIDATION-KIT.md](FIELD-VALIDATION-KIT.md).
