import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, plantSummary, tokenize } from '../src/engine.mjs';
import { buildSeed, seedAssertions } from '../src/seed.mjs';

const NOW = Date.parse('2026-12-20T07:25:00Z');
const corpus = buildSeed(NOW);
const live = corpus.events.find(e => e.id === 'live');

test('seed arithmetic locks', () => {
  const a = seedAssertions(corpus);
  assert.equal(a.pressPriorCost, 46800);
  assert.equal(a.pressPriorHours, 9.75);
  assert.equal(a.totalBooked, 60425);
  assert.equal(a.ok, true);
});

test('PRESS-03 live ticket is a relapse with collapsing hold-time', () => {
  const r = analyze(live, corpus, NOW);
  assert.equal(r.occurrence, 4);
  assert.deepEqual(r.holdDays, [101, 72, 22]);
  assert.equal(r.relapse, true);
  assert.equal(r.collapsing, true);
  assert.equal(r.repeatCost, 46800);
  assert.equal(r.lastFix.issueKey, 'RM-871');
  assert.equal(r.overdue[0].issueKey, 'PM-217');
  assert.equal(r.overdue[0].overdueDays, 16);
  assert.ok(r.experts.some(e => e.name === 'Priya Nair' && e.recommended));
  assert.ok(r.experts.some(e => e.name === 'Dana Kovač' && e.departed && !e.recommended));
});

test('explainability contributions sum to raw score', () => {
  const r = analyze(live, corpus, NOW);
  for (const s of r.similar) {
    const sum = Object.values(s.match.evidence.contributions).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - s.match.scoreRaw) < 1e-9);
    assert.ok(s.match.scoreDisplay >= 0 && s.match.scoreDisplay <= 1);
  }
});

test('first occurrence is not flagged (red herring)', () => {
  const cnc = { ...corpus.events.find(e => e.id === 'e7'), id: 'new-cnc', occurredAt: new Date(NOW).toISOString(), status: 'open' };
  const r = analyze(cnc, corpus, NOW);
  assert.equal(r.relapse, false);
  assert.match(r.verdict, /first occurrence|One prior/);
});

test('unknown component caps score and disables relapse', () => {
  const mystery = { ...live, id: 'mystery', componentId: 'unknown' };
  const r = analyze(mystery, corpus, NOW);
  assert.equal(r.relapse, false);
  for (const s of r.similar) assert.ok(s.match.scoreDisplay <= 0.65);
});

test('plant summary numbers', () => {
  const s = plantSummary(corpus, NOW);
  assert.equal(s.totalCost, 60425);
  assert.equal(s.repeatShare, 92);
  assert.equal(s.overdueCount, 1);
  assert.equal(s.machines[0].code, 'PRESS-03');
});

test('tokenizer keeps failure verbs, drops stopwords', () => {
  const t = tokenize('The clamp pressure was dropping, hydraulic drift!');
  assert.ok(t.includes('clamp') && t.includes('hydraulic') && !t.includes('the'));
});

test('deterministic ranking under corpus shuffle', () => {
  const shuffled = { ...corpus, events: [...corpus.events].reverse() };
  const a = analyze(live, corpus, NOW).similar.map(s => s.event.id);
  const b = analyze(live, shuffled, NOW).similar.map(s => s.event.id);
  assert.deepEqual(a, b);
});

test('open seed event never counts as its own prior', () => {
  const liveTicket = { ...live, id: 'live-KAN-7', issueKey: 'KAN-7' };
  const r = analyze(liveTicket, corpus, NOW);
  assert.equal(r.occurrence, 4);
  assert.equal(r.repeatCost, 46800);
  assert.equal(r.lastFix.issueKey, 'RM-871');
});

test('empty history: first occurrence, no cost, no experts', () => {
  const empty = { ...corpus, events: [live], preventiveActions: [] };
  const r = analyze(live, empty, NOW);
  assert.equal(r.occurrence, 1);
  assert.equal(r.relapse, false);
  assert.equal(r.repeatCost, 0);
  assert.deepEqual(r.experts, []);
  assert.match(r.verdict, /first occurrence/);
});

test('single prior is recurrence risk, not relapse', () => {
  const one = { ...corpus, events: corpus.events.filter(e => ['e3', 'live'].includes(e.id)) };
  const r = analyze(live, one, NOW);
  assert.equal(r.occurrence, 2);
  assert.equal(r.relapse, false);
  assert.match(r.verdict, /One prior/);
});

