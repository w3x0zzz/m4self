import test from 'node:test';
import assert from 'node:assert/strict';
test('Cloud proposal requires opening and explicitly saving the draft',async()=>{
 const nodes=new Map();
 const get=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',hidden:true,addEventListener(){}});return nodes.get(sel)};
 const handlers={};let writes=0,stored=null,asked='';
 const status={available:true,ready:true,busy:false,requestId:0,answer:'',label:'Qwen test'};
 globalThis.document={querySelector:get,addEventListener:(k,fn)=>handlers[k]=fn};
 globalThis.setInterval=()=>0;
 globalThis.window={addEventListener(){},location:{hash:''},scrollTo(){},M4selfAndroid:{
  aiStatus:()=>JSON.stringify(status),cloudStatus:()=>JSON.stringify(status), cloudAsk:prompt=>{asked=prompt;status.requestId=1;status.answer='Готово.\nACTION_JSON:{"type":"task","title":"Тест черновика","area":"study","priority":"normal","due":"","note":""}';return 1},
  aiClear(){},updateWidget(){}
 }};
 globalThis.location=window.location;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>k==='m4self-v1'?stored:null,setItem:(k,v)=>{writes++;stored=v}}});
 await import('../app.js');
 const click=async dataset=>handlers.click({preventDefault(){},target:{closest:()=>({dataset})}});
 await click({action:'nav',page:'assistant'});
 assert.match(get('#main').innerHTML,/Сообщение…/);
 const modal=get('#modal');Object.assign(modal,{open:false,showModal(){this.open=true},close(){this.open=false}});
 globalThis.FormData=class {constructor(f){this.f=f}get(k){return this.f.values[k]??null}has(k){return Object.hasOwn(this.f.values,k)}};
 await handlers.submit({preventDefault(){},target:{id:'ai-form',values:{question:'Добавь дело',mode:'task',useContext:'on'},querySelector:()=>({value:''})}});
 assert.match(asked,/ACTION_JSON/);
 assert.match(get('#ai-chat').innerHTML,/Проверить и добавить/);
 assert.equal(writes,0,'model response must not save anything');
 await click({action:'ai-apply',id:'1'});
 assert.match(get('#modal-body').innerHTML,/Тест черновика/);
 assert.equal(writes,0,'draft preview must not save');
 await handlers.submit({preventDefault(){},target:{id:'edit-form',dataset:{kind:'tasks',id:''},values:{title:'Тест черновика',area:'study',priority:'normal',due:'',note:''}}});
 assert.equal(writes,1);
 assert.equal(JSON.parse(stored).tasks[0].title,'Тест черновика');
 assert.doesNotMatch(get('#main').innerHTML,/data-action="ai-apply"/);
});
