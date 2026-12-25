import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,parseNbuRates,parseStatement,newStatementRows,cloudFinanceSummary,validate} from '../core.js';
test('official rates require both currencies, positive values and the same valid date',()=>{
 const rows=[{cc:'USD',rate:42.1234,exchangedate:'25.12.2026'},{cc:'EUR',rate:49.4321,exchangedate:'25.12.2026'}];
 assert.deepEqual(parseNbuRates(rows),{rates:{UAH:1,USD:42.1234,EUR:49.4321},rateDate:'2026-12-25',rateSource:'NBU'});
 assert.throws(()=>parseNbuRates(rows.slice(0,1)));assert.throws(()=>parseNbuRates([rows[0],{...rows[1],rate:0}]));
});
test('Ukrainian statement preserves currencies, duplicate occurrences, and signs',()=>{
 const input='Дата операції;Опис;Сума;Валюта\n25.12.2026;"Магазин; тест";-1 234,56;UAH\n25.12.2026;"Магазин; тест";-1 234,56;UAH\n2026-12-24;Повернення;12,50;EUR';
 const rows=parseStatement(input);assert.equal(rows.length,3);assert.equal(rows[0].amount,1234.56);assert.equal(rows[0].type,'expense');assert.equal(rows[2].currency,'EUR');assert.equal(rows[2].type,'income');
 const s=initial();s.transactions=rows;assert.doesNotThrow(()=>validate(s));
 assert.equal(newStatementRows([],rows).length,3);assert.equal(newStatementRows(rows,parseStatement(input)).length,0);assert.equal(newStatementRows(rows.slice(0,1),parseStatement(input)).length,2);
});
test('statement rejects bad dates, unknown currency, and unclear amounts',()=>{
 assert.throws(()=>parseStatement('date,description,amount,currency\n2026-02-31,test,-5,USD'));assert.throws(()=>parseStatement('date,description,amount,currency\n2026-12-25,test,-5,PLN'));assert.throws(()=>parseStatement('date;description;amount\n2026-12-25;test;abc'));
});
test('cloud finance uses aggregate amounts only, with no names or diary',()=>{
 const s=initial();s.settings.profile={name:'private-name'};s.diary=[{text:'private-diary'}];s.transactions=parseStatement('date,description,amount\n2026-12-25,private-merchant 1234567890123456,-50');
 assert.ok(s.transactions[0].title.includes('[номер]'));const report=cloudFinanceSummary(s);assert.match(report,/50\.00/);assert.doesNotMatch(report,/private|1234567890123456/);
});
test('cloud prompt contains only explicit cloud chat turns, no local data',async()=>{
 const {buildCloudMessages}=await import('../core.js');
 const m=buildCloudMessages('Объясни формулу',[{role:'user',text:'private-name',local:true},{role:'assistant',text:'private-finance'},{role:'assistant',text:'previous cloud answer',cloudContext:true},{role:'user',text:'private-bank-summary',cloudContext:false}],'chat');
 assert.equal(m.at(-1).content,'Объясни формулу');assert.match(JSON.stringify(m),/previous cloud answer/);assert.doesNotMatch(JSON.stringify(m),/private-/);
});
