// WarungVoice v3 — deterministic Indonesian warung ledger brain.
// Money math is NEVER delegated to an LLM. Conversation Relay does STT/TTS;
// this module parses, totals, confirms and writes. Every rupiah is testable.
export const MENU = {
  kopi:{price:5000,aliases:['kopi','coffee']}, teh:{price:3000,aliases:['es teh','teh','tea']},
  nasi:{price:10000,aliases:['nasi bungkus','nasi','rice']}, mie:{price:8000,aliases:['indomie','mie','mi','noodle']},
  gorengan:{price:1000,aliases:['gorengan','bakwan','fried snack']}, telur:{price:2500,aliases:['telur','egg']},
  gula:{price:15000,aliases:['gula','sugar']}, beras:{price:14000,aliases:['beras','rice sack']},
};
const WORDS={satu:1,dua:2,tiga:3,empat:4,lima:5,enam:6,tujuh:7,delapan:8,sembilan:9,sepuluh:10,sebelas:11,
  one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,selusin:12,dozen:12};
const QTY_SRC='(?:\\d+|'+Object.keys(WORDS).join('|')+')(?:\\s+(?:belas|puluh)(?:\\s+(?:'+Object.keys(WORDS).join('|')+'))?)?';
function qtyValue(s){
  if(!s) return 1;
  const p=s.trim().split(/\s+/);
  if(/^\d+$/.test(p[0])) return Number(p[0]);
  const base=WORDS[p[0]]??1;
  if(p[1]==='belas') return 10+base;
  if(p[1]==='puluh') return base*10+(p[2]?WORDS[p[2]]??0:0);
  return base;
}
export const fmtRp=n=>'Rp'+Number(n).toLocaleString('id-ID');
export function parseOrder(text){
  const t=' '+String(text||'').toLowerCase().replace(/[.,!?]/g,' ')+' ';
  const items=[];
  for(const [name,{price,aliases}] of Object.entries(MENU)){
    for(const a of aliases){
      const m=t.match(new RegExp('(?:('+QTY_SRC+')\\s*(?:x|kali)?\\s*)?'+a.replace(/ /g,'\\s+')+'\\b'));
      if(m){ const qty=qtyValue(m[1]);
        if(!items.find(i=>i.name===name)) items.push({name,qty,price,subtotal:qty*price});
        break; }
    }
  }
  const debt=/\b(utang|bon|catat dulu|nanti bayar|credit|tab)\b/.test(t);
  const who=(t.match(/(?:atas nama|untuk|name)\s+([a-z]+)/)||[])[1]||null;
  return {items,total:items.reduce((s,i)=>s+i.subtotal,0),debt,who};
}
const CANCEL=/\b(tidak|nggak|enggak|batal|salah|no|cancel|jangan)\b/;
const CONFIRM=/\b(ya|betul|benar|yes|oke|ok|setuju|catat)\b/;
export class WarungSession{
  constructor(ledger=[],onWrite=null){this.ledger=ledger;this.pending=null;this.onWrite=onWrite;}
  #commit(entry){const e={...entry,at:new Date().toISOString()};this.ledger.push(e);
    if(this.onWrite) this.onWrite(e); return e;}
  handle(text){
    const t=String(text||'').toLowerCase().trim();
    if(this.pending){
      // Cancel FIRST: "tidak betul" must never write (v2 bug, regression-tested).
      if(CANCEL.test(t)){this.pending=null;return 'Dibatalkan, tidak dicatat. Sebutkan ulang pesanannya.';}
      if(CONFIRM.test(t)){
        const p=this.pending; this.pending=null;
        if(p.kind==='undo'){const removed=this.ledger.pop();
          if(this.onWrite) this.onWrite({kind:'undo',removed});
          return removed?`Dihapus: transaksi terakhir ${fmtRp(Math.abs(removed.total))}.`:'Tidak ada transaksi.';}
        if(p.kind==='settle'){this.#commit({items:[],total:-p.amount,debt:true,who:p.who,kind:'settle'});
          return `Tercatat. ${p.who} membayar utang ${fmtRp(p.amount)}. Ada lagi?`;}
        const e=this.#commit(p.entry);
        return e.debt?`Tercatat. Utang ${e.who||'pelanggan'} ${fmtRp(e.total)}. Ada lagi?`
                     :`Tercatat. Penjualan ${fmtRp(e.total)}. Ada lagi?`;
      }
      return 'Maaf, jawab betul untuk mencatat, atau tidak untuk membatalkan.';
    }
    if(/hapus terakhir|batalkan terakhir|undo/.test(t)){
      if(!this.ledger.length) return 'Belum ada transaksi untuk dihapus.';
      const last=this.ledger[this.ledger.length-1];
      this.pending={kind:'undo'};
      return `Hapus transaksi terakhir ${fmtRp(Math.abs(last.total))}? Jawab betul atau tidak.`;
    }
    const settle=t.match(/(?:bayar utang|melunasi|settle)(?:\s+atas nama)?\s+([a-z]+)/)
              ||t.match(/^([a-z]+)\s+bayar utang/);
    if(settle){
      const who=settle[1];
      const owed=this.ledger.filter(e=>e.debt&&e.who===who).reduce((s,e)=>s+e.total,0);
      if(owed<=0) return `Tidak ada utang tercatat atas nama ${who}.`;
      this.pending={kind:'settle',who,amount:owed};
      return `${who} melunasi utang ${fmtRp(owed)}? Jawab betul atau tidak.`;
    }
    if(/rekap|total hari ini|summary|recap/.test(t)){
      const sales=this.ledger.filter(e=>!e.debt).reduce((s,e)=>s+e.total,0);
      const debt=this.ledger.filter(e=>e.debt).reduce((s,e)=>s+e.total,0);
      return `Rekap: ${this.ledger.length} transaksi. Penjualan ${fmtRp(sales)}. Utang tercatat ${fmtRp(debt)}.`;
    }
    if(/utang siapa|siapa.*utang|who owes/.test(t)){
      const by={}; for(const e of this.ledger.filter(e=>e.debt)) by[e.who||'pelanggan']=(by[e.who||'pelanggan']||0)+e.total;
      const rows=Object.entries(by).filter(([,v])=>v>0);
      return rows.length?rows.map(([k,v])=>`${k} ${fmtRp(v)}`).join(', ')+'.':'Tidak ada utang tercatat.';
    }
    if(/harga|berapa/.test(t)){
      const o=parseOrder(t);
      if(o.items.length) return o.items.map(i=>`${i.name} ${fmtRp(i.price)}`).join(', ')+'.';
    }
    if(/menu|daftar|jual apa/.test(t))
      return 'Menu: '+Object.entries(MENU).map(([n,m])=>`${n} ${fmtRp(m.price)}`).join(', ')+'.';
    const o=parseOrder(t);
    if(!o.items.length) return 'Maaf, belum tertangkap. Contoh: dua kopi, satu nasi, catat utang atas nama Budi.';
    this.pending={kind:'entry',entry:o};
    const list=o.items.map(i=>`${i.qty} ${i.name}`).join(', ');
    return o.debt?`Utang ${o.who||'pelanggan'}: ${list}. Total ${fmtRp(o.total)}. Betul?`
                 :`Pesanan: ${list}. Total ${fmtRp(o.total)}. Betul?`;
  }
}
export const replyFor=text=>new WarungSession().handle(text);
