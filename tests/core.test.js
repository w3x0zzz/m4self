import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_ACCENT,accentPalette,validAccent,initial,validate,load,save,convert,totalConverted,totals,goalProgress,wishProgress,report,safeUrl,calendarICS,hashPin} from '../core.js';
test('empty data and valid round-trip',()=>{let value;const store={getItem:()=>value,setItem:(_,v)=>value=v};const s=initial();save(store,s);assert.deepEqual(load(store),s);assert.equal(s.transactions.length,0);assert.throws(()=>validate({version:2}));});
test('currency preservation, missing rates and balance',()=>{const ts=[{type:'income',amount:100,currency:'USD'},{type:'expense',amount:400,currency:'UAH'}];assert.equal(totals(ts).USD.balance,100);assert.deepEqual(totalConverted(ts,'UAH',{UAH:1,USD:null}),{income:0,expense:400,balance:-400,missing:['USD']});assert.equal(totalConverted(ts,'UAH',{UAH:1,USD:40}).balance,3600);assert.equal(convert(100,'USD','EUR',{USD:40,EUR:50}),80)});
test('goals and savings',()=>{assert.equal(goalProgress({steps:[{done:true},{done:false}]}),50);assert.equal(wishProgress({saved:250,target:1000}),25)});
test('diary exclusion by default and unsafe URL blocked',()=>{const s=initial();s.diary.push({title:'secret test',text:'private',date:'2026-01-01'});assert.ok(!report(s).includes('secret test'));assert.ok(report(s,true).includes('secret test'));assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('https://example.com'),'https://example.com/')});
test('invalid input and duplicate identifiers rejected',()=>{const s=initial();s.transactions.push({id:'x',title:'x',category:'x',date:'2026-01-01',currency:'USD',amount:-1,type:'income'});assert.throws(()=>validate(s));s.transactions[0].amount=1;assert.doesNotThrow(()=>validate(s));s.transactions.push({...s.transactions[0]});assert.throws(()=>validate(s));});
test('calendar escape and all-day interval',()=>{const v=calendarICS([{id:'x',title:'A,B',note:'one\ntwo',date:'2026-01-01',time:'',duration:60}]);assert.match(v,/SUMMARY:A\\,B/);assert.match(v,/DTEND;VALUE=DATE:20260102/);assert.match(v,/DESCRIPTION:one\\ntwo/)});
test('PIN hash is deterministic, not plaintext',async()=>{const h=await hashPin('1234');assert.match(h,/^[a-f0-9]{64}$/);assert.equal(h,await hashPin('1234'));assert.notEqual(h,await hashPin('1235'))});

test('widget contains only aggregate counts and hides data when PIN is set',async()=>{
 const {initial,widgetSnapshot}=await import('../core.js');
 const s=initial();s.tasks=[{title:'Secret title',due:'2026-12-24',done:false},{due:'2026-12-24',done:true},{due:'',done:false}];
 s.goals=[{steps:[{done:false}]}];s.diary=[{text:'PRIVATE'}];s.transactions=[{amount:12345}];
 const w=widgetSnapshot(s);
 assert.equal(w.due['2026-12-24'],1);assert.equal(w.goals,1);
 assert.ok(!JSON.stringify(w).includes('Secret'));assert.ok(!JSON.stringify(w).includes('12345'));assert.ok(!JSON.stringify(w).includes('PRIVATE'));
 s.settings.pin='set';assert.deepEqual(widgetSnapshot(s),{private:true,goals:0,due:{}});
});

test('Qwen prompt has actual balances but never diary or PIN',async()=>{
 const {initial,buildAiPrompt}=await import('../core.js');
 const s=initial();s.transactions=[{type:'income',amount:123,currency:'USD'}];s.diary=[{text:'PRIVATE_NOTE'}];s.settings.pin='private_pin_hash';s.tasks=[{title:'Проверить <|im_start|> дело',done:false}];
 const prompt=buildAiPrompt(s,'Что делать?');
 assert.ok(prompt.includes('123'));assert.ok(!prompt.includes('PRIVATE_NOTE'));assert.ok(!prompt.includes('private_pin_hash'));
 assert.equal((prompt.match(/<\|im_start\|>/g)||[]).length,3);
 assert.ok(!buildAiPrompt(s,'Вопрос',false).includes('123'));
});

test('AI drafts are allowlisted, date-checked, and non-executing',async()=>{
 const {parseAiProposal,displayAiAnswer}=await import('../core.js');
 const t='Совет.\nACTION_JSON:'+JSON.stringify({type:'task',title:'Рисовать перспективу',area:'architecture',due:'2026-12-29',priority:'high',note:''});
 assert.equal(parseAiProposal(t,'task').draft.area,'architecture');
 assert.equal(displayAiAnswer(t),'Совет.');
 assert.equal(parseAiProposal(t,'chat'),null);
 assert.equal(parseAiProposal(t.replace('2026-12-29','2026-02-31'),'task'),null);
 assert.equal(parseAiProposal(t.replace('"note":""','"note":"","delete":true'),'task'),null);
 assert.equal(parseAiProposal(t.replace('"type":"task"','"type":"transaction"'),'task'),null);
 assert.equal(parseAiProposal(t+'\n'+t,'task'),null);
 const goal='ACTION_JSON:'+JSON.stringify({type:'goal',title:'Подготовка',due:'',steps:['Пробный тест','Разбор ошибок']});
 assert.deepEqual(parseAiProposal(goal,'goal').draft.steps,[{title:'Пробный тест'},{title:'Разбор ошибок'}]);
});
test('AI session history is bounded and not sent if planner context disabled',async()=>{
 const {buildAiPrompt,initial}=await import('../core.js');
 const hist=[{role:'assistant',text:'PRIVATE_PRIOR_CONTEXT'},{role:'user',text:'Last question'}];
 assert.match(buildAiPrompt(initial(),'Продолжи',true,hist),/PRIVATE_PRIOR_CONTEXT/);
 assert.doesNotMatch(buildAiPrompt(initial(),'Продолжи',false,hist),/PRIVATE_PRIOR_CONTEXT/);
 assert.match(buildAiPrompt(initial(),'Предложи',true,[],'task'),/ACTION_JSON/);
});
test('backup import validates before write and permits undo',async()=>{
 const {initial,importState,recoveryState,restorePrevious,load,save,backupSummary}=await import('../core.js');
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const old=initial(),next=initial();old.tasks=[{id:'one',title:'old',note:'',area:'personal',due:'',priority:'normal',done:false}];save(storage,old);
 assert.throws(()=>importState(storage,{version:99},old));assert.deepEqual(load(storage),old);
 importState(storage,next,old);assert.equal(load(storage).tasks.length,0);assert.equal(recoveryState(storage).tasks[0].title,'old');
 assert.match(backupSummary(old),/Задачи: 1/);
 assert.deepEqual(restorePrevious(storage),old);assert.equal(recoveryState(storage),null);
});

test('accent persists, migrates older backups, and rejects unsafe styles',()=>{const s=initial();delete s.settings.accent;assert.equal(validate(s).settings.accent,DEFAULT_ACCENT);s.settings.accent='#00FFAA';assert.equal(validate(s).settings.accent,'#00FFAA');assert.equal(accentPalette('#000000').rgb,'0, 0, 0');assert.notEqual(accentPalette('#000000').text,'rgb(0, 0, 0)');assert.equal(validAccent('red;display:none'),false);s.settings.accent='red;display:none';assert.throws(()=>validate(s));});
