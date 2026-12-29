import test from 'node:test'; import assert from 'node:assert';
import { parseOrder, WarungSession } from './agent-logic.mjs';
test('word numbers + total',()=>{const o=parseOrder('dua kopi satu nasi');assert.equal(o.total,20000);});
test('debt + name',()=>{const o=parseOrder('3 gorengan utang atas nama budi');assert.equal(o.debt,true);assert.equal(o.who,'budi');assert.equal(o.total,3000);});
test('confirm writes ledger, cancel does not',()=>{const s=new WarungSession();
  s.handle('satu teh');s.handle('tidak');assert.equal(s.ledger.length,0);
  s.handle('satu teh');s.handle('betul');assert.equal(s.ledger.length,1);assert.match(s.handle('rekap'),/Rp3\.000/);});
test('unknown asks again, never invents a sale',()=>{const s=new WarungSession();assert.match(s.handle('halo'),/belum tertangkap/);assert.equal(s.ledger.length,0);});
test('"tidak betul" cancels, never writes (v2 regression)',()=>{const s=new WarungSession();
  s.handle('dua kopi');assert.match(s.handle('tidak betul'),/Dibatalkan/);assert.equal(s.ledger.length,0);});
test('compound numbers: dua belas / dua puluh lima',()=>{
  assert.equal(parseOrder('dua belas gorengan').total,12000);
  assert.equal(parseOrder('dua puluh lima gorengan').total,25000);});
test('settle debt zeroes the balance only after confirm',()=>{const s=new WarungSession();
  s.handle('tiga gorengan catat utang atas nama Budi');s.handle('ya');
  assert.match(s.handle('bayar utang atas nama budi'),/melunasi/);
  assert.match(s.handle('utang siapa saja'),/belum tertangkap|jawab betul/); // pending guard
  s.handle('betul');assert.match(s.handle('utang siapa saja'),/Tidak ada utang/);});
test('undo removes last entry only after confirm',()=>{const s=new WarungSession();
  s.handle('satu kopi');s.handle('betul');
  assert.match(s.handle('hapus terakhir'),/Hapus transaksi/);s.handle('tidak');
  assert.equal(s.ledger.length,1);
  s.handle('hapus terakhir');s.handle('betul');assert.equal(s.ledger.length,0);});
test('price and menu queries write nothing',()=>{const s=new WarungSession();
  assert.match(s.handle('harga kopi berapa'),/Rp5\.000/);
  assert.match(s.handle('menu'),/kopi Rp5\.000/);assert.equal(s.ledger.length,0);});
test('onWrite persistence hook fires once per commit',()=>{const rows=[];
  const s=new WarungSession([],e=>rows.push(e));
  s.handle('satu nasi');s.handle('betul');assert.equal(rows.length,1);assert.equal(rows[0].total,10000);});
