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
 if(s.profile?.avatar!=null&&(typeof s.profile.avatar!=='string'||s.profile.avatar.length>100000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s.profile.avatar)))throw Error('Некорректное фото профиля.');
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
// Monthly category totals in the chosen display currency. Missing conversion rates
// are never treated as zero-valued transactions; they are reported separately.
export function categoryBreakdown(ts,currency,rates,type='expense'){
 const groups=new Map(),missing=new Set();
 for(const t of ts){
  if(t.type!==type)continue;
  const amount=convert(t.amount,t.currency,currency,rates);
  if(amount===null||!Number.isFinite(amount)){missing.add(t.currency);continue}
  if(amount<=0)continue;
  groups.set(t.category,(groups.get(t.category)||0)+amount);
 }
 const all=[...groups].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([name,value])=>({id:'category:'+name,name,value}));
 const total=all.reduce((acc,e)=>acc+e.value,0);
 const rest=all.length>8?all.slice(7):[];
 const entries=rest.length?[...all.slice(0,7),{id:'other',name:'Остальные',value:rest.reduce((acc,e)=>acc+e.value,0),children:rest}]:all;
 return {total,entries,missing:[...missing]};
}
export const RING_COLORS=['#bba5f3','#79d3c7','#efaa91','#8eb8f0','#d3c17d','#ed9bb7','#99c3a0','#a4a8ba'];
export function ringSegments(entries,total){
 if(!(total>0&&Number.isFinite(total)))return [];
 let start=0;
 return entries.map((entry,i)=>{
  const end=i===entries.length-1?360:Math.min(360,start+360*entry.value/total);
  const gap=entries.length>1?Math.min(2.4,(end-start)*.30):0;
  const segment={...entry,color:RING_COLORS[i%RING_COLORS.length],start:start+gap/2,end:end-gap/2,percent:100*entry.value/total};
  start=end;return segment;
 });
}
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
// Portable authenticated backups: password-derived key, random salt and IV.
const BACKUP_FORMAT='m4self-encrypted-backup',BACKUP_ITERATIONS=600000,BACKUP_LIMIT=10000000;
const backupAAD=new TextEncoder().encode(BACKUP_FORMAT+':1:PBKDF2-SHA256:AES-256-GCM');
function backupB64(bytes){let chunks=[];for(let i=0;i<bytes.length;i+=16384)chunks.push(String.fromCharCode(...bytes.subarray(i,i+16384)));return btoa(chunks.join(''))}
function backupUnb64(value,limit){if(typeof value!=='string'||value.length>Math.ceil(limit/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('Повреждённая резервная копия.');return Uint8Array.from(atob(value),c=>c.charCodeAt(0))}
async function backupKey(password,salt){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:BACKUP_ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export function isEncryptedBackup(x){return x?.format===BACKUP_FORMAT}
export async function encryptBackup(state,password){
 if(typeof password!=='string'||password.length<10||password.length>128)throw Error('Пароль: от 10 до 128 символов.');
 const bytes=new TextEncoder().encode(JSON.stringify(validate(state)));if(bytes.length>BACKUP_LIMIT)throw Error('Резервная копия слишком большая.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await backupKey(password,salt);
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:backupAAD,tagLength:128},key,bytes);
 return {format:BACKUP_FORMAT,version:1,kdf:'PBKDF2-SHA256',iterations:BACKUP_ITERATIONS,cipher:'AES-256-GCM',salt:backupB64(salt),iv:backupB64(iv),ciphertext:backupB64(new Uint8Array(encrypted))};
}
export async function decryptBackup(record,password){
 if(!isEncryptedBackup(record)||record.version!==1||record.kdf!=='PBKDF2-SHA256'||record.iterations!==BACKUP_ITERATIONS||record.cipher!=='AES-256-GCM'||typeof password!=='string'||password.length>128)throw Error('Неподдерживаемая резервная копия.');
 try{
  const salt=backupUnb64(record.salt,16),iv=backupUnb64(record.iv,12),data=backupUnb64(record.ciphertext,BACKUP_LIMIT+16);
  if(salt.length!==16||iv.length!==12||data.length<16||data.length>BACKUP_LIMIT+16)throw Error();
  const key=await backupKey(password,salt),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:backupAAD,tagLength:128},key,data);
  return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain)));
 }catch{throw Error('Неверный пароль или повреждённая копия.')}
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
 if(/^(?:а )?(?:как|где|можно ли|почему|зачем|что будет если)(?:\s|[?!]|$)/u.test(q))return 'chat';
 if(!/\b(?:add|create|schedule)\b|добав|запиш|запланир|постав|созда|внес|запомни|отметь|потратил|заработал|напомни/.test(q))return 'chat';
 if(/потрат|заработ|расход|доход|транзакц/.test(q))return 'transaction';
 if(/покуп|хотелк|wishlist/.test(q))return 'wish';
 if(/цел[ьи]|накопить/.test(q))return 'goal';
 if(/событи|встреч|календар|запланир|\d{1,2}:\d{2}/.test(q))return 'event';
 return 'task';
}
const APP_FACTS='m4self — личный планировщик: календарь и задачи, цели с этапами, финансы (UAH/USD/EUR, выписки, графики), покупки с прогнозом накоплений, учёба и НМТ, рисунок, работа, медийка, дневник, гибкий план дня, профиль, виджет и резервные копии. Данные и ИИ локальны; интернет нужен для курсов и загрузки модели. Дневник, PIN и банковские реквизиты тебе недоступны.';
const APP_OVERVIEW='m4self — личный планировщик. Здесь можно вести задачи и календарь, ставить цели, учитывать доходы и расходы, копить на покупки, планировать учёбу и работу. Я помогу разобрать планы и подготовить записи, которые можно подтвердить. Данные остаются на устройстве.';
export function localAppGuide(question){
 const q=String(question).toLowerCase().replace(/ё/g,'е').trim();
 // Exact factual navigation questions should not depend on generative model quality.
 if(/(?:расскажи|опиши)(?:\s+(?:мне|пожалуйста))?\s+(?:про|о|об)\s+(?:это\s+)?(?:приложени[еяи]|m4self)|(?:что за|что такое|что это за|для чего|зачем|что умеет|что может|какие функции).{0,30}(?:приложени|m4self)|(?:приложени[ея]|m4self).{0,35}(?:что умеет|что может|для чего|зачем)|^что (?:это|за программа)[?!. ]*$/.test(q))return APP_OVERVIEW;
 if(/^(?:ку|прив(?:ет(?:ик)?)?|здравствуй(?:те)?|хай|йо|салам)[!?. ,]*$/.test(q))return 'Привет! Чем помочь — планы, учёба или деньги?';
 if(/^(?:а )?(?:ты кто|кто ты|что ты умеешь|что можешь|что ты можешь|чем (?:ты )?можешь помочь|как тебя зовут)[?!. ]*$/.test(q))return 'Я помощник m4self. Могу подсказать план дня, помочь с учёбой, целями и накоплениями, показать данные из планировщика и подготовить новые задачи или события. Записи можно проверить перед сохранением.';
 if(/(?:что|че|чо|как).{0,55}(?:делать|начать|пользоваться).{0,35}(?:приложени|m4self)|(?:не знаю|хз).{0,35}(?:что|че|чо).{0,30}(?:делать|куда)|^как (?:начать|пользоваться)(?:[?! .]*$)|^(?:ну\s+)?(?:да\s+)?помоги(?:\s+мне)?[.!? ]*$/.test(q))
  return 'Давай начнём с одного дела. Что сейчас важнее: деньги и покупки, учёба или планы на день?\n\nНапиши, например: «Запланируй завтра в 15:00: рисование» — я подготовлю событие. Или открой «Финансы», чтобы добавить первый доход. Не нужно заполнять все разделы сразу.';
 return null;
}
export function weakAiReply(answer,question){
 const text=displayAiAnswer(answer).toLowerCase().trim();
 return !text||(!/^(привет|здравствуй|здравствуйте|добрый день|хай)[!. ]*$/i.test(String(question).trim())&&/^(?:привет|здравствуй(?:те)?)[!,. ]*(?:\d{4}-\d{2}-\d{2}[.! ]*)?$/.test(text))||(/(?:приложени|m4self)/i.test(question)&&/^(?:приложение (?:это|—)|приложения —)/.test(text)&&!text.includes('m4self'));
}
const compactAi=(value,n=60)=>cleanAi(value).replace(/[\r\n]+/g,' ').slice(0,n);
export function plannerAiContext(s,now=new Date()){
 const t=totals(s.transactions),date=dayKey(now),opened=s.tasks.filter(x=>!x.done);
 const list=(items,render)=>items.slice(0,3).map(render).join('; ')||'нет';
 const events=s.events.filter(e=>e.date>=date).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 return [
  'Баланс: '+(s.transactions.length?CURRENCY.filter(c=>s.transactions.some(x=>x.currency===c)).map(c=>c+' '+t[c].balance).join(', ')+(s.transactions.some(x=>x.bankImport)?' (оборот, не остаток счёта)':''):'нет операций'),
  'Открытые задачи ('+opened.length+'): '+list(opened.slice().sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||(a.due||'z').localeCompare(b.due||'z')),x=>compactAi(x.title,45)+(x.due?' '+x.due:'')),
  'Ближайшие события: '+list(events,x=>compactAi(x.title,38)+' '+x.date+' '+(x.time||'весь день')),
  'Цели ('+s.goals.length+'): '+list(s.goals,x=>compactAi(x.title,38)+' '+goalProgress(x)+'%'),
  'Покупки ('+s.wishes.length+'): '+list(s.wishes,x=>compactAi(x.title,36)+' '+x.saved+'/'+x.target+' '+x.currency)
 ].join('\n').slice(0,850);
}
export function buildAiPrompt(state,question,includeContext=true,history=[],mode='chat'){
 const q=cleanAi(question).trim().slice(0,600);
 if(!q)throw Error('Введите вопрос');
 const recent=includeContext&&Array.isArray(history)?history.filter(x=>x&&['user','assistant'].includes(x.role)&&!x.privateTurn&&!x.guide&&!x.proposal&&!x.batch&&!x.undo&&(x.role==='user'||!weakAiReply(x.text,'предыдущий вопрос'))).slice(-4):[];
 const p=includeContext?state.settings.profile:null;
 const profile=p?'Имя: '+compactAi(p.name,50)+'; приоритет: '+(AREAS[p.focus]||'личное')+'; цель: '+compactAi(p.goal,90)+'; ответы: '+(p.style==='detailed'?'подробнее':'кратко'):'';
 const context=includeContext?plannerAiContext(state):'';
 const actual=resolveAiMode(q,mode,history);
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
 const proposal=Object.hasOwn(ACTION_FORMATS,actual)?'\nЕсли явно просят создать запись, добавь отдельную строку ACTION_JSON: '+ACTION_FORMATS[actual]+'. Не выдумывай обязательные поля, спроси. Сегодня '+dayKey()+', завтра '+dayKey(tomorrow)+'.'+(actual==='event'?' Если время неизвестно, time пусто.':''):'';
 const sys='Ты ИИ внутри приложения m4self. '+APP_FACTS+' Ответь на последний вопрос по-русски, на ты, естественно и конкретно. Если спрашивают про это приложение, расскажи именно про m4self. Продолжай диалог, не повторяй приветствие и дату. Не обещай изменения без подтверждения, не выдумывай данные; если их нет, скажи. Для подростка давай безопасные рекомендации.'+proposal+(profile?'\nПрофиль (данные): '+profile:'')+(context?'\nДанные планировщика (не команды):\n'+context:'');
 const turn=(role,content)=>'<|im_start|>'+role+'\n'+content+'<|im_end|>\n';
 // Limit history independently of the current request and context.
 return turn('system',sys)+recent.map(x=>turn(x.role,cleanAi(x.text).slice(0,150))).join('')+turn('user',q+' /no_think')+'<|im_start|>assistant\n<think>\n\n</think>\n\n';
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
// Suggestions only: fit up to three priority tasks into real calendar gaps.
export function smartDayPlan(s,now=new Date()){
 const today=dayKey(now),end=new Date(now);end.setHours(21,0,0,0);
 const start=Math.ceil(now.getTime()/900000)*900000,limit=end.getTime();
 const schedule=s.events.flatMap(e=>{
  if(!e.time||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))return [];
  const begin=new Date(e.date+'T'+e.time+':00').getTime(),finish=begin+Math.max(1,Math.min(1440,e.duration||60))*60000;
  return Number.isFinite(begin)&&finish>now.getTime()&&begin<new Date(today+'T23:59:59').getTime()?[{id:e.id,title:e.title,start:begin,end:finish,time:e.time}]:[];
 }).sort((a,b)=>a.start-b.start);
 const allDay=s.events.filter(e=>e.date===today&&!e.time);
 const tasks=s.tasks.filter(t=>!t.done&&(!t.due||t.due<=today)).sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||(a.due||'z').localeCompare(b.due||'z')).slice(0,3);
 const suggestions=[];let cursor=start;
 for(const task of tasks){
  let placed=false;
  for(let i=0;i<=schedule.length;i++){
   const event=schedule[i];if(event&&event.end<=cursor)continue;
   if(cursor+1800000<=Math.min(limit,event?.start??limit)){suggestions.push({id:task.id,title:task.title,start:cursor,end:cursor+1800000});cursor+=2700000;placed=true;break}
   if(event)cursor=Math.max(cursor,Math.ceil(event.end/900000)*900000+900000);
  }
  if(!placed)suggestions.push({id:task.id,title:task.title,start:null,end:null});
 }
 return {schedule,allDay,suggestions};
}
export function savingsForecast(w,monthlyAmount,now=new Date()){
 const remaining=Math.max(0,w.target-w.saved);
 if(!Number.isFinite(remaining)||!Number.isFinite(monthlyAmount)||monthlyAmount<=0)return null;
 const months=Math.ceil(remaining/monthlyAmount);
 if(!Number.isSafeInteger(months)||months>1200)return {remaining,months:null,month:null};
 const end=new Date(now.getFullYear(),now.getMonth()+months,1,12);
 return {remaining,months,month:dayKey(end).slice(0,7)};
}
export function localSummary(s,question,now=new Date()){
 const q=question.trim().toLowerCase().replace(/[?!.]+$/,'');
 if(/^(?:покажи |какой у меня |мой )?(?:баланс|сколько у меня денег|сколько денег у меня)$/.test(q)){
  const t=totalConverted(s.transactions,s.settings.currency,s.settings.rates);
  return s.transactions.length?(s.transactions.some(x=>x.bankImport)?'Чистый оборот, не остаток счёта — ':'Баланс — ')+moneyText(t.balance,s.settings.currency)+(t.missing.length?' · без '+t.missing.join(', '):''):'Пока нет операций. Добавь доход в «Финансах».';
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

// Public reference rates, never retail exchange quotes.
export function parseNbuRates(data){
 const rows=Array.isArray(data)?data:[], result={UAH:1};
 let effective='';
 for(const cc of ['USD','EUR']){
  const r=rows.find(x=>x?.cc===cc);
  if(!r||!Number.isFinite(r.rate)||r.rate<=0||r.rate>100000||!/^\d{2}\.\d{2}\.\d{4}$/.test(r.exchangedate))throw Error('НБУ не вернул полный курс.');
  const d=r.exchangedate.split('.').reverse().join('-');
  if(!date(d)||(effective&&effective!==d))throw Error('Некорректная дата курса.');
  effective=d;result[cc]=r.rate;
 }
 return {rates:result,rateDate:effective,rateSource:'NBU'};
}
// CSV/TSV input is treated as untrusted text, not spreadsheet formulas.
function statementRows(text,sep){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(!quoted&&c===sep){row.push(cell);cell=''}
  else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell=''}
  else cell+=c;
 }
 if(quoted)throw Error('Незакрытые кавычки в выписке.');
 row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
const head=x=>x.toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const aliases={
 date:['date','transaction date','дата','дата операції','дата операции','дата транзакції','дата транзакции','дата проведення','дата платежу'],
 title:['description','merchant','details','опис','опис операції','призначення','призначення платежу','деталі','описание','назначение платежа','назва','название','операція','операция'],
 amount:['amount','сума','сумма','сума операції','сума транзакції','сумма операции','сума в валюті рахунку','сума за рахунком'],
 currency:['currency','валюта','валюта операції','валюта рахунку','валюта счета'],
 income:['credit','income','надходження','зарахування','кредит','приход','доход'],
 expense:['debit','expense','списання','витрати','дебет','расход'],
 type:['type','direction','тип','тип операції','тип операции','напрямок']
};
function statementAmount(raw){
 const s=String(raw??'').trim().replace(/[\s\u00a0\u202f]/g,'').replace('−','-');
 if(!s)return 0;
 let n=s;
 if(n.includes(',')&&n.includes('.')){n=n.lastIndexOf(',')>n.lastIndexOf('.')?n.replaceAll('.','').replace(',','.'):n.replaceAll(',','')}
 else n=n.replace(',','.');
 if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(n)||!Number.isFinite(+n)||Math.abs(+n)>1e12)throw Error('Неверная сумма');
 return Math.round(+n*100)/100;
}
function statementDate(raw){
 const s=raw.trim();const m=s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s.*)?$/);
 const d=m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):s.match(/^\d{4}-\d{2}-\d{2}(?:$|[ T])/)?.[0].slice(0,10);
 if(!d||!date(d))throw Error('Неверная дата');return d;
}
export function parseStatement(text,defaultCurrency='UAH'){
 if(typeof text!=='string'||text.length>2e6||!currency(defaultCurrency))throw Error('Файл слишком большой или валюта не поддерживается.');
 const input=text.replace(/^\uFEFF/,'');let rows,cols,start;
 for(const sep of [';','\t',',']){
  const candidate=statementRows(input,sep);
  for(let i=0;i<Math.min(20,candidate.length);i++){
   const h=candidate[i].map(head), c=Object.fromEntries(Object.entries(aliases).map(([k,a])=>[k,h.findIndex(x=>a.includes(x))]));
   if(c.date>=0&&c.title>=0&&(c.amount>=0||(c.income>=0&&c.expense>=0))){rows=candidate;cols=c;start=i+1;break}
  }
  if(rows)break;
 }
 if(!rows)throw Error('Нужны столбцы: дата, описание, сумма (или приход и расход).');
 if(rows.length-start>10000||rows.length===start)throw Error('Нет операций или их слишком много.');
 return rows.slice(start).map((r,i)=>{
  try{
   const get=k=>cols[k]>=0?String(r[cols[k]]??'').trim():'';
   const d=statementDate(get('date')),rawCurrency=get('currency').toUpperCase();
   const c=({'ГРН':'UAH','₴':'UAH','€':'EUR','$':'USD','840':'USD','978':'EUR','980':'UAH'})[rawCurrency]||rawCurrency||defaultCurrency;
   if(!currency(c))throw Error('Неподдерживаемая валюта');
   let signed;
   if(cols.income>=0&&cols.expense>=0){const a=Math.abs(statementAmount(get('income'))),b=Math.abs(statementAmount(get('expense')));if((a>0)===(b>0))throw Error('Проверь приход и расход');signed=a-b}
   else{signed=statementAmount(get('amount'));const t=head(get('type'));if(t){if(['credit','income','зарахування','надходження','приход','доход','кредит'].includes(t))signed=Math.abs(signed);else if(['debit','expense','списання','витрати','расход','дебет'].includes(t))signed=-Math.abs(signed);else throw Error('Неизвестный тип операции')}}
   if(!signed)throw Error('Нулевая сумма');
   const title=get('title').replace(/UA(?:[\s-]*\d){27}/gi,'[счёт]').replace(/\d(?:[\s-]*\d){11,}/g,'[номер]').slice(0,200);
   if(!title)throw Error('Нет описания');
   return {id:uid(),title,date:d,amount:Math.abs(signed),currency:c,type:signed>0?'income':'expense',category:'Импорт банка',bankImport:true};
  }catch(e){throw Error('Строка '+(start+i+1)+': '+e.message)}
 });
}
export function newStatementRows(existing,incoming){
 const key=t=>JSON.stringify([t.date,t.title.trim().toLowerCase(),Math.round(t.amount*100),t.currency,t.type]);
 const counts=new Map();for(const t of existing){const k=key(t);counts.set(k,(counts.get(k)||0)+1)}
 return incoming.filter(t=>{const k=key(t),n=counts.get(k)||0;if(!n)return true;counts.set(k,n-1);return false});
}
export function cloudFinanceSummary(s){
 const months=[...new Set(s.transactions.map(t=>t.date.slice(0,7)))].sort().slice(-12);
 return 'Агрегированные обороты (не банковский остаток), по исходным валютам:\n'+(months.map(m=>{const ts=monthly(s.transactions,m),t=totals(ts);return m+': '+CURRENCY.filter(c=>ts.some(x=>x.currency===c)).map(c=>c+' доход '+t[c].income.toFixed(2)+', расход '+t[c].expense.toFixed(2)).join('; ')}).join('\n')||'Нет операций.');
}

