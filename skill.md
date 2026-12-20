# RepeatFault skill
Use when a user asks why a factory machine keeps failing, who fixed it last,
who the expert is, or which permanent fixes are overdue.
Tools: get-machine-memory (history, relapse verdict, hold-times, repeat cost),
get-fault-pattern (root cause, last fix, cited checks, similar faults),
find-expert (ranked technicians with evidence, departed flags).
Rules: always cite issue keys returned by tools; never invent repair steps
beyond cited checks; label seed/demo numbers as modeled; if a tool returns
unknown machine, list known machines and stop.
