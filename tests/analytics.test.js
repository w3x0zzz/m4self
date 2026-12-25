import test from 'node:test';
import assert from 'node:assert/strict';
import {categoryBreakdown,ringSegments,monthly} from '../core.js';
const tx=(category,amount,currency='UAH',type='expense',date='2026-12-01')=>({category,amount,currency,type,date});
test('category breakdown respects direction, month, original currency and missing rates',()=>{
 const rows=[tx('Еда',100),tx('Еда',2,'USD'),tx('Транспорт',50),tx('Другое',4,'EUR'),tx('Доход',500,'UAH','income'),tx('Старое',1000,'UAH','expense','2026-11-30')];
 const rates={UAH:1,USD:40,EUR:null},m=monthly(rows,'2026-12');
 const exp=categoryBreakdown(m,'UAH',rates);
 assert.equal(exp.total,230);assert.deepEqual(exp.entries.map(x=>[x.name,x.value]),[['Еда',180],['Транспорт',50]]);assert.deepEqual(exp.missing,['EUR']);
 assert.equal(categoryBreakdown(m,'UAH',rates,'income').total,500);
 assert.equal(categoryBreakdown(m,'USD',rates).total,5.75);
 const seg=ringSegments(exp.entries,exp.total);
 assert.ok(Math.abs(seg.reduce((n,x)=>n+x.percent,0)-100)<1e-8);
 assert.ok(seg[0].end<seg[1].start);assert.ok(seg[0].start>=0&&seg.at(-1).end<=360);
});
test('ring empty, single category, tiny segments and grouped categories retain exact totals',()=>{
 const rates={UAH:1};
 assert.deepEqual(ringSegments([],0),[]);
 const one=categoryBreakdown([tx('Еда',25)],'UAH',rates);
 assert.deepEqual(ringSegments(one.entries,one.total).map(x=>[x.start,x.end,x.percent]),[[0,360,100]]);
 const many=categoryBreakdown(Array.from({length:14},(_,i)=>tx('Категория '+i,i+1)), 'UAH',rates);
 assert.equal(many.entries.length,8);assert.equal(many.entries.at(-1).children.length,7);
 assert.equal(many.total,many.entries.reduce((n,x)=>n+x.value,0));
 const tiny=categoryBreakdown([tx('Большая',1e7),tx('Малая',.01)],'UAH',rates);
 const seg=ringSegments(tiny.entries,tiny.total);assert.ok(seg[1].end>seg[1].start);
});