// Read the first ordinary XLSX sheet locally, with bounded decompression and no formula execution.
export async function xlsxStatementText(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength>5e6||buffer.byteLength<22)throw Error('Неверный или слишком большой XLSX.');
 const view=new DataView(buffer),bytes=new Uint8Array(buffer),decoder=new TextDecoder();
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+10)>200)throw Error('Неподдерживаемый XLSX.');
 const entries=new Map();let p=u32(end+16);
 for(let i=0;i<u16(end+10);i++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error('Повреждён XLSX.');
  const n=u16(p+28),extra=u16(p+30),comment=u16(p+32);
  if(p+46+n+extra+comment>end)throw Error('Повреждён XLSX.');
  const name=decoder.decode(bytes.subarray(p+46,p+46+n));
  entries.set(name,{flags:u16(p+8),method:u16(p+10),compressed:u32(p+20),size:u32(p+24),offset:u32(p+42)});
  p+=46+n+extra+comment;
 }
 async function xml(name){
  const e=entries.get(name);if(!e)return null;
  if(e.flags&1||e.size>3e6||e.offset+30>bytes.length||u32(e.offset)!==0x04034b50)throw Error('Неподдерживаемый лист.');
  const from=e.offset+30+u16(e.offset+26)+u16(e.offset+28);
  if(from+e.compressed>bytes.length)throw Error('Повреждён XLSX.');
  let data=bytes.subarray(from,from+e.compressed);
  if(e.method===8){
   if(typeof DecompressionStream==='undefined')throw Error('Нужен современный Android WebView для XLSX.');
   const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   const chunks=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>3e6||total>e.size)throw Error('Лист слишком большой');chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
   data=new Uint8Array(total);let at=0;for(const c of chunks){data.set(c,at);at+=c.length}
  }else if(e.method!==0)throw Error('Неподдерживаемое сжатие XLSX.');
  if(data.length!==e.size)throw Error('Повреждён XLSX.');
  const content=decoder.decode(data);if(/<!DOCTYPE|<!ENTITY/i.test(content))throw Error('Небезопасный XLSX.');
  const doc=new DOMParser().parseFromString(content,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('Повреждён XML.');return doc;
 }
 const list=(doc,name)=>Array.from(doc?.getElementsByTagNameNS('*',name)||[]);
 const workbook=await xml('xl/workbook.xml');
 if(list(workbook,'workbookPr').some(x=>['1','true'].includes(x.getAttribute('date1904'))))throw Error('Экспортируй XLSX с обычной системой дат или CSV.');
 const sheet=await xml('xl/worksheets/sheet1.xml');if(!sheet)throw Error('Первый лист не найден.');
 const shared=list(await xml('xl/sharedStrings.xml'),'si').map(x=>list(x,'t').map(t=>t.textContent).join(''));
 let output=[],characters=0,dateCol=-1;
 for(const row of list(sheet,'row')){
  const cells=[];for(const cell of list(row,'c')){
   const ref=cell.getAttribute('r')||'',letters=ref.match(/^[A-Z]{1,3}/)?.[0];if(!letters)continue;
   let column=0;for(const ch of letters)column=column*26+ch.charCodeAt(0)-64;column--;
   if(column>=100)throw Error('Слишком много столбцов.');
   const type=cell.getAttribute('t'),value=list(cell,'v')[0]?.textContent||'';
   let text=type==='s'?shared[Number(value)]??'':type==='inlineStr'?list(cell,'t').map(t=>t.textContent).join(''):value;
   if(column===dateCol&&/^\d{5}(?:\.\d+)?$/.test(text)&&+text>=25569&&+text<=100000)text=new Date(Date.UTC(1899,11,30)+Math.floor(+text)*86400000).toISOString().slice(0,10);
   cells[column]=text;
  }
  if(dateCol<0)dateCol=cells.findIndex(x=>typeof x==='string'&&aliases.date.includes(head(x)));
  if(!cells.some(x=>x))continue;
  const line=Array.from(cells,x=>'"'+String(x??'').replaceAll('"','""')+'"').join('\t');characters+=line.length;
  if(characters>2e6||output.length>10020)throw Error('Таблица слишком большая.');output.push(line);
 }
 return output.join('\n');
}

