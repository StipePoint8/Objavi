const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const cache = new Map();
function moduleAt(name) {
  const file = path.resolve(__dirname,'../lib',name+'.ts');
  if(cache.has(file))return cache.get(file);
  const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const m={exports:{}};cache.set(file,m.exports);
  new Function('exports','require','module',js)(m.exports,name=>name.startsWith('./')?moduleAt(name.slice(2)):require(name),m);
  return m.exports;
}
const v=moduleAt('validation'),t=moduleAt('timezone'),g=moduleAt('growth');
let checks=0;
function check(label,fn){fn();checks++;console.log('PASS '+label);}
check('Gregorian invalid date rejected',()=>assert.throws(()=>v.dateValue('2026-02-30')));
check('Leap day accepted',()=>assert.equal(v.dateValue('2028-02-29'),'2028-02-29'));
check('Invalid month rejected',()=>assert.throws(()=>v.dateValue('2026-99-01')));
check('15-minute booking boundaries enforced',()=>assert.throws(()=>v.minuteValue('09:02')));
check('Nonexistent Zagreb DST time rejected',()=>assert.throws(()=>t.salonInstant('2026-03-29',150)));
check('Ambiguous Zagreb DST time rejected',()=>assert.throws(()=>t.salonInstant('2026-10-25',150)));
check('Summer Zagreb wall time conversion',()=>assert.equal(new Date(t.salonInstant('2026-06-10',540)).toISOString(),'2026-06-10T07:00:00.000Z'));
check('Winter Zagreb wall time conversion',()=>assert.equal(new Date(t.salonInstant('2026-12-10',540)).toISOString(),'2026-12-10T08:00:00.000Z'));
check('CSV quotes and Croatian diacritics retained',()=>{const r=v.parseCsv('datum,pocetak,kraj,klijent,telefon,usluga,djelatnik\n2026-09-08,09:00,10:00,"Ćosić, Ana",,Lak,Iva');assert.equal(r[0].client,'Ćosić, Ana');assert.equal(r[0].reviewed,false);});
check('Unclosed CSV quotes rejected',()=>assert.throws(()=>v.parseCsv('datum,pocetak,kraj,klijent,usluga,djelatnik\n"bad')));
check('Unsafe destination scheme rejected',()=>assert.throws(()=>v.bookingUrl('javascript:alert(1)')));
check('URL credentials rejected',()=>assert.throws(()=>v.bookingUrl('https://user:secret@example.com')));
check('Missing analytics stay unknown',()=>{const m=g.reportMetrics({spend:null,clicks:0,impressions:0,inquiries:null,attended:null,reach:0});assert.equal(m.cpc,null);assert.equal(m.ctr,null);assert.equal(m.frequency,null);});
check('Real zero spend remains zero cost',()=>assert.equal(g.reportMetrics({spend:0,clicks:20,impressions:200,inquiries:2,attended:1,reach:100}).cpc,0));
check('Analytics formulas use the selected report',()=>{const m=g.reportMetrics({spend:10000,clicks:100,impressions:2000,inquiries:10,attended:5,reach:1000});assert.equal(m.ctr,5);assert.equal(m.cpa,2000);assert.equal(m.frequency,2);});
console.log(checks+' domain checks passed.');
