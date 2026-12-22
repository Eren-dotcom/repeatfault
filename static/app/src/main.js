import { invoke, view } from '@forge/bridge';
import { analyze, plantSummary } from '../../../src/engine.mjs';
import { buildSeed } from '../../../src/seed.mjs';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
let ticker = null;

function panelHTML(a, seeded) {
  const m = a.machine, rate = m?.costPerHourUsd || 0;
  const started = Date.parse(a.current.occurredAt);
  const banner = a.relapse
    ? `<div class="banner red"><strong>${a.occurrence}th occurrence${a.fault ? ` of ${esc(a.fault.code)} “${esc(a.fault.title)}”` : ' of this fault'}.</strong>
       ${a.collapsing ? `Fix hold-time collapsing: <span class="mono">${a.holdDays.join(' → ')} days</span>.` : `Fixes held <span class="mono">${a.holdDays.join(' → ')} days</span>.`} This is a relapse, not a new fault.${a.deferral ? ` If the trend holds, the next recurrence lands in ~${Math.round(a.deferral.nextIntervalDays)} days (${esc(a.deferral.derivation)} ≈ ${a.deferral.nextIntervalDays} days).` : ''}</div>`
    : `<div class="banner grey">${esc(a.verdict)}</div>`;
  const timeline = [...a.priors.map(p => p.event), a.current].map((e, i, arr) => `
    <div class="tpoint ${i === arr.length - 1 ? 'live' : ''}"><span class="dot"></span>
      <div><strong>${esc(e.issueKey)}</strong><br>${day(e.occurredAt)}${e.downtimeMinutes ? ` · ${(e.downtimeMinutes / 60).toFixed(2).replace(/\.?0+$/, '')} h` : ''}</div></div>
    ${i < arr.length - 1 ? `<div class="tgap">${a.holdDays[i]} d</div>` : ''}`).join('');
  const chips = a.similar[0]?.match.evidence.sharedTerms.map(t => `<span class="chip">${esc(t.term)}</span>`).join('') || '';
  const top = a.similar[0];
  const why = top ? `<section class="card"><h2>Why this match — ${esc(top.event.issueKey)} scored ${top.match.scoreDisplay.toFixed(2)} (${esc(top.match.band)})</h2>
    ${Object.entries(top.match.evidence.contributions).map(([k, v]) => `<div class="row"><span>${esc(k)}</span><span class="bar"><i style="width:${Math.round(v / top.match.evidence.weights[k] * 100)}%"></i></span><span class="mono">+${v.toFixed(3)}</span></div>`).join('')}
    <div class="muted">Contributions sum exactly to the score. Deterministic — no LLM, no external calls.</div></section>` : '';
  if (!m) return `<header class="strip"><div><h1>Machine Memory</h1></div></header>
    <div class="banner grey">No machine memory for this ticket yet. Add a label like <strong>machine-PRESS-03</strong>, or open <strong>Apps → RepeatFault Plant Memory</strong> and load the demo plant — the PRESS-03 ticket will carry the full relapse story.</div>`;
  const experts = a.experts.map(e => `<div class="row"><span>${e.departed ? '⚠' : '●'} <strong>${esc(e.name)}</strong>
    ${e.departed ? '<span class="tag amber">departed</span>' : e.onShift ? '<span class="tag green">on shift</span>' : ''}
    <span class="muted">${e.events.map(x => esc(x.issueKey)).join(' · ')}</span></span><span class="mono">${e.score}</span></div>`).join('');
  const overdue = a.overdue.map(p => `<div class="card amber"><strong>${esc(p.issueKey)} · ${esc(p.title)}</strong>
    <div>${p.overdueDays} days overdue · owner ${esc(p.ownerName)} · kit ${money(p.estimatedCostUsd)} vs ${money(a.repeatCost / Math.max(1, a.priors.length))} per recurrence
    <span class="tag red">${p.band}</span></div></div>`).join('');
  return `
  <header class="strip"><div><h1>⚙ Machine Memory — ${esc(m?.code || 'unknown machine')}</h1>
    <div class="muted">${esc(m?.name || '')} · ${esc(m?.line || '')} · Criticality ${m?.criticality >= 1 ? 'A' : 'B'}</div></div>
    <div class="ticker"><div class="mono big" id="tick">$0</div><div class="muted">${money(rate)}/hr downtime · counting<br>rate = configured assumption for ${esc(m?.code || '')}</div></div></header>
  ${banner}
  ${chips ? `<div class="chips">matched evidence ${chips}</div>` : ''}
  <section class="grid">
    <div class="card"><h2>Pattern timeline</h2><div class="timeline">${timeline}</div>
      <div class="muted">Repeat cost so far <strong>${money(a.repeatCost)}</strong> (${a.priors.map(p => (p.event.downtimeMinutes / 60) + 'h').join(' + ')} × ${money(rate)}/hr) · repeat score <span class="mono">${a.repeatScore}</span></div></div>
    <div class="card"><h2>Last fix applied</h2>
      ${a.lastFix ? `<p><strong>${esc(a.lastFix.issueKey)}</strong> · ${day(a.lastFix.occurredAt)} · ${esc(a.lastFix.resolverName)}</p>
      <p>${esc(a.lastFix.resolution)}</p>` : '<p>No prior fix on record.</p>'}
      ${a.fault ? `<p class="muted">Root cause: ${esc(a.fault.rootCause)}</p>` : ''}</div>
  </section>
  ${why}
  ${a.checks.length ? `<section class="card"><h2>Cited checks — ${esc(a.runbook.title)} ${esc(a.runbook.section)}</h2>
    <ol>${a.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ol></section>` : ''}
  <section class="grid">
    <div class="card"><h2>Who knows this machine</h2>${experts || '<p class="muted">No expert evidence yet.</p>'}</div>
    <div>${overdue || '<div class="card green">No overdue permanent fix for this machine.</div>'}</div>
  </section>
  <footer class="actions"><button id="apply" class="primary">Apply last fix</button>
    <span class="muted" id="applyMsg">${seeded ? '' : 'Demo memory loaded — seed from Plant Memory to persist.'}</span></footer>`;
}

function dashboardHTML(d) {
  const s = d.summary;
  return `<header class="strip"><div><h1>Plant Memory — all machines</h1>
    <div class="muted">${esc(d.plant)} · Your plant already fixed this. RepeatFault remembers.</div></div></header>
  <section class="kpis">
    <div class="kpi"><span class="mono big">${money(s.totalCost)}</span><span>booked downtime cost</span></div>
    <div class="kpi"><span class="mono big">${s.repeatShare}%</span><span>from repeat fault modes</span></div>
    <div class="kpi"><span class="mono big">${s.openRecurrences}</span><span>open recurrence</span></div>
    <div class="kpi"><span class="mono big">${s.overdueCount}</span><span>overdue permanent fix</span></div>
  </section>
  <section class="card"><h2>Machines ranked by repeat-fault risk</h2>
    <table><thead><tr><th>Machine</th><th>Health (0–100, lower = worse)</th><th>Events</th><th>Booked cost</th><th>State</th></tr></thead>
    <tbody>${s.machines.map(m => `<tr><td><strong>${esc(m.code)}</strong><br><span class="muted">${esc(m.name)}</span></td>
      <td><span class="health ${m.health < 40 ? 'red' : m.health < 65 ? 'amber' : 'green'}">${m.health}</span></td>
      <td>${m.events}</td><td class="mono">${money(m.ytdCost)}</td><td>${esc(m.state)}${m.openFault ? ` · ${esc(m.openFault)}` : ''}</td></tr>`).join('')}
    </tbody></table></section>
  <section class="card"><h2>Demo plant</h2>
    <p class="muted">One click loads the seeded plant and creates its tickets in your first Jira project (or the project key you enter). Safe to click again — existing demo tickets are reused.</p>
    <div class="actions"><input id="projectKey" placeholder="Project key (optional, e.g. RM)" maxlength="10">
    <button id="seed" class="primary">Load demo plant</button><button id="import">Import plant history</button><button id="reset">Reset demo</button>
    <span class="muted" id="seedMsg">${d.seeded ? 'Demo plant is loaded.' : 'Not loaded yet — preview data shown.'}</span></div></section>`;
}

function startTicker(a) {
  clearInterval(ticker);
  const rate = a.machine?.costPerHourUsd || 0, started = Date.parse(a.current.occurredAt);
  const update = () => { const el = $('#tick'); if (el) el.textContent = money(Math.max(0, (Date.now() - started) / 3600000) * rate); };
  update(); ticker = setInterval(update, 1000);
}

async function main() {
  const root = $('#root');
  let context = null;
  try { context = await view.getContext(); } catch (e) { /* local preview */ }
  const isPanel = !!context?.extension?.issue?.key;
  try {
    if (isPanel) {
      const d = await invoke('getPanelData');
      root.innerHTML = panelHTML(d.analysis, d.seeded); startTicker(d.analysis);
      $('#apply')?.addEventListener('click', async () => {
        $('#applyMsg').textContent = 'Posting checklist…';
        const r = await invoke('applyLastFix', {});
        $('#applyMsg').textContent = r.message;
      });
    } else {
      const d = await invoke('getDashboard');
      root.innerHTML = dashboardHTML(d); wireDashboard();
    }
  } catch (e) {
    if (context) { root.innerHTML = `<div class="banner red">RepeatFault backend error: ${esc(e.message || e)}</div>`; return; }
    // Local preview fallback: same engine + seed, no Forge host.
    const corpus = buildSeed();
    if (new URLSearchParams(location.search).get('view') === 'dashboard') {
      root.innerHTML = dashboardHTML({ seeded: false, plant: corpus.plant, summary: plantSummary(corpus) });
    } else {
      const a = analyze(corpus.events.find(x => x.id === 'live'), corpus);
      root.innerHTML = panelHTML(a, false); startTicker(a);
    }
  }
}
function wireDashboard() {
  $('#seed')?.addEventListener('click', async () => {
    $('#seedMsg').textContent = 'Loading demo plant…';
    const r = await invoke('seedDemo', { projectKey: $('#projectKey').value });
    $('#seedMsg').textContent = r.message;
  });
  $('#import')?.addEventListener('click', async () => {
    $('#seedMsg').textContent = 'Importing machine-labelled tickets…';
    const r = await invoke('importHistory', { projectKey: $('#projectKey').value });
    $('#seedMsg').textContent = r.message;
  });
  $('#reset')?.addEventListener('click', async () => {
    const r = await invoke('resetDemo');
    $('#seedMsg').textContent = r.message;
  });
}
main();
