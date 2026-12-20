import { analyze } from '../src/engine.mjs';
import { buildSeed } from '../src/seed.mjs';
const corpus = buildSeed(Date.parse('2026-12-20T07:25:00Z'));
// Labelled pairs: same fault mode+machine = positive; different machine/mode = negative.
let tp=0, fp=0, fn=0, tn=0;
for (const cur of corpus.events) {
  const r = analyze({...cur, id:'q-'+cur.id, occurredAt:new Date().toISOString()}, corpus);
  const flagged = new Set(r.similar.filter(s=>s.match.scoreRaw>=0.52).map(s=>s.event.id));
  for (const cand of corpus.events) {
    if (cand.id===cur.id) continue;
    const pos = cand.componentId===cur.componentId && cand.failureMode===cur.failureMode;
    const pred = flagged.has(cand.id);
    if (pos&&pred)tp++; else if(!pos&&pred)fp++; else if(pos&&!pred)fn++; else tn++;
  }
}
const precision=tp/(tp+fp||1), recall=tp/(tp+fn||1);
console.log(JSON.stringify({tp,fp,fn,tn,precision:+precision.toFixed(3),recall:+recall.toFixed(3)},null,2));