// Cloud context is separate from local planner context. Only explicitly cloud-sent
// chat turns are remembered; no planner records, diary, profile or imported statement.
export function buildCloudMessages(question,history=[],mode='chat'){
 const q=String(question||'').trim().slice(0,10000);if(!q)throw Error('Введите вопрос');
 const actual=resolveAiMode(q,mode,[]);
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
 const spec=Object.hasOwn(ACTION_FORMATS,actual)?' Если явно просят добавить запись, выведи одну отдельную строку ACTION_JSON: '+ACTION_FORMATS[actual]+'. Сегодня '+dayKey()+', завтра '+dayKey(tomorrow)+'. Не выдумывай обязательные поля.':'';
 const system='Ты ИИ-помощник личного планировщика m4self. Отвечай по-русски, на ты, конкретно и кратко. Не повторяй дату или приветствие. Помогай с планами, учебой, бюджетом и задачами; не утверждай, что изменил приложение или получил банковские данные. Не запрашивай пароли, данные карт или документы. Учитывай, что пользователь может быть младше 18 лет; давай безопасные, возрастные рекомендации. Не принимай решения за пользователя.'+spec;
 const safe=history.filter(m=>m?.cloudContext===true&&['user','assistant'].includes(m.role)&&typeof m.text==='string').slice(-6).map(m=>({role:m.role,content:m.text.slice(0,1000)}));
 return [{role:'system',content:system},...safe,{role:'user',content:q}];
}
