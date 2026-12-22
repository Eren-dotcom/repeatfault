// Labelled-pair evaluation. Positive = same machine + same fault mode.
// Two corpora, both synthetic (see EVAL.md for honest limits):
//  1. seed plant (the demo corpus)
//  2. extended generated corpus: 8 fault families across 5 machines with
//     wording variation, including hard negatives (same machine, different
//     fault; shared vocabulary, different machine).
// Reported at the MEDIUM band (0.52, used for relapse priors) and the HIGH
// band (0.70). Same-machine/different-fault pairs score in between: the
// component+asset structure contributes 0.50 before text, so MEDIUM-band
// precision on hard negatives is the known weak point — published, not hidden.
import { analyze } from '../src/engine.mjs';
import { buildSeed } from '../src/seed.mjs';

const NOW = Date.parse('2026-12-20T07:25:00Z');
function evaluate(corpus, events) {
  const bands = { medium_0_52: 0.52, high_0_70: 0.70 };
  const out = {};
  for (const [name, th] of Object.entries(bands)) {
    let tp=0, fp=0, fn=0, tn=0;
    for (const cur of events) {
      const r = analyze({...cur, id:'q-'+cur.id, occurredAt:new Date(NOW).toISOString()}, corpus, NOW);
      const flagged = new Set(r.similar.filter(s=>s.match.scoreRaw>=th).map(s=>s.event.id));
      for (const cand of events) {
        if (cand.id===cur.id) continue;
        const pos = cand.componentId===cur.componentId && cand.failureMode===cur.failureMode;
        const pred = flagged.has(cand.id);
        if (pos&&pred)tp++; else if(!pos&&pred)fp++; else if(pos&&!pred)fn++; else tn++;
      }
    }
    out[name] = { tp, fp, fn, tn,
      precision: +(tp/(tp+fp||1)).toFixed(3), recall: +(tp/(tp+fn||1)).toFixed(3) };
  }
  return out;
}

const seed = buildSeed(NOW);
const seedResult = evaluate(seed, seed.events);

const FAMILIES = [
  { machine:'PRESS-03', asset:'press', mode:'F-104', label:'hydraulic',
    summaries:['clamp pressure drop mid-cycle','clamp pressure drift slow cycle','clamp pressure losing parts flashing','hydraulic pressure falling below 160 bar'],
    descs:['clamp pressure below 160 bar hydraulic drift','hydraulic clamp pressure drop press cycle','pressure drift parts flashing clamp','clamp losing pressure mid cycle hydraulic'],
    fixes:['flushed PV-210 replaced filter FE-118 reset 180 bar','flushed valve replaced return filter reset clamp pressure','cleaned proportional valve new filter element pressure restored','flushed PV-210 filter FE-118 clamp reset'] },
  { machine:'PRESS-03', asset:'press', mode:'F-105', label:'lubrication',
    summaries:['press ram lubrication alarm','ram guide lubrication starvation','lubrication pump pressure low press'],
    descs:['ram lubrication oil starvation guide wear','lubrication pump low flow ram guides dry','press lubrication alarm oil level dropping'],
    fixes:['refilled lubrication reservoir primed pump','replaced lubrication pump seals topped oil','cleared lubrication line filter refilled reservoir'] },
  { machine:'CNC-01', asset:'cnc', mode:'F-318', label:'atc',
    summaries:['ATC misload alarm 2041','tool changer misload holder seating','ATC arm tool exchange fault'],
    descs:['automatic tool changer misload alarm holder not seating','tool holder seating fault ATC exchange','ATC misload spindle tool clamp alarm'],
    fixes:['reseated tool holder recalibrated ATC','cleaned ATC gripper recalibrated position','replaced tool holder pull stud recalibrated changer'] },
  { machine:'CNC-01', asset:'cnc', mode:'F-319', label:'spindle',
    summaries:['spindle vibration at high rpm','CNC spindle bearing noise vibration','spindle thermal growth drift'],
    descs:['spindle vibration bearing wear high speed','CNC spindle noise vibration surface finish','spindle heat thermal drift machining'],
    fixes:['replaced spindle bearings balanced rotor','adjusted spindle preload monitored vibration','cleaned spindle chiller thermal compensation'] },
  { machine:'CONV-07', asset:'conveyor', mode:'F-207', label:'belt',
    summaries:['belt tracking wander edge fray','conveyor belt tracking drift spillage','belt edge wear tracking loss'],
    descs:['conveyor belt tracking drift edge fray tension','belt wander spillage trunk conveyor','tracking drift belt edge returning fray'],
    fixes:['re-tensioned belt aligned tracking rollers','shimmed tensioner aligned belt tracking','replaced tracking roller re-tensioned belt'] },
  { machine:'ROBOT-05', asset:'robot', mode:'F-410', label:'vacuum',
    summaries:['gripper vacuum loss cartons dropping','robot vacuum cup seal leak','palletizing gripper vacuum fault'],
    descs:['gripper vacuum loss cartons dropping seal','vacuum cup worn robot gripper leak','palletizing vacuum fault carton drop'],
    fixes:['replaced vacuum cup seal set','new vacuum cups cleaned ejector','replaced gripper seal vacuum restored'] },
  { machine:'OVEN-02', asset:'oven', mode:'F-510', label:'heating',
    summaries:['oven zone temperature deviation','curing oven heater element failure','oven temperature not reaching setpoint'],
    descs:['curing oven zone temperature low heater','oven heating element open circuit zone','temperature deviation curing profile oven'],
    fixes:['replaced heater element zone controller','new thermocouple heater relay replaced','replaced oven heating element calibrated zone'] },
  { machine:'OVEN-02', asset:'oven', mode:'F-511', label:'airflow',
    summaries:['oven exhaust airflow alarm','curing oven fan vibration airflow','exhaust damper stuck oven'],
    descs:['oven exhaust fan airflow low damper','curing oven airflow alarm fan bearing','exhaust damper stuck oven ventilation'],
    fixes:['replaced exhaust fan bearing damper freed','cleaned exhaust duct fan balanced','repaired damper actuator airflow restored'] },
];
const events=[]; let n=0;
for (const f of FAMILIES) f.summaries.forEach((s,i)=>{
  events.push({ id:'x'+(++n), issueKey:'X-'+n,
    occurredAt:new Date(NOW-(200-n*3)*86400000).toISOString(),
    componentId:f.machine, assetType:f.asset, failureMode:f.mode,
    summary:`${f.machine} ${s}`, description:f.descs[i%f.descs.length],
    resolution:f.fixes[i%f.fixes.length], downtimeMinutes:60,
    resolverName:'Tech', status:'resolved', labels:[`machine-${f.machine}`, f.label] });
});
const extendedResult = evaluate({...seed, events}, events);

console.log(JSON.stringify({
  seed_corpus: { events: seed.events.length, ...seedResult },
  extended_corpus: { events: events.length, families: FAMILIES.length, ...extendedResult },
}, null, 2));
