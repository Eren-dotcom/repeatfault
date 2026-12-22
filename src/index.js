import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { analyze, plantSummary } from './engine.mjs';
import { buildSeed, seedAssertions } from './seed.mjs';

const KEY = 'repeatfault:corpus:v1';
const resolver = new Resolver();

async function loadCorpus() {
  try {
    const stored = await kvs.get(KEY);
    if (stored?.events?.length) return { corpus: stored, seeded: true };
  } catch (e) { /* fall through to in-memory seed */ }
  return { corpus: buildSeed(), seeded: false };
}

function machineFromIssue(issue, corpus) {
  const labels = issue?.fields?.labels || [];
  const byLabel = corpus.machines.find(m => labels.some(l => l.toLowerCase() === `machine-${m.code.toLowerCase()}` || l.toLowerCase() === m.code.toLowerCase()));
  if (byLabel) return byLabel;
  const text = `${issue?.fields?.summary || ''}`;
  return corpus.machines.find(m => text.toUpperCase().includes(m.code)) || null;
}

function adfText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  return (node.content || []).map(adfText).join(' ');
}

async function currentEvent(issueKey, corpus) {
  const seedLive = corpus.events.find(e => e.issueKey === issueKey);
  let issue = null;
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,status,created`);
    if (res.ok) issue = await res.json();
  } catch (e) { /* seed-only mode */ }
  if (!issue && seedLive) return { current: seedLive, live: false };
  const seedRef = corpus.events.find(e => (issue?.fields?.summary || '').includes(`[${e.issueKey}]`));
  if (seedRef) return { current: { ...seedRef, issueKey }, live: true };
  const machine = machineFromIssue(issue, corpus);
  const summary = issue?.fields?.summary || seedLive?.summary || issueKey;
  const fault = corpus.faultModes.find(f => f.machineCode === machine?.code
    && f.title.toLowerCase().split(' ').some(w => w.length > 4 && summary.toLowerCase().includes(w))) || null;
  return {
    live: !!issue,
    current: {
      id: `live-${issueKey}`, issueKey, summary,
      description: adfText(issue?.fields?.description) || seedLive?.description || '',
      resolution: '', componentId: machine?.code || 'unknown', assetType: machine?.assetType || '',
      failureMode: fault?.code || seedLive?.failureMode || '',
      labels: issue?.fields?.labels || seedLive?.labels || [],
      occurredAt: issue?.fields?.created || seedLive?.occurredAt || new Date().toISOString(),
      downtimeMinutes: seedLive?.downtimeMinutes ?? 45, status: 'open', source: 'jira',
    },
  };
}

resolver.define('getPanelData', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  const { corpus, seeded } = await loadCorpus();
  if (!issueKey) return { error: 'No issue in context', seeded };
  const { current, live } = await currentEvent(issueKey, corpus);
  return { seeded, live, analysis: analyze(current, corpus), plant: corpus.plant };
});

resolver.define('getDashboard', async () => {
  const { corpus, seeded } = await loadCorpus();
  return { seeded, plant: corpus.plant, summary: plantSummary(corpus),
    assertions: seedAssertions(corpus), seededAt: corpus.seededAt };
});

resolver.define('seedDemo', async ({ payload }) => {
  const corpus = buildSeed();
  const assertions = seedAssertions(corpus);
  await kvs.set(KEY, corpus);
  let projectKey = (payload?.projectKey || '').trim().toUpperCase();
  if (!projectKey) {
    try {
      const pr = await api.asUser().requestJira(route`/rest/api/3/project/search?maxResults=1`);
      if (pr.ok) { const pj = await pr.json(); projectKey = pj.values?.[0]?.key || ''; }
    } catch (e) { /* corpus-only seed */ }
  }
  const created = [], failed = [];
  if (projectKey) {
    for (const e of corpus.events) {
      try {
        const dup = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${encodeURIComponent(`project = ${projectKey} AND labels = repeatfault-demo AND summary ~ "${e.issueKey}"`)}&maxResults=1&fields=summary`);
        if (dup.ok) { const dj = await dup.json(); const hit = (dj.issues || [])[0];
          if (hit) { created.push({ seedKey: e.issueKey, jiraKey: hit.key, existing: true }); continue; } }
        const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { project: { key: projectKey }, issuetype: { name: 'Task' },
            summary: `[${e.issueKey}] ${e.summary}`, labels: [`machine-${e.componentId}`, 'repeatfault-demo'],
            description: { type: 'doc', version: 1, content: [{ type: 'paragraph',
              content: [{ type: 'text', text: `${e.description}\n\nSeeded by RepeatFault demo. Machine ${e.componentId}, fault ${e.failureMode}.` }] }] } } }),
        });
        if (res.ok) { const j = await res.json(); created.push({ seedKey: e.issueKey, jiraKey: j.key }); }
        else failed.push({ seedKey: e.issueKey, status: res.status });
      } catch (err) { failed.push({ seedKey: e.issueKey, error: String(err).slice(0, 120) }); }
    }
    if (created.length) { corpus.createdIssues = created; await kvs.set(KEY, corpus); }
  }
  return { ok: assertions.ok, assertions, created, failed,
    message: created.length ? `Demo plant loaded. ${created.length} Jira issues created in ${projectKey}.`
      : 'Demo plant loaded into RepeatFault memory. Open any ticket labelled machine-PRESS-03 to see the panel.' };
});

