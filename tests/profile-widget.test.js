import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,validate,widgetSnapshot,quickDraft,parseAiProposal,buildAiPrompt,dayKey} from '../core.js';
test('local profile migrates and contextual preferences are opt-in',()=>{
 const s=initial();delete s.settings.profile;delete s.settings.widgetDetails;
 assert.equal(validate(s).settings.profile,null);
 s.settings.profile={name:'Synthetic',focus:'architecture',goal:'Test drawing',style:'brief'};
 assert.equal(validate(s).settings.profile.focus,'architecture');
 assert.match(buildAiPrompt(s,'test',true),/Synthetic/);
 assert.doesNotMatch(buildAiPrompt(s,'test',false),/Synthetic|Test drawing/);
 s.settings.profile.focus='unknown';assert.throws(()=>validate(s));
});
test('schedule widget includes titles only with opt-in and no PIN',()=>{
 const s=initial(),now=new Date(2026,11,25,12);
 s.events.push({id:'e',title:'Synthetic appointment',date:dayKey(now),time:'13:00',duration:60,note:''});
 s.tasks.push({id:'t',title:'Never show task title',due:dayKey(now),area:'personal',done:false,priority:'normal',note:''});
 assert.doesNotMatch(JSON.stringify(widgetSnapshot(s,now)),/Synthetic appointment/);
 s.settings.widgetDetails=true;
 const w=widgetSnapshot(s,now);assert.equal(w.schedule[0].title,'Synthetic appointment');
 assert.equal(w.schedule[0].end-w.schedule[0].start,3600000);
 assert.doesNotMatch(JSON.stringify(w),/Never show task title/);
 s.settings.pin='f'.repeat(64);assert.deepEqual(widgetSnapshot(s,now),{private:true,goals:0,due:{}});
});
test('clear scheduling commands produce editable, exact date/time drafts',()=>{
 const now=new Date(2026,11,25,12);
 assert.deepEqual(quickDraft('запланируй завтра в 15:00: Рисование',now),{kind:'events',draft:{title:'Рисование',date:'2026-12-26',time:'15:00',duration:60,note:''}});
 assert.equal(quickDraft('добавь завтра: Задача',now).draft.due,'2026-12-26');
 assert.equal(quickDraft('запланируй завтра в 99:00: Ошибка',now),null);
 assert.equal(quickDraft('как составить план'),null);
});
test('assistant allows only validated new event, transaction and wishlist drafts',()=>{
 const line=x=>'ACTION_JSON:'+JSON.stringify(x);
 const event={type:'event',title:'Test',date:'2026-12-26',time:'15:00',duration:60,note:''};
 assert.equal(parseAiProposal(line(event),'auto').kind,'events');
 assert.equal(parseAiProposal(line({...event,time:'25:00'}),'auto'),null);
 assert.equal(parseAiProposal(line({...event,id:'existing'}),'auto'),null);
 assert.equal(parseAiProposal(line(event),'chat'),null);
 const tx={type:'transaction',title:'Test',direction:'expense',category:'test',amount:20,currency:'EUR',date:'2026-12-25'};
 assert.equal(parseAiProposal(line(tx),'auto').draft.amount,20);
 assert.equal(parseAiProposal(line({...tx,amount:-20}),'auto'),null);
 const wish={type:'wish',title:'Test',target:100,currency:'UAH',url:'',priority:'normal'};
 assert.equal(parseAiProposal(line(wish),'auto').kind,'wishes');
 assert.equal(parseAiProposal(line({...wish,url:'javascript:alert(1)'}),'auto'),null);
});
