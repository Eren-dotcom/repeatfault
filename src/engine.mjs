// RepeatFault deterministic engine. Pure functions, no Forge imports, fixed clock injected.
export const WEIGHTS = { component: 0.30, assetType: 0.20, failureMode: 0.15, labels: 0.10, text: 0.25 };
export const BANDS = { high: 0.70, medium: 0.52, low: 0.38 };
const STOP = new Set('the and for with was issue problem fault maintenance repair fixed replaced checked this that from into over under again machine line'.split(' '));
const GENERIC_LABELS = new Set(['maintenance', 'repair', 'fault', 'issue', 'production', 'line', 'machine', 'repeatfault-demo']);

export function tokenize(s = '') {
  return String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    .split(' ').filter(t => t.length > 1 && !STOP.has(t))
    .map(t => (t.length > 4 && t.endsWith('s') ? t.slice(0, -1) : t));
}

function docVector(tokens, idf) {
  const counts = new Map();
  for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
  const vec = new Map();
  for (const [t, c] of counts) vec.set(t, (1 + Math.log(c)) * (idf.get(t) ?? 1));
  return vec;
}
function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (const v of a.values()) na += v * v;
  for (const v of b.values()) nb += v * v;
  if (!na || !nb) return { score: 0, shared: [] };
  const shared = [];
  for (const [t, v] of a) if (b.has(t)) { const p = v * b.get(t); dot += p; shared.push({ term: t, contribution: p }); }
  shared.sort((x, y) => y.contribution - x.contribution);
  return { score: dot / (Math.sqrt(na) * Math.sqrt(nb)), shared: shared.slice(0, 5) };
}

export function buildIndex(events) {
  const fields = ['summary', 'description', 'resolution'];
  const idf = {};
  for (const f of fields) {
    const df = new Map();
    for (const e of events) for (const t of new Set(tokenize(e[f]))) df.set(t, (df.get(t) || 0) + 1);
    idf[f] = new Map([...df].map(([t, d]) => [t, Math.log((1 + events.length) / (1 + d)) + 1]));
  }
  return { idf, vectors: new Map(events.map(e => [e.id, Object.fromEntries(fields.map(f => [f, docVector(tokenize(e[f]), idf[f])]))])) };
}

const jaccard = (a = [], b = []) => {
  const A = new Set(a.filter(l => !GENERIC_LABELS.has(l))), B = new Set(b.filter(l => !GENERIC_LABELS.has(l)));
  if (!A.size || !B.size) return 0;
  return [...A].filter(x => B.has(x)).length / new Set([...A, ...B]).size;
};

export function similarity(current, candidate, index) {
  const cv = index.vectors.get(current.id) || {}, kv = index.vectors.get(candidate.id) || {};
  const fieldW = { summary: 0.40, description: 0.35, resolution: 0.25 };
  let text = 0, wSum = 0; const textParts = {}; let shared = [];
  for (const f of Object.keys(fieldW)) {
    if (!tokenize(current[f]).length || !tokenize(candidate[f]).length) { textParts[f] = 0; continue; }
    const r = cosine(cv[f] || new Map(), kv[f] || new Map());
    textParts[f] = r.score; text += fieldW[f] * r.score; wSum += fieldW[f];
    if (f === 'summary') shared = r.shared;
  }
  text = wSum ? text / wSum : 0;
  const structured = {
    component: !!current.componentId && current.componentId !== 'unknown' && current.componentId === candidate.componentId,
    assetType: !!current.assetType && current.assetType === candidate.assetType,
    failureMode: !!current.failureMode && current.failureMode === candidate.failureMode,
    labelJaccard: jaccard(current.labels, candidate.labels),
  };
  const contributions = {
    component: WEIGHTS.component * (structured.component ? 1 : 0),
    assetType: WEIGHTS.assetType * (structured.assetType ? 1 : 0),
    failureMode: WEIGHTS.failureMode * (structured.failureMode ? 1 : 0),
    labels: WEIGHTS.labels * structured.labelJaccard,
    text: WEIGHTS.text * text,
  };
  const scoreRaw = Object.values(contributions).reduce((a, b) => a + b, 0);
  const capped = !structured.component;
  const scoreDisplay = capped ? Math.min(scoreRaw, 0.65) : scoreRaw;
  const band = capped ? 'ANALOGOUS' : scoreRaw >= BANDS.high ? 'HIGH' : scoreRaw >= BANDS.medium ? 'MEDIUM' : scoreRaw >= BANDS.low ? 'LOW' : 'NONE';
  return { id: candidate.id, issueKey: candidate.issueKey, scoreRaw, scoreDisplay, band,
    evidence: { weights: WEIGHTS, contributions, structured, text: textParts, sharedTerms: shared,
      gate: capped ? 'component_missing_cap' : 'component_match' } };
}

