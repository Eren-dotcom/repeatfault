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
