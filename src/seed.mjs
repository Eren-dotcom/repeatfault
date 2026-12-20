// Seed plant: relative dates so the story is identical whenever a judge loads it.
const DAY = 86400000;
const at = (now, daysAgo, extraMs = 0) => new Date(now - daysAgo * DAY - extraMs).toISOString();

export function buildSeed(now = Date.now()) {
  const machines = [
    { code: 'PRESS-03', name: 'Apex H-200 hydraulic press (200 t)', line: 'Line 2 · Stamping', criticality: 1, costPerHourUsd: 4800, assetType: 'press' },
    { code: 'CNC-01', name: 'Vector VM-850 CNC mill', line: 'Line 1 · Machining', criticality: 0.6, costPerHourUsd: 2200, assetType: 'cnc' },
    { code: 'CONV-07', name: 'Assembly trunk conveyor', line: 'Line 3 · Assembly', criticality: 0.6, costPerHourUsd: 1900, assetType: 'conveyor' },
    { code: 'ROBOT-05', name: 'Palletizing robot', line: 'Line 3 · Dispatch', criticality: 0.4, costPerHourUsd: 3100, assetType: 'robot' },
    { code: 'OVEN-02', name: 'Curing oven', line: 'Line 2', criticality: 1, costPerHourUsd: 2600, assetType: 'oven' },
  ];
  const faultModes = [
    { code: 'F-104', machineCode: 'PRESS-03', title: 'Clamp pressure drift', status: 'active',
      rootCause: 'Varnish on proportional valve PV-210 from oil contamination.',
      interimFix: 'Flush PV-210, replace return filter FE-118, reset to 180 bar.',
      permanentFix: 'Kidney-loop filtration + quarterly oil analysis (PM-217).',
      runbook: { title: 'PRESS-03 Hydraulic Runbook', section: '§4.2 Pressure drift response' },
      checks: [
        'Verify oil temperature < 55 °C at gauge TT-12',
        'Draw oil sample — ISO 4406 cleanliness target 18/16/13',
        'Inspect PV-210 dither signal on controller diagnostics',
        'Replace return-line filter element FE-118 (stores crib B, bin 14)',
        'Verify clamp pressure 180 bar ± 5 over 10 test cycles',
      ] },
    { code: 'F-207', machineCode: 'CONV-07', title: 'Belt tracking drift', status: 'addressed',
      rootCause: 'Undersized drive-side tensioner.', interimFix: 'Re-tension and align belt.',
      permanentFix: 'Tensioner upgrade PM-198 — done, zero recurrences since.',
      runbook: { title: 'CONV-07 Belt Tracking SOP', section: '§3.1' },
      checks: ['Check belt edge wear', 'Verify tensioner travel', 'Run 10 min tracking test'] },
    { code: 'F-318', machineCode: 'CNC-01', title: 'ATC misload, alarm 2041', status: 'active',
      rootCause: 'Unconfirmed — first occurrence.', interimFix: 'Reseat tool holder, recalibrate ATC.',
      permanentFix: 'Monitor; escalate if it recurs.', runbook: null, checks: [] },
    { code: 'F-410', machineCode: 'ROBOT-05', title: 'Gripper vacuum loss', status: 'active',
      rootCause: 'Worn vacuum cup seal.', interimFix: 'Replace cup seal set.',
      permanentFix: 'Add cup inspection to monthly PM.', runbook: null, checks: [] },
  ];
  const ev = (id, issueKey, daysAgo, componentId, assetType, failureMode, summary, description, resolution, downtimeMinutes, resolverName, extra = {}) =>
    ({ id, issueKey, occurredAt: at(now, daysAgo, extra.extraMs || 0), componentId, assetType, failureMode,
       summary, description, resolution, downtimeMinutes, resolverName, status: extra.status || 'resolved',
       labels: [`machine-${componentId}`, 'repeatfault-demo'], source: 'seed', ...extra.fields });
  const events = [
    ev('e1', 'RM-344', 195, 'PRESS-03', 'press', 'F-104', 'PRESS-03 clamp pressure drop mid-cycle',
      'Clamp pressure falling below 160 bar during cycle, hydraulic pressure drift on press', 'Flushed PV-210, replaced return filter FE-118, reset clamp pressure to 180 bar', 210, 'Dana Kovač', { fields: { resolverDeparted: true } }),
    ev('e2', 'RM-612', 94, 'PRESS-03', 'press', 'F-104', 'PRESS-03 clamp pressure drift again, slow cycle',
      'Hydraulic clamp pressure drop below 160 bar, slow press cycle, pressure drift', 'Flushed PV-210, replaced filter FE-118. Oil dark, varnish smell. Recommend offline filtration', 120, 'Dana Kovač', { fields: { resolverDeparted: true } }),
    ev('e3', 'RM-871', 22, 'PRESS-03', 'press', 'F-104', 'PRESS-03 clamp pressure losing, parts flashing',
      'Clamp pressure dropping below 160 bar mid-cycle, hydraulic drift, parts flashing', 'Flushed PV-210, replaced return filter FE-118, reset to 180 bar. Temporary only. Filtration upgrade required — raised PM-217', 255, 'Priya Nair', { fields: { resolverOnShift: true } }),
    ev('live', 'RM-1042', 0, 'PRESS-03', 'press', 'F-104', 'PRESS-03 clamp pressure dropping below 160 bar mid-cycle',
      'Clamp pressure dropping below 160 bar mid-cycle; parts flashing. Hydraulic pressure drift on Line 2 press', '', 45, null,
      { status: 'open', extraMs: 45 * 60000, fields: { reporterName: 'Sam Ortiz' } }),
    ev('e4', 'RM-296', 212, 'CONV-07', 'conveyor', 'F-207', 'CONV-07 belt tracking wander, edge fray',
      'Conveyor belt tracking drift, edge fray, tension loss', 'Re-tensioned belt, aligned tracking rollers', 90, 'Priya Nair'),
    ev('e5', 'RM-533', 133, 'CONV-07', 'conveyor', 'F-207', 'CONV-07 belt tracking drift again',
      'Belt wander and edge fray on trunk conveyor, tensioner at travel limit', 'Re-tensioned, shimmed tensioner. Recommend tensioner upgrade', 60, 'Marcus Webb'),
    ev('e6', 'RM-718', 75, 'CONV-07', 'conveyor', 'F-207', 'CONV-07 belt tracking drift, product spillage',
      'Conveyor belt tracking drift causing spillage, edge fray returning', 'Re-aligned belt. Tensioner upgrade PM-198 approved', 120, 'Priya Nair'),
    ev('e7', 'RM-1039', 2, 'CNC-01', 'cnc', 'F-318', 'CNC-01 ATC misload alarm 2041',
      'Automatic tool changer misload, alarm 2041, tool holder not seating', 'Reseated tool holder, recalibrated ATC position', 75, 'Priya Nair'),
    ev('e8', 'RM-905', 18, 'ROBOT-05', 'robot', 'F-410', 'ROBOT-05 gripper vacuum loss',
      'Palletizing robot gripper vacuum loss, cartons dropping', 'Replaced vacuum cup seal set', 45, 'Priya Nair'),
  ];
  const preventiveActions = [
    { id: 'pm217', issueKey: 'PM-217', componentId: 'PRESS-03', failureMode: 'F-104',
      title: 'Install kidney-loop filtration — permanent fix for F-104', dueDate: at(now, 16),
      status: 'open', ownerName: 'Elena Ruiz', estimatedCostUsd: 6500, createdFromIssue: 'RM-871' },
    { id: 'pm198', issueKey: 'PM-198', componentId: 'CONV-07', failureMode: 'F-207',
      title: 'Tensioner upgrade — permanent fix for F-207', dueDate: at(now, 40),
      status: 'done', ownerName: 'Elena Ruiz', estimatedCostUsd: 4200, createdFromIssue: 'RM-718' },
  ];
  const people = [
    { name: 'Marcus Webb', role: 'Maintenance Planner' },
    { name: 'Priya Nair', role: 'Mechanical Technician II', onShift: true },
    { name: 'Dana Kovač', role: 'Senior Hydraulic Technician', departed: 'retired Oct 31' },
    { name: 'Elena Ruiz', role: 'Reliability Engineer' },
    { name: 'Sam Ortiz', role: 'Line 2 Operator' },
  ];
  return { version: 1, seededAt: new Date(now).toISOString(), plant: 'Ridgeline Precision Components, Dayton Plant 2',
    machines, faultModes, events, preventiveActions, people };
}

export function seedAssertions(corpus) {
  const press = corpus.events.filter(e => e.componentId === 'PRESS-03' && e.status === 'resolved');
  const pressCost = press.reduce((s, e) => s + e.downtimeMinutes / 60 * 4800, 0);
  const total = corpus.events.filter(e => e.status === 'resolved').reduce((s, e) => {
    const m = corpus.machines.find(x => x.code === e.componentId); return s + e.downtimeMinutes / 60 * m.costPerHourUsd; }, 0);
  return { pressPriorCost: pressCost, pressPriorHours: press.reduce((s, e) => s + e.downtimeMinutes, 0) / 60, totalBooked: total,
    ok: pressCost === 46800 && total === 60425 };
}
