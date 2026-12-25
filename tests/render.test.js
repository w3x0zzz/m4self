import test from 'node:test';
import assert from 'node:assert/strict';
test('all views render from blank device data, without a DOM engine',async()=>{
 const nodes=new Map(), navStyle=new Map();
 const get=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',hidden:true,style:{setProperty:(k,v)=>navStyle.set(k,v)},addEventListener(){}});return nodes.get(sel)};
 const handlers={}, styles=new Map();let saved;
 globalThis.document={documentElement:{style:{setProperty:(k,v)=>styles.set(k,v)}},querySelector:get,addEventListener:(k,fn)=>handlers[k]=fn};
 globalThis.window={addEventListener(){},location:{hash:''},scrollTo(){}};
 globalThis.location=window.location;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved??null,setItem:(_,v)=>{saved=v}}});
 await import('../app.js');
 for(const p of ['home','calendar','tasks','goals','finance','wishes','study','architecture','work','media','statistics','diary','assistant','profile','settings','more']){
  await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'nav',page:p}})}});
  assert.match(get('#main').innerHTML,/<h1>[^<]+<\/h1>/,p);
  if(p!=='home')assert.match(get('#main').innerHTML,/view-content view-enter/,p);
  assert.equal(navStyle.get('--nav-index'),String(({home:0,calendar:1,tasks:2,finance:3})[p]??4));
 }
 assert.match(get('#mobile-nav').innerHTML,/data-page="finance"/);
 await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'nav',page:'settings'}})}});
 assert.match(get('#main').innerHTML,/id="accent-color"/);
 await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'theme-preset',value:'#67DDBB'}})}});
 assert.equal(JSON.parse(saved).settings.accent,'#67DDBB');
 assert.equal(styles.get('--accent-raw'),'#67DDBB');
 assert.match(get('#main').innerHTML,/class="view-content"/,'saving does not replay page entry');
 assert.match(get('#mobile-nav').innerHTML,/data-page="more" class="nav-btn active"/);
 await handlers.change({target:{id:'accent-color',value:'#132234',dataset:{}}});
 assert.equal(JSON.parse(saved).settings.accent,'#132234');
 assert.equal(styles.get('--accent-rgb'),'19, 34, 52');
 assert.match(get('#main').innerHTML,/class="wordmark" data-action="nav" data-page="home"/);
 await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'nav',page:'home'}})}});
 assert.match(get('#main').innerHTML,/<h1>Сегодня<\/h1>/);
 assert.doesNotMatch(get('#main').innerHTML,/Моё пространство|Персональный обзор/);
 // Opening CRUD forms must render expected fields in dialog.
 Object.assign(get('#modal'),{open:false,showModal(){this.open=true},close(){this.open=false}});
 for(const k of ['tasks','goals','events','transactions','budgets','wishes','diary']){
  await handlers.click({preventDefault(){},target:{closest:()=>({dataset:{action:'add',kind:k}})}});
  assert.match(get('#modal-body').innerHTML,/id="edit-form"/,k);
  assert.match(get('#modal-body').innerHTML,/name="title"/,k);
 }
});
