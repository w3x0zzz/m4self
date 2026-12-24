import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,load,save,validate,createStorage,makePin,verifyPin,hashPin,importState,recoveryState,restorePrevious} from '../core.js';
const PRIMARY='m4self-v1', RECOVERY='m4self-before-import-v1';
function fixture(entries={}){
 const old=new Map(Object.entries(entries)), sealed=new Map(), ops=[];
 const legacy={getItem:k=>old.get(k)??null,setItem:(k,v)=>old.set(k,v),removeItem:k=>{ops.push('remove-old:'+k);old.delete(k)}};
 const bridge={vaultRead:k=>JSON.stringify({ok:true,value:sealed.get(k)??null}),vaultWrite:(k,v)=>{ops.push('write-vault:'+k);sealed.set(k,v);return true},vaultRemove:k=>{sealed.delete(k);return true}};
 return {legacy,bridge,old,sealed,ops};
}
test('legacy planner and recovery migrate then future writes stay in the native vault',()=>{
 const s=initial(),r=initial();s.tasks.push({id:'synthetic',title:'test task',note:'',area:'personal',priority:'normal',due:'',done:false});
 const f=fixture({[PRIMARY]:JSON.stringify(s),[RECOVERY]:JSON.stringify(r)});
 const storage=createStorage(f.legacy,f.bridge);
 assert.deepEqual(load(storage),s);assert.deepEqual(recoveryState(storage),r);
 assert.equal(f.old.size,0);assert.equal(f.sealed.size,2);
 assert.ok(f.ops.indexOf('write-vault:'+PRIMARY)<f.ops.indexOf('remove-old:'+PRIMARY));
 s.settings.accent='#67DDBB';save(storage,s);assert.equal(load(storage).settings.accent,'#67DDBB');assert.equal(f.old.size,0);
 importState(storage,r,s);assert.equal(load(storage).tasks.length,0);assert.equal(restorePrevious(storage).tasks.length,1);assert.equal(f.sealed.has(RECOVERY),false);
});
test('failed or unverified migration never clears old data or falls back to plaintext',()=>{
 const original=JSON.stringify(initial()), f=fixture({[PRIMARY]:original});
 f.bridge.vaultWrite=()=>false;
 const store=createStorage(f.legacy,f.bridge);
 assert.throws(()=>load(store));assert.equal(f.old.get(PRIMARY),original);
 assert.throws(()=>save(store,initial()));assert.equal(f.old.get(PRIMARY),original);
 f.bridge.vaultWrite=()=>true;assert.throws(()=>load(store));assert.equal(f.old.get(PRIMARY),original);
 f.bridge.vaultRead=()=>JSON.stringify({ok:false});assert.throws(()=>load(store));assert.equal(f.old.get(PRIMARY),original);
});
test('conflicting migration copies are not silently deleted',()=>{
 const f=fixture({[PRIMARY]:JSON.stringify(initial())});const different=initial();different.settings.currency='USD';f.sealed.set(PRIMARY,JSON.stringify(different));
 assert.throws(()=>load(createStorage(f.legacy,f.bridge)));assert.equal(f.old.size,1);
});
test('new PIN records are salted PBKDF2 and legacy PINs remain usable',async()=>{
 const a=await makePin('123456'),b=await makePin('123456');
 assert.notEqual(a,b);assert.match(a,/^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
 assert.equal(await verifyPin('123456',a),true);assert.equal(await verifyPin('123457',a),false);
 assert.equal(await verifyPin('123456',await hashPin('123456')),true);
 const s=initial();s.settings.pin=a;assert.equal(validate(s).settings.pin,a);
 await assert.rejects(makePin('1'));assert.equal(await verifyPin('123456','invalid'),false);
});
