import test from 'node:test';
import assert from 'node:assert/strict';
test('all views render from blank device data, without a DOM engine',async()=>{
 const nodes=new Map();
 const get=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',hidden:true,addEventListener(){}});return nodes.get(sel)};
 const handlers={};
 globalThis.document={querySelector:get,addEventListener:(k,fn)=>handlers[k]=fn};
 globalThis.window={addEventListener(){},location:{hash:''},scrollTo(){}};
 globalThis.location=window.location;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null,setItem(){}}});
 await import('../app.js');
 for(const p of ['home','calendar','tasks','goals','finance','wishes','study','architecture','work','media','statistics','diary','assistant','settings','more']){
  await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'nav',page:p}})}});
  assert.match(get('#main').innerHTML,/<h1>[^<]+<\/h1>/,p);
 }
 assert.match(get('#mobile-nav').innerHTML,/data-page="finance"/);
 // Opening CRUD forms must render expected fields in dialog.
 Object.assign(get('#modal'),{open:false,showModal(){this.open=true},close(){this.open=false}});
 for(const k of ['tasks','goals','events','transactions','budgets','wishes','diary']){
  await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'add',kind:k}})}});
  assert.match(get('#modal-body').innerHTML,/id="edit-form"/,k);
  assert.match(get('#modal-body').innerHTML,/name="title"/,k);
 }
});
