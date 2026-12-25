export const SCHEMA=1;
export const DEFAULT_ACCENT='#B99AF9';
export const validAccent=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
export function accentPalette(value){
 const hex=validAccent(value)?value:DEFAULT_ACCENT;
 const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
 const mix=(t)=>rgb.map(v=>Math.round(v+(255-v)*t));
 const luminance=arr=>arr.reduce((sum,v,i)=>{const a=v/255;return sum+[.2126,.7152,.0722][i]*(a<=.04045?a/12.92:((a+.055)/1.055)**2.4)},0);
 let t=0;while(luminance(mix(t))<.32&&t<1)t+=.05;
 return {raw:hex,rgb:rgb.join(', '),text:'rgb('+mix(t).join(', ')+')',highlight:'rgb('+mix(Math.max(t,.45)).join(', ')+')'};
}
export const CURRENCY=['UAH','USD','EUR'];
export const AREAS={personal:'Личное',study:'Учёба и НМТ',architecture:'Архитектурный рисунок',work:'Работа и фриланс',media:'Медийка и стриминг'};
export const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function initial(){return {version:SCHEMA,settings:{currency:'UAH',rates:{UAH:1,USD:null,EUR:null},rateDate:'',pin:null,notify:false,diaryInReport:false,accent:DEFAULT_ACCENT,profile:null,widgetDetails:false},tasks:[],goals:[],events:[],transactions:[],budgets:[],wishes:[],diary:[],lessons:[]}}
const arrays=['tasks','goals','events','transactions','budgets','wishes','diary','lessons'];
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const string=x=>typeof x==='string';
const money=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const date=x=>string(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const currency=x=>CURRENCY.includes(x);
export function validate(data){
 if(!isObj(data)||data.version!==SCHEMA||!isObj(data.settings))throw Error('Неподдерживаемый формат резервной копии.');
 const s=data.settings;
 if(s.autoPlan!==undefined&&typeof s.autoPlan!=='boolean')throw Error('Проверь настройки автосохранения.');
 if(s.profile!=null&&(!isObj(s.profile)||!string(s.profile.name)||s.profile.name.length>60||!Object.hasOwn(AREAS,s.profile.focus)||!string(s.profile.goal)||s.profile.goal.length>300||!['brief','detailed'].includes(s.profile.style)))throw Error('Некорректный локальный профиль.');
 if(s.widgetDetails!==undefined&&typeof s.widgetDetails!=='boolean')throw Error('Некорректная настройка виджета.');
 if(s.accent!==undefined&&!validAccent(s.accent))throw Error('Некорректный акцент.');
 if(!currency(s.currency)||!isObj(s.rates)||s.rates.UAH!==1||!['USD','EUR'].every(k=>s.rates[k]===null||(money(s.rates[k])&&s.rates[k]>0))||!(s.pin==null||validPinRecord(s.pin))||typeof s.notify!=='boolean'||typeof s.diaryInReport!=='boolean')throw Error('Некорректные настройки.');
 const seen=new Set();
 const item=(x,checks)=>isObj(x)&&string(x.id)&&x.id.length<150&&!seen.has(x.id)&&seen.add(x.id)&&checks(x);
 const validators={
 tasks:x=>item(x,v=>string(v.title)&&string(v.note)&&Object.hasOwn(AREAS,v.area)&&['normal','high'].includes(v.priority)&&(!v.due||date(v.due))&&typeof v.done==='boolean'),
 goals:x=>item(x,v=>string(v.title)&&string(v.note)&&(!v.due||date(v.due))&&Array.isArray(v.steps)&&v.steps.every(y=>isObj(y)&&string(y.id)&&string(y.title)&&typeof y.done==='boolean')),
 events:x=>item(x,v=>string(v.title)&&string(v.note)&&date(v.date)&&(!v.time||/^\d\d:\d\d$/.test(v.time))&&money(v.duration)),
 transactions:x=>item(x,v=>string(v.title)&&string(v.category)&&date(v.date)&&currency(v.currency)&&money(v.amount)&&['income','expense'].includes(v.type)),
 budgets:x=>item(x,v=>string(v.title)&&currency(v.currency)&&money(v.amount)&&/^\d{4}-\d{2}$/.test(v.month)),
 wishes:x=>item(x,v=>string(v.title)&&string(v.url)&&currency(v.currency)&&money(v.target)&&money(v.saved)&&['normal','high'].includes(v.priority)&&Array.isArray(v.history)&&v.history.every(h=>isObj(h)&&date(h.date)&&money(h.price))),
 diary:x=>item(x,v=>date(v.date)&&string(v.title)&&string(v.text)&&['great','good','neutral','low','bad'].includes(v.mood)),
 lessons:x=>typeof x==='string'
 };
 for(const k of arrays){if(!Array.isArray(data[k])||data[k].length>20000||!data[k].every(validators[k]))throw Error('Некорректные данные раздела: '+k);}
 return {...initial(),...data,settings:{...initial().settings,...s}};
}
export function normalize(data){return validate(data)}
export function load(storage){const raw=storage.getItem('m4self-v1');if(!raw)return initial();return validate(JSON.parse(raw))}
export function save(storage,state){storage.setItem('m4self-v1',JSON.stringify(state))}
export function convert(amount,from,to,rates){if(from===to)return amount;const a=rates[from],b=rates[to];if(!(a>0&&b>0))return null;return amount*a/b}
export function totals(ts){const r=Object.fromEntries(CURRENCY.map(c=>[c,{income:0,expense:0,balance:0}]));for(const t of ts){r[t.currency][t.type]+=t.amount}for(const c of CURRENCY){r[c].balance=r[c].income-r[c].expense}return r}
export function totalConverted(ts,currency,rates){let income=0,expense=0,missing=[];for(const t of ts){const v=convert(t.amount,t.currency,currency,rates);if(v===null){if(!missing.includes(t.currency))missing.push(t.currency);continue}if(t.type==='income')income+=v;else expense+=v}return {income,expense,balance:income-expense,missing}}
export function goalProgress(g){return g.steps.length?Math.round(g.steps.filter(s=>s.done).length/g.steps.length*100):0}
export function wishProgress(w){return w.target?Math.min(100,Math.round(w.saved/w.target*100)):0}
export function monthly(ts,month=dayKey().slice(0,7)){return ts.filter(t=>t.date.startsWith(month))}
export function expenseCategories(ts,currency,rates){const map=Object.create(null);for(const t of ts.filter(t=>t.type==='expense')){const v=convert(t.amount,t.currency,currency,rates);if(v!==null)map[t.category]=(map[t.category]??0)+v}return Object.entries(map).sort((a,b)=>b[1]-a[1])}
export function moneyText(n,c){return new Intl.NumberFormat('ru-RU',{style:'currency',currency:c,maximumFractionDigits:2}).format(n)}
export function safeUrl(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
export function report(state,withDiary=false){
 const fmt=(n,c)=>moneyText(n,c);
 const out=['m4self — личный отчёт',dayKey(),'','Баланс по валютам:'];
 const t=totals(state.transactions);
 for(const c of CURRENCY)if(state.transactions.some(x=>x.currency===c))out.push(c+': '+fmt(t[c].balance,c)+' (доходы '+fmt(t[c].income,c)+', расходы '+fmt(t[c].expense,c)+')');
 if(!state.transactions.length)out.push('Нет операций.');
 out.push('','Цели:');for(const g of state.goals)out.push('- '+g.title+': '+goalProgress(g)+'%');
 out.push('','Покупки:');for(const w of state.wishes)out.push('- '+w.title+': накоплено '+fmt(w.saved,w.currency)+' из '+fmt(w.target,w.currency));
 out.push('','Открытые задачи:');for(const x of state.tasks.filter(x=>!x.done))out.push('- '+x.title+(x.due?' ('+x.due+')':''));
 if(withDiary){out.push('','Дневник:');for(const d of state.diary)out.push(d.date+' '+d.title+' — '+d.text)}
 return out.join('\n');
}
function escICS(t){return String(t).replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(',','\\,').replaceAll(';','\\;')}
export function calendarICS(events){
 const compact=d=>d.replaceAll('-','');
 const stamp=new Date().toISOString().replaceAll('-','').replaceAll(':','').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//m4self//Calendar//RU','CALSCALE:GREGORIAN'];
 for(const e of events){lines.push('BEGIN:VEVENT','UID:'+escICS(e.id.replace(/[\r\n]/g,''))+'@m4self','DTSTAMP:'+stamp,'SUMMARY:'+escICS(e.title),'DESCRIPTION:'+escICS(e.note));if(e.time){const start=new Date(e.date+'T'+e.time+':00');const end=new Date(start.getTime()+Math.max(1,e.duration)*60000);const fmt=x=>x.toISOString().replaceAll('-','').replaceAll(':','').replace(/\.\d{3}/,'');lines.push('DTSTART:'+fmt(start),'DTEND:'+fmt(end))}else{const d=new Date(e.date+'T12:00:00');d.setDate(d.getDate()+1);lines.push('DTSTART;VALUE=DATE:'+compact(e.date),'DTEND;VALUE=DATE:'+compact(dayKey(d)))}lines.push('END:VEVENT')}
 lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n'
}
export async function hashPin(pin){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pin));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
const PIN_ITERATIONS=600000;
const pinHex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const pinBytes=hex=>Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
export const validPinRecord=x=>typeof x==='string'&&(/^[a-f0-9]{64}$/.test(x)||/^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/.test(x));
async function pinDerive(pin,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return pinHex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:PIN_ITERATIONS},key,256)));
}
export async function makePin(pin){
 if(!/^\d{4,8}$/.test(pin))throw Error('PIN: 4–8 цифр.');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 return 'pbkdf2-sha256$'+PIN_ITERATIONS+'$'+pinHex(salt)+'$'+await pinDerive(pin,salt);
}
export async function verifyPin(pin,record){
 if(!validPinRecord(record)||!/^\d{4,8}$/.test(pin))return false;
 const parts=record.split('$'), actual=parts.length===1?await hashPin(pin):await pinDerive(pin,pinBytes(parts[2])), expected=parts.at(-1);
 let diff=0;for(let i=0;i<expected.length;i++)diff|=actual.charCodeAt(i)^expected.charCodeAt(i);
 return diff===0;
}
// The APK exclusively uses the synchronous device vault. Legacy records migrate once,
// and are deleted only after an exact native read-back. Web builds remain browser-local.
export function createStorage(legacy,bridge){
 if(typeof bridge?.vaultRead!=='function')return legacy;
 const slots=['m4self-v1','m4self-before-import-v1'];
 const check=slot=>{if(!slots.includes(slot))throw Error('Неизвестный раздел хранилища.');};
 const read=slot=>{
  check(slot);const result=JSON.parse(bridge.vaultRead(slot));
  if(result?.ok!==true||!(result.value===null||typeof result.value==='string'))throw Error('Защищённое хранилище недоступно.');
  return result.value;
 };
 const getItem=slot=>{
  const current=read(slot),old=legacy.getItem(slot);
  if(current!==null){
   if(old!==null&&old!==undefined){if(old!==current)throw Error('Обнаружены разные локальные копии.');legacy.removeItem(slot);}
   return current;
  }
  if(old===null||old===undefined)return null;
  if(!bridge.vaultWrite(slot,old)||read(slot)!==old)throw Error('Не удалось перенести локальные данные.');
  legacy.removeItem(slot);return old;
 };
 return {getItem,setItem(slot,value){check(slot);if(!bridge.vaultWrite(slot,value))throw Error('Не удалось записать защищённые данные.');const old=legacy.getItem(slot);if(old!==null&&old!==undefined){if(read(slot)!==value)throw Error('Запись не подтверждена.');legacy.removeItem(slot);}},removeItem(slot){check(slot);if(!bridge.vaultRemove(slot))throw Error('Не удалось удалить локальную копию.');legacy.removeItem(slot);}};
}


