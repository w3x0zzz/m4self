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