test('priors older than 365 days do not count toward relapse', () => {
  const old = { ...corpus, events: corpus.events.map(e =>
    e.id === 'live' ? e : { ...e, occurredAt: new Date(NOW - 800 * 86400000).toISOString() }) };
  const r = analyze(live, old, NOW);
  assert.equal(r.occurrence, 1);
  assert.equal(r.relapse, false);
});

test('duplicate corpus events are deduped by id', () => {
  const dup = { ...corpus, events: [...corpus.events, ...corpus.events] };
  const r = analyze(live, dup, NOW);
  assert.equal(r.occurrence, 4);
  assert.equal(r.repeatCost, 46800);
});

test('cost formula: downtime hours x configured rate, unconfigured rate is zero', () => {
  const r = analyze(live, corpus, NOW);
  assert.equal(r.rateConfigured, true);
  assert.equal(r.repeatCost, (210 + 120 + 255) / 60 * 4800);
  const noRate = { ...corpus, machines: corpus.machines.map(m =>
    m.code === 'PRESS-03' ? { ...m, costPerHourUsd: 0 } : m) };
  const r2 = analyze(live, noRate, NOW);
  assert.equal(r2.rateConfigured, false);
  assert.equal(r2.repeatCost, 0);
});

test('overdue permanent fix priority band and owner surface', () => {
  const r = analyze(live, corpus, NOW);
  assert.equal(r.overdue.length, 1);
  assert.equal(r.overdue[0].band, 'P1');
  assert.equal(r.overdue[0].ownerName, 'Elena Ruiz');
  assert.equal(r.overdue[0].estimatedCostUsd, 6500);
});

test('departed expert never recommended even with highest evidence', () => {
  const r = analyze(live, corpus, NOW);
  const dana = r.experts.find(e => e.name === 'Dana Kovač');
  assert.equal(dana.departed, true);
  assert.equal(dana.recommended, false);
  assert.ok(dana.events.length === 2);
});

test('different machine same words is analogous at most, never a prior', () => {
  const other = { ...live, id: 'other-press', componentId: 'CNC-01', assetType: 'cnc' };
  const r = analyze(other, corpus, NOW);
  assert.equal(r.relapse, false);
  assert.equal(r.priors.length, 0);
});

test('plant summary flags addressed machine clean streak', () => {
  const s = plantSummary(corpus, NOW);
  const conv = s.machines.find(m => m.code === 'CONV-07');
  assert.equal(conv.state, 'Addressed · clean streak');
  assert.equal(s.openRecurrences, 1);
});

test('unrelated fault on known machine is not a relapse (same-fault gate)', () => {
  for (const t of ['operator display cracked', 'guard door light burnt out', 'ram lubrication alarm', 'repaint floor markings']) {
    const cur = { id: 'x-' + t, issueKey: 'X-1', summary: 'PRESS-03 ' + t, description: t, resolution: '',
      componentId: 'PRESS-03', assetType: 'press', failureMode: '', labels: ['machine-PRESS-03'],
      occurredAt: new Date(NOW).toISOString(), downtimeMinutes: 0, status: 'open' };
    const r = analyze(cur, corpus, NOW);
    assert.equal(r.relapse, false, t);
    assert.equal(r.priors.length, 0, t);
    assert.match(r.verdict, /share the machine but not the symptom/, t);
  }
});

test('RM-871 occurrence wording: repeat series, not first occurrence', () => {
  const r = analyze(corpus.events.find(e => e.issueKey === 'RM-871'), corpus, NOW);
  assert.equal(r.occurrence, 3);
  assert.equal(r.relapse, false);
  assert.match(r.verdict, /Occurrence 3/);
  assert.match(r.verdict, /not collapsing yet/);
  assert.doesNotMatch(r.verdict, /first occurrence/);
});

test('CONV-07 query occurrence and verdict agree', () => {
  const q = { id: 'query-CONV-07', issueKey: 'QUERY', summary: 'CONV-07 fault query', description: '',
    resolution: '', componentId: 'CONV-07', assetType: 'conveyor', failureMode: 'F-207', labels: [],
    occurredAt: new Date(NOW).toISOString(), downtimeMinutes: 0, status: 'open' };
  const r = analyze(q, corpus, NOW);
  assert.equal(r.occurrence, 4);
  assert.match(r.verdict, /Occurrence 4/);
  assert.doesNotMatch(r.verdict, /first occurrence/);
});

test('deferral clock projects hold-time collapse', () => {
  const r = analyze(live, corpus, NOW);
  assert.equal(r.deferral.nextIntervalDays, 6.7);
  assert.match(r.verdict, /next recurrence lands in ~7 days/);
});
