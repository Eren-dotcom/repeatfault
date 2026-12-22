// Handler-level tests: invoke the exact deployed functions in src/index.js
// (Rovo agent actions / MCP tools + resolvers) with @forge/* stubbed locally.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('../scripts/forge-loader.mjs', import.meta.url);
const { getMachineMemory, getFaultPattern, findExpert } = await import('../src/index.js');
const defs = globalThis.__repeatfaultDefs;

test('get-machine-memory PRESS-03: relapse verdict with cited history', async () => {
  const r = await getMachineMemory({ machineCode: 'PRESS-03' });
  assert.equal(r.occurrence, 4);
  assert.deepEqual(r.holdDays, [101, 72, 22]);
  assert.equal(r.repeatCostUsd, 46800);
  assert.deepEqual(r.history.map(h => h.issueKey), ['RM-344', 'RM-612', 'RM-871']);
  assert.equal(r.overdue[0].issueKey, 'PM-217');
  assert.equal(r.overdue[0].band, 'P1');
});

test('get-fault-pattern PRESS-03: relapse, collapsing, cited checks', async () => {
  const r = await getFaultPattern({ machineCode: 'PRESS-03' });
  assert.equal(r.relapse, true);
  assert.equal(r.collapsing, true);
  assert.equal(r.lastFix.issueKey, 'RM-871');
  assert.ok(r.checks.length >= 5);
  assert.match(r.instruction, /Cite issue keys/);
  assert.ok(r.similar.every(s => s.issueKey && s.band));
});

test('find-expert: departed expert flagged, on-shift expert recommended', async () => {
  const r = await findExpert({ machineCode: 'PRESS-03' });
  const dana = r.experts.find(e => e.name === 'Dana Kovač');
  const priya = r.experts.find(e => e.name === 'Priya Nair');
  assert.equal(dana.departed, true);
  assert.equal(dana.recommended, false);
  assert.equal(priya.recommended, true);
  assert.ok(priya.evidence.length >= 1);
});

test('unknown machine is cited-or-silent on all three tools', async () => {
  for (const fn of [getMachineMemory, getFaultPattern, findExpert]) {
    const r = await fn({ machineCode: 'NOPE-99' });
    assert.match(r.error, /Unknown machine NOPE-99\. Known: PRESS-03/);
  }
});

test('machine code lookup is case-insensitive', async () => {
  const r = await getFaultPattern({ machineCode: 'press-03' });
  assert.equal(r.machine, 'PRESS-03');
  assert.equal(r.relapse, true);
});

test('seedDemo loads corpus with assertions ok (no Jira project)', async () => {
  globalThis.__jiraHandler = null;
  const r = await defs.seedDemo({ payload: {} });
  assert.equal(r.ok, true);
  assert.equal(r.assertions.pressPriorCost, 46800);
});

test('applyLastFix duplicate guard: existing checklist is not re-posted', async () => {
  let posts = 0;
  globalThis.__jiraHandler = async (path, opts) => {
    if (path.includes('/comment') && (!opts || opts.method !== 'POST')) {
      return { ok: true, status: 200, json: async () => ({ comments: [
        { body: { type: 'doc', content: [{ type: 'paragraph', content: [
          { type: 'text', text: 'RepeatFault — apply last fix (F-104 on PRESS-03)' }] }] } },
      ] }) };
    }
    if (opts?.method === 'POST') posts++;
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const r = await defs.applyLastFix({ context: { extension: { issue: { key: 'RM-1042' } } }, payload: {} });
  assert.equal(r.duplicate, true);
  assert.equal(posts, 0);
  globalThis.__jiraHandler = null;
});

test('applyLastFix posts cited checklist when none exists', async () => {
  let postedBody = '';
  globalThis.__jiraHandler = async (path, opts) => {
    if (path.includes('/comment') && opts?.method === 'POST') {
      postedBody = opts.body;
      return { ok: true, status: 201, json: async () => ({}) };
    }
    if (path.includes('/comment')) return { ok: true, status: 200, json: async () => ({ comments: [] }) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const r = await defs.applyLastFix({ context: { extension: { issue: { key: 'RM-1042' } } }, payload: {} });
  assert.equal(r.ok, true);
  assert.match(postedBody, /RM-871/);
  assert.match(postedBody, /FE-118/);
  assert.match(postedBody, /PM-217/);
  globalThis.__jiraHandler = null;
});

test('getDashboard returns plant summary + seed assertions', async () => {
  const r = await defs.getDashboard({});
  assert.equal(r.summary.totalCost, 60425);
  assert.equal(r.assertions.ok, true);
  assert.equal(r.summary.machines[0].code, 'PRESS-03');
});
