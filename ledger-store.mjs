// Append-only JSONL persistence: one line per committed entry, keyed by caller.
// Prototype-grade by design; production swap is one table with the same shape.
import fs from 'node:fs';
export function openLedger(file){
  let rows=[];
  try{ rows=fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l))
    .filter(e=>e.kind!=='undo'); }catch{ /* first run */ }
  return { rows, append:e=>fs.appendFileSync(file,JSON.stringify(e)+'\n') };
}
