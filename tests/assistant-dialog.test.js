import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,buildAiPrompt,resolveAiMode,localAppGuide,weakAiReply} from '../core.js';
test('conversational questions do not get irrelevant action formats, dates or repeated greeting',()=>{
 const state=initial(),q='Ну да помоги, я просто хз что и куда';
 const prompt=buildAiPrompt(state,q,true,[{role:'user',text:'Привет'},{role:'assistant',text:'Привет! 2026-12-25.'}], 'auto');
 assert.doesNotMatch(prompt,/ACTION_JSON|2026-12-25/);
 assert.match(prompt,/<\|im_start\|>user\nПривет<\|im_end\|>/);
 assert.match(prompt,/<\|im_start\|>user\nНу да помоги, я просто хз что и куда \/no_think<\|im_end\|>/);
 assert.match(localAppGuide(q),/деньги и покупки/);
 assert.ok(weakAiReply('Привет! 2026-12-25.','Ну помоги мне'));
 assert.ok(!weakAiReply('Привет!','Привет'));
 assert.equal(localAppGuide('Объясни что такое архитектура'),null);
});
test('auto action routing uses one schema and retains clean role-separated history',()=>{
 const history=[{role:'user',text:'Я рисую'},{role:'assistant',text:'Начни с перспективы'}];
 const q='Добавь событие на завтра: рисовать';
 assert.equal(resolveAiMode(q),'event');
 const prompt=buildAiPrompt(initial(),q,true,history,'auto');
 assert.match(prompt,/<\|im_start\|>assistant\nНачни с перспективы<\|im_end\|>/);
 assert.match(prompt,/"type":"event"/);
 assert.doesNotMatch(prompt,/"type":"task"/);
});

test('reported informal app question uses factual guide instead of generic definition',()=>{
 const q='Ку, расскажи про приложение это';
 assert.match(localAppGuide(q),/m4self.*планировщик/);
 assert.match(localAppGuide(q),/календарь/);
 assert.equal(localAppGuide('Расскажи, как учить математику'),null);
 assert.equal(resolveAiMode('Как добавить задачу?'),'chat');
 assert.ok(weakAiReply('Приложение это — это программа.',q));
});
test('planner context includes upcoming events, real local replies and never private analysis or diary',()=>{
 const s=initial();
 s.events=[{title:'Synthetic scheduled drawing',date:'2099-12-25',time:'13:00'}];
 s.diary=[{title:'DIARY_SECRET',text:'PRIVATE_BODY'}];
 const h=[{role:'user',text:'SECRET_ANALYSIS',privateTurn:true},{role:'assistant',text:'SECRET_RESPONSE',privateTurn:true},{role:'user',text:'Кто ты?'},{role:'assistant',text:'Помощник m4self, LOCAL_CONTEXT',local:true}];
 const prompt=buildAiPrompt(s,'А что ещё умеешь?',true,h,'auto');
 assert.match(prompt,/m4self — личный планировщик/);
 assert.match(prompt,/Synthetic scheduled drawing/);
 assert.match(prompt,/LOCAL_CONTEXT/);
 assert.doesNotMatch(prompt,/SECRET_ANALYSIS|SECRET_RESPONSE|DIARY_SECRET|PRIVATE_BODY|ACTION_JSON/);
});
