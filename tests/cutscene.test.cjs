const test=require('node:test');const assert=require('node:assert/strict');
const C=require('../src/cutscene.js');
test('opening cutscene presents the teams and ends with Bento',()=>{
 const lines=C.SCRIPTS.abertura;const last=lines[lines.length-1];
 assert.equal(last.who,'bento');assert.match(last.text,/Tomem cuidado e que comece a Batalha das Estrelas!/);
 for(const team of ['rua','valeskas','craques','topo','canarios'])assert.ok(lines.some(l=>l.team===team),team);
 assert.ok(lines.some(l=>/dez bandeiras/i.test(l.text)));
});
test('advance completes the line, then moves on; skip ends it',()=>{
 const c=C.create('abertura');c.step(1/60,{});assert.ok(c.shown<c.line.text.length);
 c.step(1/60,{advance:true});assert.equal(c.shown,c.lines[0].text.length);assert.equal(c.index,0);
 c.step(1/60,{advance:true});assert.equal(c.index,1);
 let n=0;while(!c.done&&n++<100000)c.step(1/30,{});assert.ok(c.done,'plays to the end on its own');
 const d=C.create('abertura');d.skip();assert.ok(d.done);
});
