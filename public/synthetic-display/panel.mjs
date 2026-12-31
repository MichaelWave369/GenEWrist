/** Transient local display panel; never reads or changes the application model. */
import {parseSyntheticDisplay,summarizeSyntheticDisplay} from "./synthetic-view.mjs";
const LIMIT_BYTES=8192;
export function mountSyntheticPanel(root,{resetSources=[],closeSource=null}={}) {
  const input=root.querySelector("[data-display-file]");
  const status=root.querySelector("[data-display-status]");
  const output=root.querySelector("[data-display-output]");
  const clearButton=root.querySelector("[data-display-clear]");
  let generation=0;
  const reset=()=>{
    generation++;
    input.value="";
    output.textContent="";
    status.textContent="No invented example loaded. Authority: none.";
  };
  const load=async()=>{
    const now=++generation;
    output.textContent="";
    status.textContent="Reading local example only…";
    const file=input.files?.[0];
    if(!file){reset();return;}
    try{
      if(!Number.isSafeInteger(file.size)||file.size<1||file.size>LIMIT_BYTES)
        throw Error("File size refused");
      const bytes=await file.arrayBuffer();
      if(now!==generation)return;
      if(bytes.byteLength!==file.size)throw Error("File size mismatch");
      const result=parseSyntheticDisplay(new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes));
      if(!result.ok)throw Error(result.reason);
      const view=summarizeSyntheticDisplay(result);
      if(!view.ok)throw Error(view.reason);
      const rows=result.view.timeline.map(r=>
        [r.tick,r.condition,r.offered_credits,r.used_credits,r.completed_items,r.illustrative_joules].join(" | "));
      output.textContent=[
        "Tick | observation | offered credits | used credits | completed | illustrative J",
        ...rows,
        "",
        "Totals: "+view.spent_credits+" used credits; "+view.completed+" completed; "+
          view.illustrative_joules+" illustrative J; "+view.held_or_unknown+" held or unknown."
      ].join("\n");
      status.textContent="Invented example only · not measured · Authority: none.";
    }catch{
      if(now!==generation)return;
      output.textContent="";
      input.value="";
      status.textContent="Refused: unsupported or invalid synthetic display file. No data loaded.";
    }
  };
  input.addEventListener("change",load);
  clearButton.addEventListener("click",reset);
  root.addEventListener("toggle",()=>{if(!root.open)reset();});
  closeSource?.addEventListener("close",reset);
  // Attribute observation also clears synchronously queued close/collapse changes
  // when animations or background-tab event timing defers native close events.
  if(typeof MutationObserver==="function"){
    const observer=new MutationObserver(records=>{
      if(records.some(r=>r.oldValue!==null||!r.target.open))reset();
    });
    const options={attributes:true,attributeFilter:["open"],attributeOldValue:true};
    observer.observe(root,options);
    if(closeSource)observer.observe(closeSource,options);
  }
  for(const source of resetSources)source?.addEventListener("click",reset);
  reset();
  return Object.freeze({reset});
}
