import { WarungSession } from './agent-logic.mjs';
const s=new WarungSession();
for(const line of ['dua kopi satu nasi','betul','tiga gorengan catat utang atas nama Budi','ya','rekap','utang siapa saja'])
  console.log('CALLER:',line,'\nAGENT :',s.handle(line));
console.log('LEDGER:',JSON.stringify(s.ledger,null,1));
