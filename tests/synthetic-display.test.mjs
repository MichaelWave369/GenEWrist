import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mountSyntheticPanel} from "../public/synthetic-display/panel.mjs";
class Element{
  constructor(){this.events=new Map();this.textContent="";this.value="";this.open=true;this.files=[];}
  addEventListener(n,f){this.events.set(n,f);}
  fire(n){return this.events.get(n)?.();}
}
function setup(){
  const input=new Element(),status=new Element(),output=new Element(),clear=new Element();
  const root=new Element(),resetSource=new Element(),closeSource=new Element();
  const mapping={"[data-display-file]":input,"[data-display-status]":status,
    "[data-display-output]":output,"[data-display-clear]":clear};
  root.querySelector=s=>mapping[s];
  mountSyntheticPanel(root,{resetSources:[resetSource],closeSource});
  return {input,status,output,clear,root,resetSource,closeSource};
}
const example=readFileSync(new URL("../public/synthetic-display/example.json",import.meta.url));
const file=bytes=>({size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer});
test("only local invented example display; malformed clears previous output",async()=>{
  const x=setup();x.input.files=[file(example)];await x.input.fire("change");
  assert.match(x.status.textContent,/Authority: none/);
  assert.match(x.output.textContent,/5 used credits; 3 completed; 10 illustrative J/);
  x.input.files=[file(Buffer.from('{"version":2}'))];await x.input.fire("change");
  assert.match(x.status.textContent,/Refused/);assert.equal(x.output.textContent,"");
  x.input.files=[file(Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),example]))];
  await x.input.fire("change");
  assert.match(x.status.textContent,/Refused/);
  assert.equal(x.output.textContent,"");
  x.input.files=[file(Buffer.alloc(8193))];await x.input.fire("change");
  assert.match(x.status.textContent,/Refused/);
});
test("clear, close, reset, collapse cancel even an in-flight read",async()=>{
  for(const action of ["clear","closeSource","resetSource","root"]){
    const x=setup();let finish;
    x.input.files=[{size:example.length,arrayBuffer:()=>new Promise(r=>finish=r)}];
    const loading=x.input.fire("change");
    if(action==="root"){x.root.open=false;x.root.fire("toggle");}
    else x[action].fire(action==="closeSource"?"close":"click");
    finish(Uint8Array.from(example).buffer);await loading;
    assert.match(x.status.textContent,/No invented example/);assert.equal(x.output.textContent,"");
  }
});