resolver.define('importHistory', async ({ payload }) => {
  const { corpus } = await loadCorpus();
  const projectKey = (payload?.projectKey || '').trim().toUpperCase();
  const jql = projectKey ? `project = ${projectKey} AND labels in (machine-PRESS-03, machine-CNC-01, machine-CONV-07, machine-ROBOT-05, machine-OVEN-02) ORDER BY created ASC`
    : 'labels in (machine-PRESS-03, machine-CNC-01, machine-CONV-07, machine-ROBOT-05, machine-OVEN-02) ORDER BY created ASC';
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=100&fields=summary,description,labels,status,created,resolutiondate,assignee`);
  if (!res.ok) return { ok: false, message: `Import failed (${res.status}). Check the project key and permissions.` };
  const data = await res.json();
  const known = new Set(corpus.events.map(e => e.issueKey));
  let added = 0;
  for (const issue of data.issues || []) {
    if (known.has(issue.key)) continue;
    const labels = issue.fields.labels || [];
    const machine = corpus.machines.find(m => labels.some(l => l.toLowerCase() === `machine-${m.code.toLowerCase()}`));
    if (!machine) continue;
    const fault = corpus.faultModes.find(f => f.machineCode === machine.code);
    corpus.events.push({ id: `import-${issue.key}`, issueKey: issue.key, occurredAt: issue.fields.created,
      componentId: machine.code, assetType: machine.assetType, failureMode: fault?.code || '',
      summary: issue.fields.summary, description: adfText(issue.fields.description), resolution: '',
      downtimeMinutes: 0, resolverName: issue.fields.assignee?.displayName || null,
      status: issue.fields.resolutiondate ? 'resolved' : 'open', labels, source: 'jira-import' });
    added++;
  }
  await kvs.set(KEY, corpus);
  return { ok: true, added, message: added ? `Imported ${added} real tickets into machine memory.` : 'No new machine-labelled tickets found to import.' };
});

resolver.define('resetDemo', async () => {
  try { await kvs.delete(KEY); } catch (e) { /* already empty */ }
  return { ok: true, message: 'Demo memory cleared. Load the demo plant again any time.' };
});

resolver.define('applyLastFix', async ({ context, payload }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  const { corpus } = await loadCorpus();
  const { current } = await currentEvent(issueKey, corpus);
  const a = analyze(current, corpus);
  const lines = [
    `RepeatFault — apply last fix (${a.fault?.code || 'pattern'} on ${a.machine?.code || 'machine'})`,
    a.verdict,
    a.lastFix ? `Last fix ${a.lastFix.issueKey} by ${a.lastFix.resolverName}: ${a.lastFix.resolution}` : 'No last fix on record.',
    a.checks.length ? `Cited checks (${a.runbook?.title} ${a.runbook?.section}):\n${a.checks.map((c, i) => `${i + 1}. ${c}`).join('\n')}` : '',
    a.overdue.length ? `Overdue permanent fix: ${a.overdue[0].issueKey} — ${a.overdue[0].title} (${a.overdue[0].overdueDays} days overdue, owner ${a.overdue[0].ownerName}).` : '',
  ].filter(Boolean).join('\n\n');
  try {
    const cr = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment?maxResults=20`);
    if (cr.ok) { const cj = await cr.json();
      const already = (cj.comments || []).some(c => adfText(c.body).includes('RepeatFault — apply last fix'));
      if (already) return { ok: true, duplicate: true, message: 'Checklist already posted on this ticket — not duplicated.' }; }
  } catch (e) { /* proceed to post */ }
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: { type: 'doc', version: 1, content: lines.split('\n\n').map(p => ({
      type: 'paragraph', content: [{ type: 'text', text: p }] })) } }),
  });
  return { ok: res.ok, status: res.status, message: res.ok ? 'Checklist posted to the ticket with citations.' : `Jira rejected the comment (${res.status}).` };
});

