import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseSyntheticDisplay as parse,summarizeSyntheticDisplay as summarize} from "../public/synthetic-display/synthetic-view.mjs";
const example=readFileSync(new URL("../public/synthetic-display/example.json",import.meta.url),"utf8");
const copy=()=>JSON.parse(example);
test("invented fixture has exact read-only summary",()=>{
  const result=parse(example);
  assert.equal(result.ok,true);
  assert.deepEqual(summarize(result),{ok:true,authority:"none",evidence:"invented_example",
    timebase:"abstract_tick",ticks:4,spent_credits:5,completed:3,illustrative_joules:10,held_or_unknown:2});
  assert.ok(Object.isFrozen(result.view.timeline)&&Object.isFrozen(result.view.timeline[0]));
});
test("canonical version, duplicate and malformed data are refused",()=>{
  const edits=[
    x=>x.version=2,x=>x.authority="grant",x=>x.evidence="measured",
    x=>x.command="run",x=>x.timeline[0].used_credits=17,x=>x.timeline[0].used_credits=true,
    x=>x.timeline[0].illustrative_joules=5,x=>x.timeline[1].used_credits=1,
    x=>x.timeline[1].illustrative_joules=2,x=>x.timeline[2].condition="confirmed",
    x=>x.timeline[2].tick=1,x=>x.timeline[0].extra={},x=>x.timeline=[],
    x=>x.timeline=Array(33).fill(x.timeline[0]),x=>x.timeline[0].completed_items=4
  ];
  for(const edit of edits){const data=copy();edit(data);const r=parse(JSON.stringify(data));
    assert.equal(r.ok,false);assert.equal(r.view,null);assert.equal(r.authority,"none");}
  for(const bad of [example.replace('"version":1','"version":1,"version":1'),example.replace('"tick":0','"tick":-0'),
    JSON.stringify(copy(),null,2),example+"\n","{",null, "x".repeat(8193)])
    assert.equal(parse(bad).ok,false);
  assert.equal(summarize({ok:true,view:{authority:"grant"}}).ok,false);
});
test("version negotiation no fallback, input remains isolated",()=>{
  const r=parse(example);
  assert.equal(r.view.version,1);
  assert.throws(()=>{r.view.timeline[0].used_credits=8;},TypeError);
  assert.equal(parse(example.trimEnd()).ok,true);
  assert.equal(parse(example.replace('"version":1','"version":1e0')).ok,false);
});
