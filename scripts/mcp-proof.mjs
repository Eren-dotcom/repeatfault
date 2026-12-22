// MCP/action invocation proof.
//
// What this is: a local invocation of the EXACT action handlers deployed in
// src/index.js (getMachineMemory, getFaultPattern, findExpert — the same
// functions manifest.yml wires to rovo:agent actions and rovo:mcp tools),
// run against the seeded demo plant with @forge/* stubbed locally.
//
// What this is NOT: a capture of an in-Atlassian MCP/Rovo invocation. The
// tools are enabled/listed in Rovo Studio and the Fault Historian agent was
// live-verified on the Forge demo site; this script proves the handler code
// itself returns the cited answers below, reproducibly, from a fresh clone.
//
// Run: node scripts/mcp-proof.mjs           (asserts + prints JSON)
//      node scripts/mcp-proof.mjs --write   (also refreshes docs/MCP-PROOF.md)
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

register('./forge-loader.mjs', import.meta.url);
const { getMachineMemory, getFaultPattern, findExpert } = await import('../src/index.js');

const calls = [
  ['get-machine-memory', getMachineMemory, { machineCode: 'PRESS-03' }],
  ['get-fault-pattern', getFaultPattern, { machineCode: 'PRESS-03' }],
  ['find-expert', findExpert, { machineCode: 'PRESS-03' }],
  ['get-machine-memory (unknown machine)', getMachineMemory, { machineCode: 'NOPE-99' }],
];
const results = [];
for (const [tool, fn, input] of calls) results.push({ tool, input, output: await fn(input) });

const [memory, pattern, expert, unknown] = results.map(r => r.output);
assert.equal(memory.occurrence, 4);
assert.deepEqual(memory.holdDays, [101, 72, 22]);
assert.equal(memory.repeatCostUsd, 46800);
assert.equal(memory.history.length, 3);
assert.equal(pattern.relapse, true);
assert.equal(pattern.collapsing, true);
assert.equal(pattern.lastFix.issueKey, 'RM-871');
assert.ok(pattern.checks.length >= 5 && pattern.runbook.section.includes('4.2'));
assert.ok(expert.experts.some(e => e.name === 'Priya Nair' && e.recommended));
assert.ok(expert.experts.some(e => e.name === 'Dana Kovač' && e.departed && !e.recommended));
assert.match(unknown.error, /Unknown machine NOPE-99\. Known: PRESS-03/);

const out = JSON.stringify(results, null, 2);
console.log(out);
console.error('\nMCP-PROOF OK: 3 tools invoked on PRESS-03 + unknown-machine cited-or-silent, all assertions pass.');

if (process.argv.includes('--write')) {
  const md = `# MCP / action invocation proof

**Honest label:** local invocation of the exact action handlers deployed in
[\`src/index.js\`](../src/index.js) — the same \`getMachineMemory\`,
\`getFaultPattern\`, and \`findExpert\` functions [\`manifest.yml\`](../manifest.yml)
wires to the Fault Historian \`rovo:agent\` actions and the \`rovo:mcp\` tools —
run against the seeded demo plant with \`@forge/*\` stubbed locally
([\`scripts/forge-loader.mjs\`](../scripts/forge-loader.mjs)).

This is **not** a capture of an in-Atlassian MCP invocation. In Atlassian, the
three tools are enabled/listed in Rovo Studio and the Fault Historian agent
was live-verified answering with citations on the Forge demo site. This
capture proves the handler code returns the cited answers below, reproducibly:

\`\`\`
node scripts/mcp-proof.mjs
\`\`\`

Assertions in the script: occurrence 4, hold-days [101, 72, 22], repeat cost
$46,800, relapse + collapsing true, last fix RM-871, ≥5 cited runbook checks,
Priya Nair recommended, Dana Kovač departed and not recommended, unknown
machine returns a plain error listing known machines (cited-or-silent).

Captured output (seed dates are relative, so timestamps move; every number
above is asserted on each run):

\`\`\`json
${out}
\`\`\`
`;
  writeFileSync(new URL('../docs/MCP-PROOF.md', import.meta.url), md);
  console.error('Wrote docs/MCP-PROOF.md');
}