export const handler = resolver.getDefinitions();

// ---- Rovo agent + MCP actions: same deterministic brain, three tools ----
async function machineAnalysis(machineCode) {
  const { corpus } = await loadCorpus();
  const machine = corpus.machines.find(m => m.code.toUpperCase() === String(machineCode || '').toUpperCase());
  if (!machine) return { error: `Unknown machine ${machineCode}. Known: ${corpus.machines.map(m => m.code).join(', ')}` };
  const open = corpus.events.find(e => e.componentId === machine.code && e.status === 'open')
    || { id: `query-${machine.code}`, issueKey: 'QUERY', summary: `${machine.code} fault query`, description: '',
         resolution: '', componentId: machine.code, assetType: machine.assetType,
         failureMode: corpus.faultModes.find(f => f.machineCode === machine.code)?.code || '',
         labels: [], occurredAt: new Date().toISOString(), downtimeMinutes: 0, status: 'open' };
  return { corpus, machine, analysis: analyze(open, corpus) };
}
const cite = e => ({ issueKey: e.issueKey, occurredAt: e.occurredAt, summary: e.summary, resolution: e.resolution });

export async function getMachineMemory(payload) {
  const r = await machineAnalysis(payload?.machineCode);
  if (r.error) return r;
  const a = r.analysis;
  return { machine: r.machine, verdict: a.verdict, occurrence: a.occurrence, holdDays: a.holdDays, deferral: a.deferral,
    repeatCostUsd: a.repeatCost, history: a.priors.map(p => cite(p.event)),
    overdue: a.overdue, experts: a.experts.map(e => ({ name: e.name, score: e.score, departed: e.departed, evidence: e.events })) };
}
export async function getFaultPattern(payload) {
  const r = await machineAnalysis(payload?.machineCode);
  if (r.error) return r;
  const a = r.analysis;
  return { machine: r.machine.code, fault: a.fault, relapse: a.relapse, repeatScore: a.repeatScore,
    holdDays: a.holdDays, collapsing: a.collapsing, deferral: a.deferral, verdict: a.verdict,
    lastFix: a.lastFix ? cite(a.lastFix) : null, checks: a.checks, runbook: a.runbook,
    similar: a.similar.map(s => ({ ...cite(s.event), score: +s.match.scoreDisplay.toFixed(2), band: s.match.band,
      sharedTerms: s.match.evidence.sharedTerms.map(t => t.term) })),
    instruction: 'Cite issue keys. Never invent repair steps beyond the cited checks.' };
}
export async function findExpert(payload) {
  const r = await machineAnalysis(payload?.machineCode);
  if (r.error) return r;
  return { machine: r.machine.code, experts: r.analysis.experts.map(e => ({
    name: e.name, score: e.score, recommended: e.recommended, departed: e.departed, onShift: e.onShift, evidence: e.events })) };
}