const DAY = 86400000;
export const ageDays = (now, iso) => (now - Date.parse(iso)) / DAY;

// Same fault, not just same machine: machine identity alone scores 0.60
// (component+assetType+labels), above the 0.52 prior threshold, so priors
// additionally require a failure-mode match or >=2 shared symptom words
// (machine-code tokens excluded).
export function symptomWords(e) {
  const machineTokens = new Set(tokenize(e.componentId || ''));
  return new Set(tokenize(`${e.summary || ''} ${e.description || ''}`)
    .filter(t => !machineTokens.has(t) && !/^\d+$/.test(t)));
}
export function sameFault(a, b) {
  if (a.failureMode && b.failureMode && a.failureMode === b.failureMode) return true;
  const B = symptomWords(b);
  return [...symptomWords(a)].filter(t => B.has(t)).length >= 2;
}

// Deferral clock: project the hold-time series. next ≈ last × (last/previous).
export function deferralClock(holdDays) {
  if (holdDays.length < 2) return null;
  const [prev, last] = holdDays.slice(-2);
  if (!prev || !last) return null;
  return { nextIntervalDays: +(last * (last / prev)).toFixed(1),
    derivation: `${last} × (${last} ÷ ${prev})` };
}

export function analyze(current, corpus, now = Date.now()) {
  const events = [...new Map(corpus.events.map(e => [e.id, e])).values()];
  const index = buildIndex([...events, current].filter((e, i, a) => a.findIndex(x => x.id === e.id) === i));
  const scored = events.filter(e => e.id !== current.id)
    .map(e => ({ event: e, match: similarity(current, e, index) }))
    .sort((a, b) => b.match.scoreRaw - a.match.scoreRaw || Date.parse(b.event.occurredAt) - Date.parse(a.event.occurredAt) || a.event.id.localeCompare(b.event.id));
  const similar = scored.filter(s => s.match.scoreDisplay >= BANDS.low).slice(0, 5);
  const priors = scored.filter(s => s.event.status === 'resolved' && s.match.evidence.structured.component && s.match.scoreRaw >= BANDS.medium
    && sameFault(current, s.event)
    && Date.parse(s.event.occurredAt) < Date.parse(current.occurredAt) && ageDays(now, s.event.occurredAt) <= 365)
    .sort((a, b) => Date.parse(a.event.occurredAt) - Date.parse(b.event.occurredAt));
  const weightedCount = priors.reduce((sum, s) => sum + Math.exp(-ageDays(now, s.event.occurredAt) / 180), 0);
  const repeatScore = 1 - Math.exp(-weightedCount / 2);
  const relapse = priors.length >= 2 && repeatScore >= 0.55;
  const chain = [...priors.map(s => s.event), current].sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
  const holdDays = chain.slice(1).map((e, i) => Math.round((Date.parse(e.occurredAt) - Date.parse(chain[i].occurredAt)) / DAY));
  const collapsing = holdDays.length >= 2 && holdDays.at(-1) < 0.6 * holdDays.at(-2) + 1;
  const machine = corpus.machines.find(m => m.code === current.componentId) || null;
  const rate = machine?.costPerHourUsd;
  const costOf = e => (rate ? (e.downtimeMinutes || 0) / 60 * rate : 0);
  const repeatCost = priors.reduce((s, x) => s + costOf(x.event), 0);
  const lastFix = priors.length ? priors.at(-1).event : null;
  // Experts from resolved priors
  const byExpert = new Map();
  for (const s of priors) {
    if (!s.event.resolverName) continue;
    const cur = byExpert.get(s.event.resolverName) || { name: s.event.resolverName, evidence: 0, events: [], departed: !!s.event.resolverDeparted, onShift: !!s.event.resolverOnShift };
    cur.evidence += s.match.scoreRaw * Math.exp(-ageDays(now, s.event.occurredAt) / 365);
    cur.events.push({ issueKey: s.event.issueKey, score: +s.match.scoreDisplay.toFixed(2), occurredAt: s.event.occurredAt });
    byExpert.set(s.event.resolverName, cur);
  }
  const maxEv = Math.max(0, ...[...byExpert.values()].map(e => e.evidence));
  const experts = [...byExpert.values()].map(e => ({ ...e,
    score: maxEv ? Math.round(100 * (0.75 * e.evidence / maxEv + 0.25 * Math.min(1, e.events.length / 3))) : 0,
    recommended: maxEv > 0 && e.evidence > 0 && !e.departed }))
    .sort((a, b) => b.score - a.score);
  const overdue = corpus.preventiveActions
    .filter(p => p.componentId === current.componentId && p.status === 'open')
    .map(p => {
      const overdueDays = Math.max(0, Math.floor((now - Date.parse(p.dueDate)) / DAY));
      const priority = 0.40 * (1 - Math.exp(-overdueDays / 14)) + 0.30 * repeatScore
        + 0.20 * (machine?.criticality ?? 0.5) + 0.10 * Math.min(1, (p.estimatedCostUsd || 0) / 10000);
      return { ...p, overdueDays, priority: +priority.toFixed(3), band: priority >= 0.70 ? 'P1' : priority >= 0.50 ? 'P2' : 'P3' };
    }).sort((a, b) => b.priority - a.priority);
  const fault = corpus.faultModes.find(f => f.code === current.failureMode) || null;
  const deferral = collapsing ? deferralClock(holdDays) : null;
  const sameMachine = events.filter(e => e.id !== current.id && e.status === 'resolved'
    && e.componentId === current.componentId && Date.parse(e.occurredAt) < Date.parse(current.occurredAt));
  const strangers = sameMachine.filter(e => !sameFault(current, e)).length;
  const agedSameFault = sameMachine.filter(e => sameFault(current, e) && ageDays(now, e.occurredAt) > 365).length;
  const verdict = relapse
    ? `This is a relapse, not a new fault. The last ${priors.length} fixes held ${holdDays.join(' → ')} days.`
      + (deferral ? ` If the trend holds, the next recurrence lands in ~${Math.round(deferral.nextIntervalDays)} days (${deferral.derivation} ≈ ${deferral.nextIntervalDays} days).` : '')
    : priors.length >= 2
      ? `Occurrence ${priors.length + 1} of this fault on this machine. Fixes held ${holdDays.join(' → ')} days — a repeat series, but ${collapsing ? 'the evidence has aged past the relapse threshold' : 'the spacing is not collapsing yet'}, so it is not called a relapse.`
    : priors.length === 1 ? 'One prior similar fault on this machine. Recurrence risk, not yet a relapse pattern.'
    : strangers > 0 ? `Nothing earlier matches this symptom. ${strangers} earlier fault${strangers === 1 ? '' : 's'} on this machine share${strangers === 1 ? 's' : ''} the machine but not the symptom. Logged as a new fault on a known machine.`
    : agedSameFault > 0 ? 'Earlier same-symptom faults exist but are over a year old, so they no longer count toward a relapse. Logged as a new occurrence.'
    : 'No prior pattern for this machine and symptom. Logged as a first occurrence — future repeats will surface here.';
  return {
    machine, fault, current,
    occurrence: priors.length + 1, priors: priors.map(s => ({ event: s.event, match: s.match })),
    similar: similar.map(s => ({ event: s.event, match: s.match })),
    relapse, repeatScore: +repeatScore.toFixed(3), holdDays, collapsing, deferral,
    repeatCost, rateConfigured: !!rate, lastFix, experts, overdue,
    checks: fault?.checks || [], runbook: fault?.runbook || null,
    verdict,
  };
}

