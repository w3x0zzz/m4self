import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,planInsert,safeBatch,balanceSeries,dailyPlan,localSummary} from '../core.js';
const now=new Date(2026,0,31,12,30);
test('batch saves all or nothing; rejects duplicate and invalid commands',()=>{
 const s=initial(),batch=safeBatch('добавь сегодня: дело\nзапланируй завтра в 09:00: урок',now);
 const {next}=planInsert(s,batch);
 assert.equal(next.events[0].date,'2026-02-01');assert.equal(s.tasks.length,0);
 assert.equal(planInsert(next,batch),null);
 assert.equal(safeBatch('добавь сегодня: кино; неизвестно',now),null);
 assert.equal(safeBatch('добавь завтра в 25:00: тест',now),null);
 assert.equal(safeBatch('добавь завтра: кино;'.repeat(9),now),null);
 assert.equal(planInsert(s,[{kind:'transactions',draft:{}}]),null);
});
test('chart includes opening balance, excludes future and flags missing rates',()=>{
 const s=initial();s.transactions=[['2025-12-01',100,'UAH','income'],['2026-01-30',25,'UAH','expense'],['2026-02-01',500,'UAH','income'],['2026-01-26',10,'USD','income']].map(([date,amount,currency,type])=>({date,amount,currency,type}));
 const t=balanceSeries(s,7,now);assert.equal(t.points[0].value,100);assert.equal(t.points.at(-1).value,75);assert.equal(t.change,-25);assert.deepEqual(t.missing,['USD']);
});
test('day selection respects priority, time and completion',()=>{
 const s=initial();s.tasks=[{title:'A',done:true},{title:'B',priority:'normal'},{title:'C',priority:'high'}];s.events=['09:00','13:00'].map(time=>({time,date:'2026-01-31',title:time}));
 assert.equal(dailyPlan(s,now).tasks[0].title,'C');
 assert.match(localSummary(s,'Сколько у меня задач?',now),/— 2/);
 assert.doesNotMatch(localSummary(s,'План на день',now),/09:00/);
});
