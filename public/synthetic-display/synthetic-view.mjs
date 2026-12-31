/**
 * Synthetic display interchange v1 — independent, invented-example contract.
 * No commands, grants, transport, storage or device interface.
 * Intended for MIT-licensed local browser consumers after owner approval.
 */
const VERSION=1, MAX_TICKS=32, MAX_BYTES=8192;
const verifiedResults=new WeakSet();
const CONDITIONS=new Set(["available","held","unknown"]);
const FIELDS=["tick","condition","offered_credits","used_credits","completed_items","illustrative_joules"];
const TOP=["version","kind","evidence","authority","timebase","cost_model","timeline"];
const exact=(v,keys)=>v!==null && typeof v==="object" && !Array.isArray(v) &&
  Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k));
const bounded=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const refusal=reason=>Object.freeze({ok:false,reason,view:null,authority:"none"});
export function parseSyntheticDisplay(text) {
  if(typeof text!=="string" || text.length>MAX_BYTES || !/^[\x20-\x7e]*\n?$/.test(text))
    return refusal("invalid_size_or_encoding");
  let data;
  try{data=JSON.parse(text);}catch{return refusal("invalid_json");}
  if(!exact(data,TOP))return refusal("unexpected_fields");
  if(data.version!==VERSION)return refusal("unsupported_version");
  if(data.kind!=="synthetic_display"||data.evidence!=="invented_example"||data.authority!=="none"||
     data.timebase!=="abstract_tick"||data.cost_model!=="toy_credit_v1")
    return refusal("unsupported_evidence_or_authority");
  if(!Array.isArray(data.timeline)||data.timeline.length<1||data.timeline.length>MAX_TICKS)
    return refusal("invalid_timeline");
  const timeline=[];
  for(let i=0;i<data.timeline.length;i++){
    const r=data.timeline[i];
    if(!exact(r,FIELDS)||r.tick!==i||!CONDITIONS.has(r.condition)||
       !bounded(r.offered_credits,0,16)||!bounded(r.used_credits,0,r.offered_credits)||
       !bounded(r.completed_items,0,r.used_credits)||
       !bounded(r.illustrative_joules,0,32)||r.illustrative_joules!==2*r.used_credits||
       (r.condition!=="available"&&(r.used_credits!==0||r.completed_items!==0)))
      return refusal("invalid_tick");
    timeline.push(Object.freeze({tick:r.tick,condition:r.condition,offered_credits:r.offered_credits,
      used_credits:r.used_credits,completed_items:r.completed_items,illustrative_joules:r.illustrative_joules}));
  }
  const view=Object.freeze({version:VERSION,kind:"synthetic_display",evidence:"invented_example",
    authority:"none",timebase:"abstract_tick",cost_model:"toy_credit_v1",timeline:Object.freeze(timeline)});
  // Require exactly the canonical ASCII line, with one optional final LF.
  // This also refuses duplicate keys, alternate encodings, exponent forms, hidden payloads.
  if(text!==JSON.stringify(view)&&text!==JSON.stringify(view)+"\n")
    return refusal("noncanonical_or_duplicate");
  const result=Object.freeze({ok:true,reason:null,view,authority:"none"});
  verifiedResults.add(result);
  return result;
}
export function summarizeSyntheticDisplay(verified) {
  // Use only frozen results created in this parser instance; read no foreign getters.
  if(!verifiedResults.has(verified))return refusal("not_validated");
  const rows=verified.view.timeline;
  return Object.freeze({ok:true,authority:"none",evidence:"invented_example",timebase:"abstract_tick",
    ticks:rows.length,spent_credits:rows.reduce((n,r)=>n+r.used_credits,0),
    completed:rows.reduce((n,r)=>n+r.completed_items,0),
    illustrative_joules:rows.reduce((n,r)=>n+r.illustrative_joules,0),
    held_or_unknown:rows.filter(r=>r.condition!=="available").length});
}