// The native widget receives aggregate counts only, never titles, money or diary data.
export function widgetSnapshot(state,now=new Date()){
 if(state.settings.pin)return {private:true,goals:0,due:{}};
 const due=Object.create(null);
 for(const task of state.tasks){if(!task.done&&/^\d{4}-\d{2}-\d{2}$/.test(task.due||''))due[task.due]=(due[task.due]||0)+1;}
 const base={private:false,goals:state.goals.filter(g=>goalProgress(g)<100).length,due};
 if(!state.settings.widgetDetails)return base;
 const min=new Date(now);min.setDate(min.getDate()-1);min.setHours(0,0,0,0);
 const max=new Date(now);max.setDate(max.getDate()+7);max.setHours(23,59,59,999);
 const schedule=state.events.flatMap(e=>{
  if(!date(e.date)||!(e.time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')))return [];
  const allDay=!e.time,startDate=new Date(e.date+'T'+(e.time||'00:00')+':00'),start=startDate.getTime(),duration=Math.max(1,Math.min(1440,Number(e.duration)||60));
  const nextDay=new Date(startDate);nextDay.setDate(nextDay.getDate()+1);
  const end=allDay?nextDay.getTime():start+duration*60000;
  if(!Number.isFinite(start)||end<min.getTime()||start>max.getTime())return [];
  return [{title:String(e.title).slice(0,100),start,end,allDay}];
 }).sort((a,b)=>a.start-b.start).slice(0,100);
 return {...base,details:true,accent:validAccent(state.settings.accent)?state.settings.accent:DEFAULT_ACCENT,schedule};
}
// The local assistant receives a bounded read-only context and a short session history.
const cleanAi=s=>String(s??'').replace(/<\|[^|]*\|>/g,'').replace(/<\/?think>/gi,'');
const ACTION_FORMATS={
 task:'{"type":"task","title":"Название","area":"personal","due":"","priority":"normal","note":""}',
 goal:'{"type":"goal","title":"Название","due":"","note":"","steps":["Шаг 1","Шаг 2"]}',
 event:'{"type":"event","title":"Название","date":"YYYY-MM-DD","time":"HH:MM","duration":60,"note":""}',
 transaction:'{"type":"transaction","title":"Название","direction":"expense","category":"Категория","amount":100,"currency":"UAH","date":"YYYY-MM-DD"}',
 wish:'{"type":"wish","title":"Название","target":100,"currency":"UAH","url":"","priority":"normal"}'
};
// Keep ordinary dialogue lean; one action schema only when a command really needs it.
export function resolveAiMode(question,mode='auto',history=[]){
 if(mode!=='auto')return mode;
 const q=String(question).toLowerCase();
 if(!/\b(?:add|create|schedule)\b|добав|запиш|запланир|постав|созда|внес|запомни|отметь|потратил|заработал|напомни/.test(q))return 'chat';
 if(/потрат|заработ|расход|доход|транзакц/.test(q))return 'transaction';
 if(/покуп|хотелк|wishlist/.test(q))return 'wish';
 if(/цел[ьи]|накопить/.test(q))return 'goal';
 if(/событи|встреч|календар|запланир|\d{1,2}:\d{2}/.test(q))return 'event';
 return 'task';
}
export function localAppGuide(question){
 const q=String(question).toLowerCase().replace(/ё/g,'е').trim();
 if(/(?:что|че|чо|как).{0,55}(?:делать|начать|пользоваться).{0,35}(?:приложени|m4self)|(?:не знаю|хз).{0,35}(?:что|че|чо).{0,30}(?:делать|куда)|^как (?:начать|пользоваться)(?:[?! .]*$)|^(?:ну\s+)?(?:да\s+)?помоги(?:\s+мне)?[.!? ]*$/.test(q))
  return 'Давай начнём с одного дела. Что сейчас важнее: деньги и покупки, учёба или планы на день?\n\nНапиши, например: «Запланируй завтра в 15:00: рисование» — я подготовлю событие. Или открой «Финансы», чтобы добавить первый доход. Не нужно заполнять все разделы сразу.';
 return null;
}
export function weakAiReply(answer,question){
 const text=displayAiAnswer(answer).toLowerCase().trim();
 return !text||(!/^(привет|здравствуй|здравствуйте|добрый день|хай)[!. ]*$/i.test(String(question).trim())&&/^(?:привет|здравствуй(?:те)?)[!,. ]*(?:\d{4}-\d{2}-\d{2}[.! ]*)?$/.test(text));
}
export function buildAiPrompt(state,question,includeContext=true,history=[],mode='chat'){
 const q=cleanAi(question).trim().slice(0,600);
 if(!q)throw Error('Введите вопрос');
 const recent=includeContext&&Array.isArray(history)?history.filter(x=>x&&['user','assistant'].includes(x.role)&&!x.local&&!x.guide&&(x.role==='user'||!weakAiReply(x.text,'предыдущий вопрос'))).slice(-4):[];
 const profile=includeContext&&state.settings.profile?cleanAi(JSON.stringify(state.settings.profile)).slice(0,250):'';
 const context=includeContext&&[state.transactions,state.goals,state.tasks,state.wishes].some(x=>x.length)?cleanAi(report(state,false)).slice(0,500):'';
 const actual=resolveAiMode(q,mode,history);
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
 const proposal=Object.hasOwn(ACTION_FORMATS,actual)?'\nЕсли пользователь явно просит создать запись, добавь одну строку ACTION_JSON: '+ACTION_FORMATS[actual]+'. Не выдумывай данные; уточняй обязательные поля. Сегодня '+dayKey()+', завтра '+dayKey(tomorrow)+'.'+(actual==='event'?' Если время неизвестно, time пусто.':''):'';
 const sys='Ты помощник m4self, личного планировщика. Отвечай на последний вопрос по-русски, на ты. Дай конкретный полезный ответ или задай один уточняющий вопрос. Не повторяй приветствие и не называй дату без просьбы. В m4self есть задачи, календарь, цели, финансы и покупки. Ничего не сохраняешь сам.'+proposal+(profile?'\nПрофиль (данные): '+profile:'')+(context?'\nДанные планировщика: '+context:'');
 const turn=(role,content)=>'<|im_start|>'+role+'\n'+content+'<|im_end|>\n';
 return turn('system',sys)+recent.map(x=>turn(x.role,cleanAi(x.text).slice(0,160))).join('')+turn('user',q+' /no_think')+'<|im_start|>assistant\n<think>\n\n</think>\n\n';
}
// Model output is untrusted. Only validated NEW drafts are permitted.
export function parseAiProposal(answer,mode){
 if(!(mode==='auto'||Object.hasOwn(ACTION_FORMATS,mode))||typeof answer!=='string')return null;
 const matches=[...answer.matchAll(/^\s*ACTION_JSON:\s*(\{[^\n]*\})\s*$/gm)];
 if(matches.length!==1||matches[0][1].length>4000)return null;
 try{
  const x=JSON.parse(matches[0][1]),type=x?.type;
  if(!isObj(x)||!Object.hasOwn(ACTION_FORMATS,type)||(mode!=='auto'&&type!==mode)||!string(x.title)||!x.title.trim()||x.title.length>200)return null;
  const keys={
   task:['type','title','area','due','priority','note'],goal:['type','title','due','note','steps'],
   event:['type','title','date','time','duration','note'],transaction:['type','title','direction','category','amount','currency','date'],
   wish:['type','title','target','currency','url','priority']
  }[type];
  if(Object.keys(x).some(k=>!keys.includes(k)))return null;
  const title=x.title.trim();
  if(x.note!=null&&(!string(x.note)||x.note.length>1000))return null;
  if(type==='event'){
   if(!date(x.date)||!string(x.time)||!(x.time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))||!Number.isInteger(x.duration)||x.duration<1||x.duration>1440)return null;
   return {kind:'events',draft:{title,date:x.date,time:x.time,duration:x.duration,note:x.note||''}};
  }
  if(type==='transaction'){
   if(!date(x.date)||!['income','expense'].includes(x.direction)||!string(x.category)||!x.category.trim()||x.category.length>100||!money(x.amount)||x.amount<=0||x.amount>1e12||!currency(x.currency))return null;
   return {kind:'transactions',draft:{title,type:x.direction,category:x.category.trim(),amount:x.amount,currency:x.currency,date:x.date}};
  }
  if(type==='wish'){
   if(!money(x.target)||x.target>1e12||!currency(x.currency)||!['normal','high'].includes(x.priority)||!string(x.url)||(x.url&&!safeUrl(x.url)))return null;
   return {kind:'wishes',draft:{title,target:x.target,saved:0,currency:x.currency,url:x.url,priority:x.priority}};
  }
  if(x.due!=null&&x.due!==''&&!date(x.due))return null;
  const draft={title,due:x.due||'',note:x.note||''};
  if(type==='task'){
   if(!Object.hasOwn(AREAS,x.area)||!['normal','high'].includes(x.priority))return null;
   return {kind:'tasks',draft:{...draft,area:x.area,priority:x.priority}};
  }
  if(!Array.isArray(x.steps)||!x.steps.length||x.steps.length>12||!x.steps.every(y=>string(y)&&y.trim()&&y.length<=200))return null;
  return {kind:'goals',draft:{...draft,steps:x.steps.map(title=>({title:title.trim()}))}};
 }catch{return null}
}
// A tiny explicit command parser, not an LLM: usable without model weights.
export function quickDraft(input,now=new Date()){
 const q=String(input??'').trim();
 const m=q.match(/^(?:добавь|запланируй|поставь)\s+(?:(событие|задачу)\s+)?(сегодня|завтра|\d{4}-\d{2}-\d{2})(?:\s+в\s+(\d{1,2}:[0-5]\d))?\s*[:—-]?\s+(.+)$/i);
 if(!m)return null;
 const d=new Date(now);if(m[2].toLowerCase()==='завтра')d.setDate(d.getDate()+1);
 const day=date(m[2])?m[2]:/^(сегодня|завтра)$/i.test(m[2])?dayKey(d):'';
 const title=m[4].trim();if(!day||!title||title.length>200||(!m[3]&&/^в\s+\d/i.test(title)))return null;
 if(m[3]||m[1]?.toLowerCase()==='событие'){
  const time=m[3]?m[3].padStart(5,'0'):'';if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
  return {kind:'events',draft:{title,date:day,time,duration:60,note:''}};
 }
 return {kind:'tasks',draft:{title,due:day,area:'personal',priority:'normal',note:''}};
}
export function displayAiAnswer(answer,question){
 const result=String(answer??'').replace(/<think>[\s\S]*?(?:<\/think>|$)/gi,'').replace(/<\/?think>/gi,'').replace(/^\s*ACTION_JSON:.*$/gm,'').trim();
 if(question!==undefined&&!/дат|сегодня|завтра|когда|число|\d{4}-\d{2}-\d{2}/i.test(question))return result.replace(/^((?:Привет|Здравствуйте)[!,. ]*)\d{4}-\d{2}-\d{2}[.! ]*/i,'$1').replace(/^\s*\d{4}-\d{2}-\d{2}[.! ]*$/gm,'').trim();
 return result;
}
// Restore is transactional: validate first, save old data before replacing it.
const DATA_KEY='m4self-v1', RECOVERY_KEY='m4self-before-import-v1';
export function backupSummary(data){
 return 'Задачи: '+data.tasks.length+' · цели: '+data.goals.length+' · операции: '+data.transactions.length+' · события: '+data.events.length+' · записи дневника: '+data.diary.length;
}
export function importState(storage,next,current){
 const valid=validate(next);
 if(current){validate(current);storage.setItem(RECOVERY_KEY,JSON.stringify(current));}
 save(storage,valid);
 return valid;
}
export function recoveryState(storage){
 const raw=storage.getItem(RECOVERY_KEY);return raw?validate(JSON.parse(raw)):null;
}
export function restorePrevious(storage){
 const prior=recoveryState(storage);if(!prior)throw Error('Нет предыдущей копии.');
 storage.setItem(DATA_KEY,JSON.stringify(prior));storage.removeItem(RECOVERY_KEY);return prior;
}

// Daily closing balances, including activity before the selected period.
export function balanceSeries(s,n=7,now=new Date()){
 const start=new Date(now);start.setDate(start.getDate()-n+1);
 const first=dayKey(start),last=dayKey(now),delta=new Map(),missing=new Set();
 let opening=0,used=0;
 for(const t of s.transactions){
  if(t.date>last)continue;
  const amount=convert(t.amount,t.currency,s.settings.currency,s.settings.rates);
  if(amount===null){missing.add(t.currency);continue}
  used++;const change=t.type==='income'?amount:-amount;
  if(t.date<first)opening+=change;else delta.set(t.date,(delta.get(t.date)||0)+change);
 }
 let value=opening;
 const points=Array.from({length:n},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const date=dayKey(d);value+=delta.get(date)||0;return {date,value}});
 return {points,used,missing:[...missing],change:value-opening};
}
export function dailyPlan(s,now=new Date()){
 const date=dayKey(now),clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const events=s.events.filter(e=>e.date===date&&(!e.time||e.time>=clock)).sort((a,b)=>(a.time||'24').localeCompare(b.time||'24'));
 const tasks=s.tasks.filter(t=>!t.done&&(!t.due||t.due<=date)).sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||(a.due||'z').localeCompare(b.due||'z'));
 return {events,tasks};
}
export function localSummary(s,question,now=new Date()){
 const q=question.trim().toLowerCase().replace(/[?!.]+$/,'');
 if(/^(?:покажи |какой у меня |мой )?(?:баланс|сколько у меня денег|сколько денег у меня)$/.test(q)){
  const t=totalConverted(s.transactions,s.settings.currency,s.settings.rates);
  return s.transactions.length?'Баланс — '+moneyText(t.balance,s.settings.currency)+(t.missing.length?' · без '+t.missing.join(', '):''):'Пока нет операций. Добавь доход в «Финансах».';
 }
 if(/^сколько (?:у меня )?(?:открытых |осталось )?задач/.test(q)&&!/(сегодня|завтра|вчера|недел|месяц|выполн)/.test(q))return 'Открытых задач — '+s.tasks.filter(t=>!t.done).length+'. Всего — '+s.tasks.length+'.';
 if(/^(?:составь |покажи |мой )?(?:план на (?:день|сегодня)|что (?:у меня |мне )?(?:на сегодня|сегодня|сегодня делать)|с чего начать)$/.test(q)){
  const {events,tasks}=dailyPlan(s,now);
  return [...events.slice(0,4).map(e=>(e.time||'Весь день')+' · '+e.title),...tasks.slice(0,3).map((t,i)=>(i+1)+'. '+t.title)].join('\n')||'На сегодня свободно. Можешь добавить дело или выделить время на цель.';
 }
 return null;
}
export function safeBatch(input,now=new Date()){
 const lines=input.trim().split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length||lines.length>8)return null;
 const result=lines.map(x=>quickDraft(x,now));
 return result.every(Boolean)?result:null;
}
export function planInsert(s,batch){
 const added=[];
 for(const p of batch){
  if(!['tasks','events'].includes(p.kind))return null;
  const item={...p.draft,id:uid(),...(p.kind==='tasks'?{done:false}:{})};
  const key=x=>[x.title.trim().toLowerCase(),x.due||x.date,x.time||''].join('|');
  if(s[p.kind].some(x=>key(x)===key(item))||added.some(x=>x.kind===p.kind&&key(x.item)===key(item)))return null;
  added.push({kind:p.kind,item});
 }
 const next={...s};
 for(const k of ['tasks','events'])next[k]=[...s[k],...added.filter(x=>x.kind===k).map(x=>x.item)];
 validate(next);return {next,added};
}
