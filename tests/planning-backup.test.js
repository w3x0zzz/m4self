import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,smartDayPlan,savingsForecast,encryptBackup,decryptBackup} from '../core.js';
test('smart plan uses gaps and prioritizes overdue tasks without modifying records',()=>{
 const s=initial(),now=new Date(2026,11,25,10,7);
 s.events=[{id:'e',title:'Meeting',date:'2026-12-25',time:'10:30',duration:60}];
 s.tasks=[{id:'a',title:'Regular',due:'',done:false},{id:'b',title:'Important',due:'2026-12-24',priority:'high',done:false},{id:'c',title:'Future',due:'2026-12-26',done:false}];
 const snapshot=JSON.stringify(s),p=smartDayPlan(s,now);
 assert.equal(p.schedule.length,1);assert.deepEqual(p.suggestions.map(x=>x.id),['b','a']);
 assert.ok(p.suggestions.every(x=>x.start>=p.schedule[0].end&&x.end>x.start));
 assert.equal(JSON.stringify(s),snapshot);assert.equal(smartDayPlan(s,new Date(2026,11,25,21)).suggestions[0].start,null);
});
test('forecast handles hypothetical payments and completed wishes',()=>{
 const now=new Date(2026,11,25);
 assert.deepEqual(savingsForecast({target:1500,saved:300},300,now),{remaining:1200,months:4,month:'2027-04'});
 assert.equal(savingsForecast({target:100,saved:100},20,now).months,0);
 assert.equal(savingsForecast({target:100,saved:0},0,now),null);
});
test('password backup authenticates content, randomizes encryption and rejects wrong password',async()=>{
 const s=initial();s.settings.profile={name:'SYNTHETIC_PRIVATE_NAME',focus:'personal',goal:'',style:'brief'};
 const pass='synthetic-long-password',a=await encryptBackup(s,pass),b=await encryptBackup(s,pass);
 assert.notEqual(a.salt,b.salt);assert.notEqual(a.ciphertext,b.ciphertext);
 assert.ok(!JSON.stringify(a).includes('SYNTHETIC_PRIVATE_NAME'));
 assert.equal((await decryptBackup(a,pass)).settings.profile.name,s.settings.profile.name);
 await assert.rejects(decryptBackup(a,'wrong-password'));
 const changed={...a,ciphertext:(a.ciphertext[0]==='A'?'B':'A')+a.ciphertext.slice(1)};
 await assert.rejects(decryptBackup(changed,pass));
 await assert.rejects(encryptBackup(s,'short'));
});