export function plantSummary(corpus, now = Date.now()) {
  const booked = corpus.events.filter(e => e.status === 'resolved');
  const cost = e => { const m = corpus.machines.find(x => x.code === e.componentId); return m ? (e.downtimeMinutes || 0) / 60 * m.costPerHourUsd : 0; };
  const total = booked.reduce((s, e) => s + cost(e), 0);
  const repeatModes = new Set(corpus.faultModes.filter(f => booked.filter(e => e.failureMode === f.code).length >= 2).map(f => f.code));
  const repeatCost = booked.filter(e => repeatModes.has(e.failureMode)).reduce((s, e) => s + cost(e), 0);
  const machines = corpus.machines.map(m => {
    const evs = booked.filter(e => e.componentId === m.code);
    const open = corpus.events.find(e => e.componentId === m.code && e.status === 'open');
    const pm = corpus.preventiveActions.find(p => p.componentId === m.code && p.status === 'open');
    const addressed = corpus.faultModes.find(f => f.machineCode === m.code && f.status === 'addressed');
    const health = Math.max(5, 100 - evs.length * 14 - (open ? 22 : 0) - (pm ? 12 : 0));
    return { ...m, health, events: evs.length, ytdCost: evs.reduce((s, e) => s + cost(e), 0),
      openFault: open?.issueKey || null, overduePm: pm?.issueKey || null,
      state: open && pm ? 'Recurring · PM overdue' : addressed ? 'Addressed · clean streak' : evs.length <= 1 ? (evs.length ? 'First occurrence' : 'Fault-free') : 'Watch' };
  }).sort((a, b) => a.health - b.health);
  return { totalCost: total, repeatShare: total ? Math.round(100 * repeatCost / total) : 0,
    openRecurrences: corpus.events.filter(e => e.status === 'open').length,
    overdueCount: corpus.preventiveActions.filter(p => p.status === 'open' && Date.parse(p.dueDate) < now).length,
    machines };
}
