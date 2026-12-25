import {buildCloudMessages,xlsxStatementText,parseNbuRates,parseStatement,newStatementRows,cloudFinanceSummary,balanceSeries,dailyPlan,localSummary,safeBatch,planInsert,DEFAULT_ACCENT,validAccent,accentPalette,AREAS,CURRENCY,uid,dayKey,initial,load,save,validate,convert,totals,totalConverted,goalProgress,wishProgress,monthly,expenseCategories,moneyText,safeUrl,report,calendarICS,makePin,verifyPin,createStorage,widgetSnapshot,buildAiPrompt,parseAiProposal,quickDraft,resolveAiMode,localAppGuide,weakAiReply,displayAiAnswer,backupSummary,importState,recoveryState,restorePrevious} from './core.js';
const $=s=>document.querySelector(s), main=$('#main'), dlg=$('#modal');
const storage=createStorage(localStorage,window.M4selfAndroid);
const nativeVault=typeof window.M4selfAndroid?.vaultRead==='function';
let state, readError='', editable=true;
try{state=load(storage)}catch(e){state=initial();readError='Не удалось прочитать сохранение. Импортируйте резервную копию. Старые данные не перезаписываются.';editable=false}
if(nativeVault&&editable){try{storage.getItem('m4self-before-import-v1')}catch{readError='Не удалось перенести копию отката. Основное сохранение доступно; старая копия не удалена.';}}
let page='home', taskFilter='open', areaFilter='all', financeMonth=dayKey().slice(0,7), selected=dayKey(), calendarMonth=selected.slice(0,7), installPrompt=null, toastTimer, locked=false;
let renderedPage=null,hiddenSince=0,pinFailures=0,pinWaitUntil=0,pinBusy=false;
const VIEWS=[
 ['home','Главная','home'],['calendar','Календарь','calendar'],['tasks','Задачи','check'],['goals','Цели','target'],['finance','Финансы','wallet'],['wishes','Покупки','bag'],['study','Учёба и НМТ','book'],['architecture','Архитектурный рисунок','pen'],['work','Работа и фриланс','briefcase'],['media','Медийка и стриминг','video'],['statistics','Статистика','chart'],['diary','Личный дневник','journal'],['assistant','Обзор и помощник','sparkles'],['settings','Настройки','settings']];
const ICONS={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5h.01m3 0h.01m3 0h.01"/>',check:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8v-2l14-3v2m4 8h-6a2 2 0 0 0 0 4h6"/>',bag:'<path d="M5 8h14l2 13H3L5 8zM9 10V6a3 3 0 0 1 6 0v4"/>',book:'<path d="M12 5v16m0-16c-4-3-7-3-9-2v16c3-1 6-1 9 2 3-3 6-3 9-2V3c-2-1-5-1-9 2z"/>',pen:'<path d="m4 20 1-5L16 4l4 4L9 19l-5 1zm10-14 4 4M3 21h18"/>',briefcase:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V4h8v3M3 13h18m-11 0v2h4v-2"/>',video:'<rect x="3" y="5" width="14" height="14" rx="3"/><path d="m17 10 4-3v10l-4-3"/>',chart:'<path d="M4 20V4m0 16h16M9 17v-6m5 6V7m5 10V4"/>',journal:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M5 7H3m2 5H3m2 5H3m6-10h7m-7 5h7"/>',sparkles:'<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2zm7 0v4m-2-2h4"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',plus:'<path d="M12 5v14M5 12h14"/>',edit:'<path d="m4 20 1-5L16 4l4 4L9 19l-5 1zm10-14 4 4"/>',left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',trash:'<path d="M4 7h16M9 7V3h6v4M6 7l1 14h10l1-14M10 11v6m4-6v6"/>'};
const ico=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]??ICONS.more)+'</svg>';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const money=(n,c=state.settings.currency)=>moneyText(n,c);
const ruDate=d=>d?new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'Без срока';
const today=()=>dayKey();
const dateLong=()=>new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
const byId=(kind,id)=>state[kind].find(x=>x.id===id);
const opt=(values,value)=>values.map(([k,t])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(t)+'</option>').join('');
const curOpts=v=>opt(CURRENCY.map(c=>[c,c]),v);
const field=(label,name,value='',type='text',extra='')=>'<label>'+esc(label)+'<input name="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const areaOpts=v=>opt(Object.entries(AREAS),v);
const btn=(label,action,attrs='',style='primary')=>'<button class="'+style+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';
const add=(label,kind,attrs='')=>btn(ico('plus')+esc(label),'add','data-kind="'+kind+'" '+attrs);
const iconBtn=(icon,action,attrs='',title='Изменить')=>'<button type="button" class="icon-btn" data-action="'+action+'" '+attrs+' aria-label="'+esc(title)+'" title="'+esc(title)+'">'+ico(icon)+'</button>';
const pbar=n=>'<div class="progress" role="progressbar" aria-valuenow="'+Math.max(0,Math.min(100,n))+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+Math.max(0,Math.min(100,n))+'%"></div></div>';
const panel=(html,cls='')=>'<section class="panel '+cls+'">'+html+'</section>';
const empty=(icon,title,desc,action='')=>'<div class="empty"><div class="stat-icon">'+ico(icon)+'</div><h3>'+esc(title)+'</h3>'+(desc?'<p>'+esc(desc)+'</p>':'')+action+'</div>';
const heading=(title,desc,action='')=>'<div class="heading"><div><h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div>'+action+'</div>';
const section=(title,action='')=>'<div class="section-head"><h2>'+esc(title)+'</h2>'+action+'</div>';
const linkPage=(label,p)=>btn(esc(label),'nav','data-page="'+p+'"','link-btn');
const row=(html,cls='')=>'<div class="row '+cls+'">'+html+'</div>';
const labelChip=(t,cls='')=>'<span class="chip '+cls+'">'+esc(t)+'</span>';
function toast(t){clearTimeout(toastTimer);const el=$('#toast');el.textContent=t;el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,3200)}
function persist(){if(!editable){toast('Сохранение отключено. Импортируйте резервную копию.');return false}try{save(storage,state);return true}catch{toast('Не удалось сохранить: проверьте свободное место.');return false}}
function commit(){const ok=persist();render();if(ok)toast('Сохранено')}
function nav(p){if(page==='assistant'&&p!=='assistant')window.M4selfAndroid?.voiceCancel?.();if(!VIEWS.some(x=>x[0]===p)&&p!=='more')p='home';page=p;window.location.hash=p;render();window.scrollTo(0,0)}
function brand(){return '<button type="button" class="wordmark" data-action="nav" data-page="home" aria-label="m4self — на главную"><span class="brand-mark">m<span>4</span></span><span class="brand-name">m4self</span></button>'}
function applyTheme(value=state.settings.accent){const style=document.documentElement?.style;if(!style)return;const p=accentPalette(value);for(const [k,v] of Object.entries({accent:p.text,purple:p.text,"accent-raw":p.raw,"accent-rgb":p.rgb,"accent-highlight":p.highlight}))style.setProperty("--"+k,v)}
let lastNavPage=null;
function navigation(){
 if(lastNavPage===page)return;lastNavPage=page;
 const make=(key,title,i,active=page===key)=>'<button data-action="nav" data-page="'+key+'" class="nav-btn '+(active?'active':'')+'" '+(active?'aria-current="page"':'')+'>'+ico(i)+'<span>'+esc(title)+'</span></button>';
 $('#sidebar').innerHTML=brand()+VIEWS.map(x=>make(...x)).join('');
 const mobile=$('#mobile-nav'), mobileViews=[['home','Главная','home'],['calendar','Календарь','calendar'],['tasks','Задачи','check'],['finance','Финансы','wallet'],['more','Ещё','more']];
 const index=mobileViews.findIndex(x=>x[0]===page), activeIndex=index<0?4:index;
 mobile.style?.setProperty('--nav-index',String(activeIndex));
 mobile.innerHTML=mobileViews.map((x,i)=>make(...x,i===activeIndex)).join('');
}
let lastWidgetJson='',lastPrivateScreen=null;
function syncWidget(){try{const bridge=window.M4selfAndroid;if(!bridge)return;const privacy=!editable||Boolean(state.settings.pin);if(lastPrivateScreen!==privacy){bridge.privateScreen?.(privacy);lastPrivateScreen=privacy}if(bridge.updateWidget){const json=JSON.stringify(editable?widgetSnapshot(state):{private:true,goals:0,due:{}});if(json!==lastWidgetJson){bridge.updateWidget(json);lastWidgetJson=json}}}catch(e){console.warn('Виджет недоступен',e)}}
function render(){
 applyTheme();
 syncWidget();
 navigation();
 if(locked)return;
 const renders={home:renderHome,calendar:renderCalendar,tasks:renderTasks,goals:renderGoals,finance:renderFinance,wishes:renderWishes,study:()=>renderArea('study'),architecture:()=>renderArea('architecture'),work:()=>renderArea('work'),media:()=>renderArea('media'),statistics:renderStatistics,diary:renderDiary,settings:renderSettings,assistant:renderAssistant,more:renderMore};
 const enter=renderedPage!==page;
 renderedPage=page;
 main.innerHTML='<header class="topline">'+brand()+row(iconBtn('sparkles','nav','data-page="assistant"','Обзор')+iconBtn('settings','nav','data-page="settings"','Настройки'))+'</header>'+(readError?'<p class="warnbox">'+esc(readError)+'</p>':'')+'<div class="view-content'+(enter?' view-enter':'')+'">'+(renders[page]??renderHome)()+'</div>';
 if(['finance','settings'].includes(page)&&window.M4selfAndroid?.startRates&&editable)refreshRates(false);
}
function stat(label,value,icon,sub=''){return panel('<div class="row between"><small>'+esc(label)+'</small><div class="stat-icon">'+ico(icon)+'</div></div><div class="stat-value">'+esc(value)+'</div>'+(sub?'<small>'+esc(sub)+'</small>':''))}
function balance(){const t=totalConverted(state.transactions,state.settings.currency,state.settings.rates);return t}
let spanDays=7,selectedDay=-1;
function trend(compact=false){
 const n=compact?7:spanDays,{points,used,missing,change}=balanceSeries(state,n);
 if(!used)return '';
 const values=points.map(p=>p.value),min=Math.min(...values),max=Math.max(...values);
 const coords=values.map((v,i)=>[6+i*308/(n-1),max===min?42:76-68*(v-min)/(max-min)]);
 const path=coords.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
 const idx=compact||selectedDay<0?n-1:Math.min(selectedDay,n-1),[x,y]=coords[idx];
 const plot='<svg class="trendplot" viewBox="0 0 320 84" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="'+path+' L314 84 L6 84 Z" fill="url(#tint)"/><path d="'+path+'" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="currentColor" stroke="#151419" stroke-width="2"/></svg>';
 const diff=(change>0?'+':'')+money(change);
 if(compact)return '<div class="mini-line">'+plot+'<small>7 дней · '+esc(diff)+'</small></div>';
 return section(state.transactions.some(t=>t.bankImport)?'Динамика оборота':'Динамика баланса')+panel(row('<div><small>'+esc(ruDate(points[idx].date))+'</small><h2>'+esc(money(points[idx].value))+'</h2></div><div class="period">'+[7,30,90].map(d=>'<button data-action="span" data-value="'+d+'" aria-pressed="'+(d===n)+'">'+d+'д</button>').join('')+'</div>','between')+
 '<div class="plot-wrap">'+plot+'<input type="range" min="0" max="'+(n-1)+'" value="'+idx+'" id="trend-day" aria-label="День графика"></div>'+row('<small>Изменение за '+n+' дн.</small><strong>'+esc(diff)+'</strong>','between')+(missing.length?'<small>Без курса · '+esc(missing.join(', '))+'</small>':''));
}
function focusCard(){
 const {events,tasks}=dailyPlan(state),next=events.find(e=>e.time)||tasks[0]||events[0];
 const title=next?next.title:'Что запланируем?';
 return '<button class="focus08" data-action="'+(next?'edit':'nav')+'" '+(next?'data-kind="'+(events.includes(next)?'events':'tasks')+'" data-id="'+esc(next.id)+'"':'data-page="assistant"')+'><span class="focus-dot">'+ico(next?'calendar':'sparkles')+'</span><span class="grow"><small>'+esc(next?(next.time||'В фокусе'):'Личный помощник')+'</small><b>'+esc(title)+'</b></span>'+ico('right')+'</button>';
}
function autoSwitch(){return '<label class="switch-row auto08"><div><b>Автосохранение дел</b><p class="note">До 8 команд. Отмена в текущем чате.</p></div><input type="checkbox" data-action="auto-plan" '+(state.settings.autoPlan?'checked':'')+'></label>'}
function insertBatch(batch){
 const result=planInsert(state,batch);
 if(!result)return {text:'Есть повтор. Ничего не добавлено.',local:true};
 const prev=state;state=result.next;
 if(!persist()){state=prev;return {text:'Сохранить не удалось.',local:true}}
 syncWidget();
 return {text:'Добавлено · '+result.added.length+'\n'+result.added.map(({item:t})=>(t.time?t.time+' · ':'')+t.title+' · '+ruDate(t.due||t.date)).join('\n'),undo:result.added,local:true};
}
function localReply(f,question,m){
 aiChat.push({role:'user',text:question},{role:'assistant',...m});aiChat=aiChat.slice(-16);f.querySelector('[name=question]').value='';
 if(aiNative())refreshAi();else render();
 const chat=$('#ai-chat');if(chat)chat.scrollTop=chat.scrollHeight;
}

function renderHome(){
 const t=balance(), opens=state.tasks.filter(x=>!x.done), upcoming=opens.filter(x=>x.due&&x.due<=today()).sort((a,b)=>a.due.localeCompare(b.due)), ev=state.events.filter(x=>x.date===today()).sort((a,b)=>a.time.localeCompare(b.time));
 const count=state.goals.filter(x=>goalProgress(x)<100).length;
 const quick=(icon,title,sub,p)=>'<button class="home-shortcut" data-action="nav" data-page="'+p+'">'+ico(icon)+'<span class="grow">'+title+'</span><span class="shortcut-count">'+esc(sub)+'</span>'+ico('right')+'</button>';
 return '<div class="home-date">'+esc(dateLong())+'</div>'+heading('Сегодня','')+
 '<button class="balance-card metal" data-action="nav" data-page="finance" aria-label="Открыть финансы"><div class="row between"><small>'+(state.transactions.some(t=>t.bankImport)?'Чистый оборот':'Баланс')+' · '+esc(state.settings.currency)+'</small>'+ico('right')+'</div><div class="balance-value">'+esc(money(t.balance))+'</div>'+trend(true)+(t.missing.length?'<p class="note">Не учтены валюты: '+esc(t.missing.join(', '))+'</p>':'')+'</button>'+
 focusCard()+section('На сегодня',iconBtn('plus','add','data-kind="tasks"','Добавить задачу'))+
 (ev.length||upcoming.length?panel(ev.slice(0,4).map(eventRow).join('')+upcoming.slice(0,4).map(taskRow).join('')+((ev.length>4||upcoming.length>4)?linkPage('Все дела','calendar'):'')+'','today-list'):'<div class="today-empty"><span>Нет запланированных дел</span>'+linkPage('Календарь','calendar')+'</div>')+
 '<div class="home-shortcuts">'+quick('check','Задачи',opens.length,'tasks')+quick('target','Цели',count,'goals')+quick('bag','Покупки',state.wishes.length,'wishes')+'</div>';
}
function taskRow(x){
 return '<div class="item '+(x.done?'done':'')+'"><input class="task-check" type="checkbox" aria-label="Задача: '+esc(x.title)+'" data-action="toggle-task" data-id="'+esc(x.id)+'" '+(x.done?'checked':'')+'><div class="grow"><h3>'+esc(x.title)+'</h3><p>'+esc(AREAS[x.area])+(x.due?' · '+esc(ruDate(x.due)):'')+(x.priority==='high'?' · Важно':'')+'</p></div>'+iconBtn('edit','edit','data-kind="tasks" data-id="'+esc(x.id)+'"')+'</div>';
}
function renderTasks(){
 const filtered=state.tasks.filter(x=>(taskFilter==='all'||(taskFilter==='done'?x.done:!x.done))&&(areaFilter==='all'||x.area===areaFilter)).sort((a,b)=>Number(a.done)-Number(b.done)||Number(b.priority==='high')-Number(a.priority==='high')||(a.due||'9999').localeCompare(b.due||'9999'));
 return heading('Задачи','',add('Задачу','tasks'))+'<div class="pill-row">'+[['open','Активные'],['done','Готовые'],['all','Все']].map(([k,v])=>btn(esc(v),'task-filter','data-value="'+k+'"','tab '+(taskFilter===k?'active':''))).join('')+'</div><label>Направление<select id="area-filter">'+opt([['all','Все направления'],...Object.entries(AREAS)],areaFilter)+'</select></label>'+section('Список · '+filtered.length)+panel(filtered.length?filtered.map(taskRow).join(''):empty('check','Нет задач',''));
}
function goalCard(g){
 const pr=goalProgress(g);
 return panel(row('<div class="grow"><h3>'+esc(g.title)+'</h3><small>'+esc(ruDate(g.due))+'</small></div>'+labelChip(pr+'%')+iconBtn('edit','edit','data-kind="goals" data-id="'+esc(g.id)+'"'),'start')+pbar(pr)+(g.note?'<p class="details note">'+esc(g.note)+'</p>':'')+'<div class="section-margin">'+(g.steps.length?g.steps.map(s=>'<label class="item '+(s.done?'done':'')+'"><input type="checkbox" data-action="toggle-step" data-id="'+esc(g.id)+'" data-step="'+esc(s.id)+'" '+(s.done?'checked':'')+'><span class="grow">'+esc(s.title)+'</span></label>').join(''):'')+'</div>');
}
function renderGoals(){return heading('Мой путь','',add('Цель','goals'))+(state.goals.length?'<div class="stack">'+state.goals.map(goalCard).join('')+'</div>':panel(empty('target','Нет целей','')))}
function eventRow(x){return '<div class="item"><div class="event-time">'+esc(x.time||'Весь день')+'</div><div class="grow"><h3>'+esc(x.title)+'</h3>'+(x.note?'<p>'+esc(x.note)+'</p>':'')+'</div>'+iconBtn('edit','edit','data-kind="events" data-id="'+esc(x.id)+'"')+'</div>'}
function renderCalendar(){
 const start=new Date(calendarMonth+'-01T12:00:00'), year=start.getFullYear(), m=start.getMonth(), first=(start.getDay()+6)%7, count=new Date(year,m+1,0).getDate();
 let days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>'<div class="cal-label">'+d+'</div>').join('')+'<div></div>'.repeat(first);
 for(let d=1;d<=count;d++){const key=dayKey(new Date(year,m,d,12)), dot=state.events.some(x=>x.date===key)||state.tasks.some(x=>x.due===key&&!x.done);days+='<button class="cal-day '+(key===selected?'selected ':'')+(key===today()?'today':'')+'" data-action="pick-date" data-date="'+key+'">'+d+(dot?'<span class="dot"></span>':'')+'</button>'}
 const ev=state.events.filter(x=>x.date===selected).sort((a,b)=>a.time.localeCompare(b.time)), ts=state.tasks.filter(x=>x.due===selected&&!x.done);
 return heading('Календарь','',add('Событие','events','data-date="'+selected+'"'))+panel(row(iconBtn('left','month','data-dir="-1"','Предыдущий месяц')+'<h2 class="grow" style="text-align:center;text-transform:capitalize">'+esc(start.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}))+'</h2>'+iconBtn('right','month','data-dir="1"','Следующий месяц'),'between')+'<div class="calendar section-margin">'+days+'</div>')+section(ruDate(selected),btn('Сегодня','today','','link-btn'))+panel(ev.length||ts.length?ev.map(eventRow).join('')+ts.map(taskRow).join(''):empty('calendar','Нет событий',''))+panel('<details class="fold08"><summary>Экспорт календаря</summary><p class="note section-margin">Файл .ics для Google Calendar. Без синхронизации.</p><div class="section-margin">'+btn(ico('download')+' Экспорт .ics','calendar-export','','secondary wide')+'</div></details>','fold-panel');
}
const LESSONS=[['budget','Бюджет','Записывайте доходы и расходы отдельно. Сначала обязательные расходы, затем цели и необязательные покупки.'],['reserve','Резерв','Часть доступных денег оставляйте на непредвиденные траты. Размер резерва зависит от ваших обстоятельств.'],['cost','Полная стоимость','У покупки могут быть дополнительные расходы: аксессуары, доставка, обслуживание. Сравнивайте полную стоимость.'],['currency','Валюты','Не учтены: разных валютах нельзя просто складывать. Для сравнения используйте актуальные курсы и храните исходную валюту.'],['needs','Приоритеты','Разделяйте необходимые расходы и желания. Перед крупной покупкой сравните альтернативы и сроки накопления.']];
function transactionRow(x){return '<div class="item"><div class="stat-icon">'+ico('wallet')+'</div><div class="grow"><h3>'+esc(x.title)+'</h3><p>'+esc(x.category)+' · '+esc(ruDate(x.date))+'</p></div><div class="right '+(x.type==='income'?'positive':'')+'">'+esc((x.type==='income'?'+':'−')+money(x.amount,x.currency))+'</div>'+iconBtn('edit','edit','data-kind="transactions" data-id="'+esc(x.id)+'"')+'</div>'}
function budgetCard(b){const relevant=monthly(state.transactions,b.month).filter(x=>x.type==='expense'&&x.category===b.title),total=totalConverted(relevant,b.currency,state.settings.rates),pct=b.amount?Math.round(total.expense/b.amount*100):0;return panel(row('<div class="grow"><h3>'+esc(b.title)+'</h3><small>'+esc(b.month)+'</small></div>'+iconBtn('edit','edit','data-kind="budgets" data-id="'+esc(b.id)+'"'))+pbar(pct)+row('<small>'+esc(money(total.expense,b.currency))+' / '+esc(money(b.amount,b.currency))+'</small>'+labelChip(pct+'%',pct>100?'red':''),'between')+(total.missing.length?'<p class="note">Нет курса: '+esc(total.missing.join(', '))+'</p>':''))}
function renderFinance(){
 const base=state.settings.currency, t=balance(), raw=totals(state.transactions), mt=monthly(state.transactions,financeMonth), summary=totalConverted(mt,base,state.settings.rates),cats=expenseCategories(mt,base,state.settings.rates);
 const has=state.transactions.some(x=>x.currency!==base);
 return heading('Финансы','',add('Операцию','transactions'))+
 '<label>Валюта отображения<select id="currency-switch">'+curOpts(base)+'</select></label><div class="section-margin">'+panel('<small>'+(state.transactions.some(t=>t.bankImport)?'Чистый оборот · ':'Общий баланс · ')+esc(base)+'</small><div class="big">'+esc(money(t.balance))+'</div>'+ (t.missing.length?'<p class="warnbox">Не учтены: '+esc(t.missing.join(', '))+'. Укажи курсы.</p>':'')+ (has?'<div class="line"></div>'+CURRENCY.filter(c=>state.transactions.some(x=>x.currency===c)).map(c=>row('<small>'+c+'</small><strong>'+esc(money(raw[c].balance,c))+'</strong>','between')).join(''):'')+ (has?'<button class="link-btn" data-action="nav" data-page="settings">Настройки курсов</button>':''),'hero')+'</div>'+
 trend()+section('За месяц')+'<label>Месяц<input type="month" id="finance-month" value="'+esc(financeMonth)+'"></label><div class="grid section-margin">'+stat('Доходы',money(summary.income),'wallet')+stat('Расходы',money(summary.expense),'chart')+'</div>'+
 panel('<div class="row between"><div><h3>Выписка банка</h3><small>CSV / XLSX</small></div>'+btn('Импорт','bank-import','','secondary small-btn')+'</div><div class="line"></div>'+exchangeLink()+(state.transactions.some(t=>t.bankImport)?'<p class="note section-margin">Импорт отражает оборот за период, не остаток счёта.</p>':'')+btn('Анализ расходов в ИИ','bank-cloud','','secondary wide section-margin'))+section('Операции',add('Добавить','transactions'))+panel(mt.length?mt.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(transactionRow).join(''):empty('wallet','Нет операций',''))+
 section('Месячный бюджет',add('Лимит','budgets','data-month="'+financeMonth+'"'))+(state.budgets.filter(x=>x.month===financeMonth).length?'<div class="stack">'+state.budgets.filter(x=>x.month===financeMonth).map(budgetCard).join('')+'</div>':panel(empty('target','Нет лимитов','')))+
 section('Категории расходов')+panel(cats.length?cats.map(([n,v])=>'<div class="bar-row">'+row('<small>'+esc(n)+'</small><small>'+esc(money(v))+'</small>','between')+pbar(summary.expense?100*v/summary.expense:0)+'</div>').join(''):empty('chart','Нет расходов',''))+
 panel('<details class="fold08"><summary>Финансовая грамотность</summary><div class="stack section-margin">'+LESSONS.map(([id,n,t])=>'<details class="lesson"><summary>'+esc(n)+'</summary><p>'+esc(t)+'</p><label class="row"><input type="checkbox" data-action="lesson" data-id="'+id+'" '+(state.lessons.includes(id)?'checked':'')+'> Прочитано</label></details>').join('')+'</div></details>','fold-panel');
}
function wishCard(w){
 const h=w.history.slice().sort((a,b)=>a.date.localeCompare(b.date)), last=h.at(-1), url=safeUrl(w.url);
 return panel(row('<div class="grow"><h3>'+esc(w.title)+'</h3>'+ (url?'<a class="small" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Открыть магазин</a>':'')+'</div>'+iconBtn('edit','edit','data-kind="wishes" data-id="'+esc(w.id)+'"'),'start')+
 '<div class="grid section-margin"><div><small>Последняя цена</small><div class="finance-stat">'+(last?esc(money(last.price,w.currency)):'—')+'</div></div><div><small>Желаемая цена</small><div class="finance-stat">'+esc(money(w.target,w.currency))+'</div></div></div>'+
 pbar(wishProgress(w))+row('<small>Накоплено '+esc(money(w.saved,w.currency))+'</small>'+labelChip(wishProgress(w)+'%'),'between')+
 (h.length?'<details class="lesson section-margin"><summary>История цен · '+h.length+'</summary>'+h.slice().reverse().map(x=>row('<small>'+esc(ruDate(x.date))+'</small><strong>'+esc(money(x.price,w.currency))+'</strong>','between')).join('')+'</details>':'')+
 '<div class="section-margin">'+btn(ico('plus')+' Записать цену','price','data-id="'+esc(w.id)+'"','secondary wide')+'</div>');
}
function renderWishes(){return heading('Покупки','',add('Покупку','wishes'))+'<div class="stack">'+(state.wishes.length?state.wishes.slice().sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')).map(wishCard).join(''):panel(empty('bag','Нет покупок','')))+'</div>'}
const AREACOPY={study:['Учёба и НМТ','Предметы, тесты и подготовка к поступлению.'],architecture:['Архитектурный рисунок','Практика, перспектива и задания по рисунку.'],work:['Работа и фриланс','Клиенты, проекты, заказы и навыки.'],media:['Медийка и стриминг','Публикации, идеи, эфиры и развитие каналов.']};
function renderArea(area){
 const ts=state.tasks.filter(t=>t.area===area),done=ts.filter(t=>t.done).length;
 return heading(AREACOPY[area][0],'',add('Задачу','tasks','data-area="'+area+'"'))+'<div class="grid">'+stat('Открытые',ts.length-done,'check')+stat('Выполнено',done,'target')+'</div>'+section('План')+panel(ts.length?ts.slice().sort((a,b)=>Number(a.done)-Number(b.done)).map(taskRow).join(''):empty('pen','Нет задач',''));
}
const MOODS={great:'Отлично',good:'Хорошо',neutral:'Спокойно',low:'Усталость',bad:'Тяжело'};
function renderDiary(){
 const ds=state.diary.slice().sort((a,b)=>b.date.localeCompare(a.date));
 return heading('Личный дневник','',add('Запись','diary'))+(ds.length?'<div class="stack">'+ds.map(x=>panel(row('<div class="grow"><small>'+esc(ruDate(x.date))+' · '+esc(MOODS[x.mood])+'</small><h3>'+esc(x.title||'Запись')+'</h3></div>'+iconBtn('edit','edit','data-kind="diary" data-id="'+esc(x.id)+'"'),'start')+'<p class="details note-value">'+esc(x.text)+'</p>')).join('')+'</div>':panel(empty('journal','Нет записей','')));
}
function renderStatistics(){
 const done=state.tasks.filter(x=>x.done).length, months=Array.from({length:6},(_,i)=>{const d=new Date();d.setMonth(d.getMonth()-5+i,1);const key=dayKey(d).slice(0,7);return {label:d.toLocaleDateString('ru-RU',{month:'short'}),...totalConverted(monthly(state.transactions,key),state.settings.currency,state.settings.rates)}});
 const max=Math.max(1,...months.flatMap(x=>[x.income,x.expense]));
 return heading('Статистика','')+'<div class="grid">'+stat('Выполнено задач',done,'check',state.tasks.length+' всего')+stat('Завершено целей',state.goals.filter(x=>goalProgress(x)===100).length,'target',state.goals.length+' всего')+'</div>'+trend()+section('Доходы и расходы · 6 месяцев')+panel(state.transactions.length?'<div class="chart" role="img" aria-label="График доходов и расходов за шесть месяцев">'+months.map(x=>'<div class="chart-col"><div class="chart-bars"><i title="'+esc(money(x.income))+'" style="height:'+100*x.income/max+'%"></i><i class="exp" title="'+esc(money(x.expense))+'" style="height:'+100*x.expense/max+'%"></i></div><small>'+esc(x.label)+'</small></div>').join('')+'</div><div class="row"><span class="chip">Доходы</span><span class="chip neutral">Расходы</span></div><div class="line"></div>'+months.map(x=>row('<small>'+esc(x.label)+'</small><small>'+esc(money(x.income))+' / '+esc(money(x.expense))+'</small>','between')).join(''):empty('chart','Нет операций',''))+
 section('По направлениям')+panel(Object.entries(AREAS).map(([k,n])=>{const ts=state.tasks.filter(x=>x.area===k),d=ts.filter(x=>x.done).length;return '<div class="bar-row">'+row('<small>'+esc(n)+'</small><small>'+d+' / '+ts.length+'</small>','between')+pbar(ts.length?d/ts.length*100:0)+'</div>'}).join(''));
}
let aiChat=[],aiPending=null,aiContext=true,aiMode='auto',aiLastMarkup='',voiceSeen=0;
let draftMessage=null;
const DRAFT_NAMES={tasks:'Задача',goals:'Цель',events:'Событие',transactions:'Операция',wishes:'Покупка'};
function voiceNative(){return typeof window.M4selfAndroid?.voiceStatus==='function'}
function readVoice(){try{return JSON.parse(window.M4selfAndroid.voiceStatus())}catch{return {available:false}}}
function aiNative(){return typeof window.M4selfAndroid?.aiStatus==='function'}
function readAi(){try{return JSON.parse(window.M4selfAndroid.aiStatus())}catch{return {available:false}}}
function cloudNative(){return typeof window.M4selfAndroid?.cloudStatus==='function'}
function readCloud(){try{return JSON.parse(window.M4selfAndroid.cloudStatus())}catch{return {ready:false,busy:false}}}
function collectAi(s){
 if(!aiPending||aiPending.cloud||Number(s.requestId)!==aiPending.id||s.busy)return;
 const raw=s.answer||'',proposal=parseAiProposal(raw,aiPending.mode);
 const weak=!proposal&&!!raw&&!/^(Ошибка|Не удалось|Остановлено)/.test(raw)&&weakAiReply(raw,aiPending.question);
 const answer=weak?'Модель не смогла ответить по существу. Попробуй уточнить запрос или подключить более мощный ИИ.':displayAiAnswer(raw,aiPending.question)||s.message||(proposal?'Подготовил черновик.':'Не удалось сформировать ответ. Попробуй переформулировать вопрос.');
 const fallback=!weak&&!proposal&&['task','goal'].includes(aiPending.mode)&&raw&&!raw.startsWith('Ошибка')&&!raw.startsWith('Не удалось')&&!raw.startsWith('Остановлено')?{kind:aiPending.mode==='task'?'tasks':'goals',draft:{title:'',due:'',note:answer.slice(0,1000),...(aiPending.mode==='task'?{area:'personal',priority:'normal'}:{steps:[]})},manual:true}:null;
 aiChat.push({role:'assistant',text:answer,proposal:proposal||fallback,guide:weak});aiChat=aiChat.slice(-16);aiPending=null;
}
function collectCloud(s){
 if(!aiPending?.cloud||s.busy||Number(s.requestId)!==aiPending.id)return;
 const raw=s.answer||'',proposal=parseAiProposal(raw,aiPending.mode);
 const answer=raw?displayAiAnswer(raw,aiPending.question)||'Черновик готов.':s.message||'Нет ответа. Попробуй ещё раз.';
 aiChat.push({role:'assistant',text:answer,proposal,cloudContext:!!raw&&!aiPending.privateTurn});
 aiChat=aiChat.slice(-16);aiPending=null;
}
function startCloud(question,privateTurn=false,display=question){
 const c=readCloud();if(!c.ready||c.busy||aiPending){toast('Подключи облачный ИИ или дождись ответа.');return false}
 const actual=privateTurn?'chat':resolveAiMode(question,aiMode,aiChat);
 const messages=buildCloudMessages(question,privateTurn?[]:aiChat,actual);
 const request=Number(window.M4selfAndroid.cloudAsk(JSON.stringify(messages)));
 if(request<=0){toast('Не удалось отправить запрос');return false}
 aiChat.push({role:'user',text:display,cloudContext:!privateTurn});aiChat=aiChat.slice(-15);
 aiPending={id:request,cloud:true,privateTurn,mode:actual,question:display};return true;
}
function chatMarkup(s){
 const bubbles=aiChat.map((m,i)=>'<div class="ai-bubble '+(m.role==='user'?'ai-user':'ai-bot')+'"><small>'+('user'===m.role?'Ты':m.local?'Быстрая команда':m.guide?'m4self · подсказка':'ИИ')+'</small><div class="ai-text">'+esc(m.text)+'</div>'+
 (m.undo?'<button class="link-btn" data-action="undo-batch" data-id="'+i+'">Отменить добавление</button>':'')+
 (m.batch?'<button class="secondary wide" data-action="save-batch" data-id="'+i+'">Добавить все</button>':'')+
 (m.proposal?'<div class="ai-draft"><strong>'+esc(m.proposal.draft.title||'Создать черновик из ответа')+'</strong><p class="note">'+esc(DRAFT_NAMES[m.proposal.kind]||'Черновик')+(m.proposal.kind==='events'?' · '+esc(m.proposal.draft.date)+' '+esc(m.proposal.draft.time):'')+'</p><button class="secondary wide" data-action="ai-apply" data-id="'+i+'">Проверить и добавить</button></div>':'')+'</div>').join('');
 const pending=aiPending?'<div class="ai-bubble ai-bot"><small>ИИ · '+(s.answer?'отвечает':'думает')+'</small><div class="ai-text">'+esc(displayAiAnswer(s.answer,aiPending.question)||s.message||'Ожидаю ответ…')+'</div></div>':'';
 return bubbles+pending||'<p class="note">Начни разговор или выбери команду.</p>';
}
function aiPanel(){
 const native=aiNative(), s=native?readAi():{available:false,ready:false,busy:false},c=readCloud();if(native)collectAi(s);collectCloud(c);aiLastMarkup=chatMarkup(aiPending?.cloud?c:s);
 const v=voiceNative()?readVoice():{available:false};
 const mic='<button id="voice-button" type="button" class="secondary" data-action="voice-start" '+(!v.available?'disabled':'')+' aria-label="Голосовой ввод"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"/></svg>Голос</button>';
 return panel('<div class="row between"><div><h3>Личный помощник</h3></div><button class="secondary small-btn" data-action="ai-new">Новый чат</button></div>'+
 '<div class="cloud08 section-margin"><div><h3>Облачный ИИ</h3><small id="cloud-state">'+(c.ready?'Подключён · ответы здесь':cloudNative()?'Подключи бесплатный ключ':'Подключение в Android APK')+'</small></div>'+btn(c.ready?'Настроить':'Подключить','cloud','id="cloud-connect"','secondary small-btn')+'</div>'+
 (native?'<details class="fold08 section-margin"><summary>Локальный ИИ</summary><div id="ai-status" class="note section-margin" role="status">'+esc(s.ready?'Готов к работе':'Модель не установлена')+'</div><div id="ai-setup" '+(s.ready?'hidden':'')+' class="stack section-margin"><button id="ai-install" class="secondary wide" data-action="ai-download" data-value="large">Модель · 1,28 ГБ</button><button class="secondary wide" data-action="ai-download" data-value="small">Компактная · 397 МБ</button></div><div id="ai-options" '+(!s.ready?'hidden':'')+' class="stack section-margin"><button class="secondary wide" data-action="ai-remove">Удалить модель</button></div></details>':'')+
 '<div class="ai-short08">'+['План на день','Сколько у меня задач?','Баланс'].map(q=>btn(q,'summary','data-value="'+q+'"','chip')).join('')+'</div>'+
 '<div id="ai-chat" class="ai-chat section-margin" role="log">'+aiLastMarkup+'</div>'+
 '<form id="ai-form" class="form-grid section-margin"><details class="ai-extra"><summary>Дополнительно</summary><label>Режим<select name="mode" id="ai-mode">'+opt([['auto','Автоматически'],['chat','Диалог'],['event','Событие'],['task','Задача'],['goal','Цель'],['transaction','Финансовая операция'],['wish','Покупка']],aiMode)+'</select></label>'+autoSwitch()+'<label class="switch-row"><div><b>Данные m4self</b><p class="note">Без дневника.</p></div><input name="useContext" id="ai-context" type="checkbox" '+(aiContext?'checked':'')+'></label></details><label class="ai-message-label"><span class="sr-only">Сообщение</span><textarea name="question" maxlength="600" rows="2" placeholder="Напиши что нужно…" required></textarea></label><div class="ai-composer">'+mic+'<button id="ai-send" type="submit" class="primary" '+(s.busy||c.busy?'disabled':'')+'>Отправить</button></div><div id="voice-status" class="note" role="status">'+(v.available?'Проверь распознанный текст.':'')+'</div><button id="ai-stop" type="button" class="secondary wide" data-action="ai-stop" '+( !s.busy&&!c.busy?'hidden':'')+'>Остановить</button></form>');
}
function refreshVoice(){
 if(!voiceNative()||page!=='assistant'||locked)return;
 const v=readVoice(),status=$('#voice-status'),button=$('#voice-button');
 if(status){const msg=v.message||(v.available?'':'');if(status.textContent!==msg)status.textContent=msg;status.hidden=!msg}
 if(button){button.disabled=!v.available;const action=v.busy?'voice-cancel':'voice-start';if(button.dataset.action!==action){button.dataset.action=action;button.innerHTML=v.busy?'Остановить запись':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"/></svg>Голос';}}
 if(!v.busy&&v.text&&Number(v.id)>voiceSeen){
  voiceSeen=Number(v.id);const field=$('#ai-form [name=question]');if(field)field.value=(field.value+(field.value?' ':'')+String(v.text)).slice(0,600);
 }
}
function refreshAi(){
 if(locked||page!=='assistant')return;refreshVoice();if(!aiNative())return;const el=$('#ai-status');if(!el)return;
 const s=readAi(),c=readCloud(),wasPending=!!aiPending;collectAi(s);collectCloud(c);const status=$('#cloud-state');if(status)status.textContent=c.ready?'Подключён · ответы здесь':'Подключи бесплатный ключ';const connect=$('#cloud-connect');if(connect){connect.textContent=c.ready?'Настроить':'Подключить';connect.disabled=!!aiPending}
 const setup=$('#ai-setup');if(setup)setup.hidden=!!s.ready;
 const options=$('#ai-options');if(options)options.hidden=!s.ready;
 const install=$('#ai-install');if(install)install.disabled=!!s.busy;
 const modelState=$('#ai-model-state');if(modelState)modelState.textContent=s.ready?'Офлайн':'Локально';
 const statusText=(!s.available?'Движок недоступен на этом устройстве. ':s.ready?'Готов к работе':'Модель не установлена')+(s.message?' · '+s.message:'');if(el.textContent!==statusText)el.textContent=statusText;
 const chat=$('#ai-chat'),markup=chatMarkup(aiPending?.cloud?c:s);
 if(chat&&markup!==aiLastMarkup){const follow=wasPending||!!aiPending||chat.scrollHeight-chat.scrollTop-chat.clientHeight<80;chat.innerHTML=markup;aiLastMarkup=markup;if(follow)chat.scrollTop=chat.scrollHeight;}
 const send=$('#ai-send');if(send)send.disabled=Boolean(s.busy||c.busy);
 const stop=$('#ai-stop');if(stop)stop.hidden=!s.busy&&!c.busy;
}
function newAiChat(){window.M4selfAndroid?.cloudCancel?.();window.M4selfAndroid?.voiceCancel?.();aiChat=[];aiPending=null;aiLastMarkup='';if(aiNative()){if(readAi().operation!=='download')window.M4selfAndroid.aiClear();refreshAi()}else render()}
function renderAssistant(){return heading('ИИ','')+aiPanel()+panel('<details class="fold08"><summary>Экспорт отчёта <small>Без дневника по умолчанию</small></summary><div class="stack section-margin">'+btn(ico('download')+' Скачать отчёт','report-export','','secondary wide')+btn('Копировать отчёт','report-copy','','secondary wide')+'</div></details>','fold-panel')}
if(aiNative())setInterval(refreshAi,800);
function renderMore(){return heading('Разделы','')+'<div class="menu-grid">'+VIEWS.filter(x=>!['home','calendar','tasks','finance'].includes(x[0])).map(([k,t,i])=>'<button class="menu-item" data-action="nav" data-page="'+k+'">'+ico(i)+'<span class="grow">'+esc(t)+'</span>'+ico('right')+'</button>').join('')+'</div>'}
const ACCENTS=[['#B99AF9','Лаванда'],['#8BB9FD','Лёд'],['#67DDBB','Мята'],['#FFA2A6','Роза'],['#ECC18A','Золото'],['#C7CBD1','Серебро']];
function themeSettings(s){const color=accentPalette(s.accent).raw;return panel('<div class="row between"><div><h3>Акцентный цвет</h3></div><label class="custom-color"><span id="accent-hex">'+esc(color.toUpperCase())+'</span><input id="accent-color" type="color" value="'+esc(color)+'" aria-label="Выбрать свой акцентный цвет"></label></div><div class="swatches">'+ACCENTS.map(([hex,title])=>'<button type="button" class="swatch" style="--swatch:'+hex+'" aria-label="'+title+'" aria-pressed="'+(color.toLowerCase()===hex.toLowerCase())+'" data-action="theme-preset" data-value="'+hex+'"></button>').join('')+'</div>');}
function profileDialog(first=false){
 const p=state.settings.profile||{name:'',focus:'personal',goal:'',style:'brief'};
 showModal(first?'Настроим m4self':'Локальный профиль','<p class="note">Локальный профиль без аккаунта.</p><form id="profile-form" class="form-grid section-margin">'+field('Как к тебе обращаться?','name',p.name,'text','maxlength="60" placeholder="Имя или ник"')+select('Главный приоритет','focus',areaOpts(p.focus))+textarea('К какой цели идёшь? (необязательно)','goal',p.goal)+select('Что тебе удобнее?','style',opt([['brief','Краткие ответы'],['detailed','Объяснять подробнее']],p.style))+select('Основная валюта','currency',curOpts(state.settings.currency))+'<label class="switch-row"><div><b>Показывать названия событий на виджете</b><p class="note">Видно на домашнем экране. PIN скрывает названия.</p></div><input type="checkbox" name="widgetDetails" '+(state.settings.widgetDetails?'checked':'')+'></label><button class="primary wide" type="submit">'+(first?'Создать профиль':'Сохранить')+'</button>'+(first?'<button type="button" class="secondary wide" data-action="profile-skip">Пропустить</button>':'')+'</form>');
}
function renderSettings(){
 const s=state.settings;let prior=null;try{prior=recoveryState(storage)}catch{}
 return heading('Настройки','')+section('Автоматизация')+panel(autoSwitch())+section('Профиль')+panel('<div class="row between"><div><h3>'+esc(s.profile?.name||'Локальный профиль')+'</h3><small>'+esc(s.profile?AREAS[s.profile.focus]:'Не настроен')+'</small></div>'+btn('Изменить','profile','','secondary small-btn')+'</div>')+section('Виджет')+panel('<label class="switch-row"><div><h3>Расписание на виджете</h3><p class="note">С PIN названия скрыты.</p></div><input type="checkbox" id="widget-details" '+(s.widgetDetails?'checked':'')+'></label>')+section('Внешний вид')+themeSettings(s)+section('Валюты')+ratePanel(s)+
 section('Конфиденциальность')+panel('<p class="note">'+(nativeVault?'Данные зашифрованы на устройстве. Курсы загружаются из НБУ. Внешнему ИИ передаются вопросы и явно подтверждённая сводка.':'Веб-версия: данные остаются в браузере, но не шифруются самим приложением.')+'</p><div class="line"></div><div class="switch-row"><div><h3>PIN-код</h3><p class="note">Блокировка входа и скрытие экрана в Android.</p></div>'+btn(s.pin?'Изменить':'Включить','pin','','secondary small-btn')+'</div>'+ (s.pin?'<div class="row wrap section-margin">'+btn('Заблокировать','lock','','secondary small-btn')+btn('Убрать PIN','pin-remove','','secondary small-btn')+'</div>':'')+'<div class="line"></div><label class="switch-row"><div><h3>Напоминания в приложении</h3><p class="note">Только при открытом приложении.</p></div><input type="checkbox" id="notify-switch" '+(s.notify?'checked':'')+'></label>')+
 section('Резервная копия')+panel('<p class="note">JSON содержит личные данные без шифрования. Храни копию приватно.</p><div class="stack section-margin">'+btn(ico('download')+' Скачать JSON','backup-export','','primary wide')+btn('Восстановить из JSON','backup-import','','secondary wide')+(prior?'<p class="note">Есть локальная копия до последнего импорта.</p>'+btn('Откатить последний импорт','backup-restore-previous','','secondary wide')+btn('Удалить копию до импорта','backup-discard-previous','','secondary wide'):'')+'<input id="import-file" type="file" accept=".json,application/json" hidden></div>')+
 panel('<div class="row between"><small>m4self · alpha 0.08</small>'+(!nativeVault?btn('Установить','install','','secondary small-btn'):'')+'</div>','fold-panel');
}
const labels={tasks:'Задача',goals:'Цель',events:'Событие',transactions:'Операция',budgets:'Лимит',wishes:'Покупка',diary:'Запись'};
const textarea=(label,name,val='')=>'<label>'+esc(label)+'<textarea name="'+name+'" rows="4">'+esc(val)+'</textarea></label>';
const select=(label,name,options)=>'<label>'+esc(label)+'<select name="'+name+'">'+options+'</select></label>';
const required='required maxlength="200"';
const amount='required min="0" max="1000000000000" step="0.01"';
function showModal(title,body){if(locked)return;$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;if(!dlg.open)dlg.showModal()}
function formModal(title,fields,kind,id='',extra=''){draftMessage=null;showModal(title,'<form id="edit-form" data-kind="'+kind+'" data-id="'+esc(id)+'" class="form-grid">'+fields+extra+'<button class="primary wide" type="submit">Сохранить</button>'+(id&&labels[kind]?'<button type="button" class="danger wide" data-action="delete" data-kind="'+kind+'" data-id="'+esc(id)+'">Удалить</button>':'')+'</form>')}
function openForm(kind,id='',d={}){
 draftMessage=null;
 if(!labels[kind])return;
 const x=id?byId(kind,id):(d.draft||{});if(!x)return;
 const title=field('Название','title',x.title,'text',required),date=field('Дата','date',x.date||d.date||today(),'date','required'),due=field('Срок (необязательно)','due',x.due||'','date');
 let f='';
 switch(kind){
 case 'tasks':f=title+select('Направление','area',areaOpts(x.area||d.area||'personal'))+due+select('Приоритет','priority',opt([['normal','Обычный'],['high','Высокий']],x.priority||'normal'))+textarea('Заметка','note',x.note);break;
 case 'goals':f=title+due+textarea('Описание','note',x.note)+textarea('Этапы (один этап на строку)','steps',x.steps?.map(s=>s.title).join('\n'));break;
 case 'events':f=title+date+field('Время (необязательно)','time',x.time||'','time')+field('Длительность, мин','duration',x.duration??60,'number','required min="1" max="1440" step="1"')+textarea('Заметка','note',x.note);break;
 case 'transactions':f=title+select('Тип','type',opt([['income','Доход'],['expense','Расход']],x.type||'expense'))+field('Категория','category',x.category,'text',required)+field('Сумма','amount',x.amount,'number',amount)+select('Валюта','currency',curOpts(x.currency||state.settings.currency))+date;break;
 case 'budgets':f=field('Категория (как в расходах)','title',x.title,'text',required)+field('Лимит','amount',x.amount,'number',amount)+select('Валюта','currency',curOpts(x.currency||state.settings.currency))+field('Месяц','month',x.month||d.month||financeMonth,'month','required');break;
 case 'wishes':f=title+field('Ссылка на товар','url',x.url||'','url')+field('Желаемая цена','target',x.target,'number',amount)+field('Накоплено','saved',x.saved??0,'number',amount)+select('Валюта','currency',curOpts(x.currency||state.settings.currency))+select('Приоритет','priority',opt([['normal','Обычный'],['high','Высокий']],x.priority||'normal'))+(x.history?.length?'<p class="note">Валюта истории цен фиксирована.</p>':'');break;
 case 'diary':f=title+date+select('Настроение','mood',opt(Object.entries(MOODS),x.mood||'neutral'))+textarea('Мысли и итоги дня','text',x.text);break;
 }
 formModal((id?'Изменить: ':'Добавить: ')+labels[kind],f,kind,id);
}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
let pendingBank=null,ratePending=false,rateAttempt='';
function exchangeLink(){return '<a class="secondary wide exchange08" href="https://www.google.com/maps/search/?api=1&amp;query=currency%20exchange%20near%20me" rel="noopener noreferrer">Обменники рядом ↗</a><small>Геопозиция — в Google Maps.</small>'}
function ratePanel(s){const rate=s.rateSource==='NBU'?'НБУ · '+s.rateDate:s.rateDate?'Ручной курс · '+s.rateDate:'Курс не получен';
 return panel('<label>Основная валюта<select id="currency-switch">'+curOpts(s.currency)+'</select></label><div class="grid section-margin">'+['USD','EUR'].map(c=>'<div class="rate08"><small>1 '+c+' · UAH</small><strong>'+esc(s.rates[c]==null?'—':s.rates[c].toFixed(4))+'</strong></div>').join('')+'</div><p id="rate-label" class="note section-margin">'+esc(rate)+'</p>'+btn('Обновить курсы','rates-refresh','','secondary wide section-margin')+'<div class="line"></div>'+exchangeLink()+'<details class="fold08 section-margin"><summary>Ввести вручную</summary><form id="rates-form" class="form-grid section-margin">'+field('1 USD в UAH','USD',s.rates.USD??'','number','min="0.000001" step="any"')+field('1 EUR в UAH','EUR',s.rates.EUR??'','number','min="0.000001" step="any"')+'<button class="primary">Сохранить</button></form></details><small>Курс НБУ справочный, не цена покупки или продажи наличных.</small>')}
async function refreshRates(force){
 if(ratePending||locked||!editable||(!force&&(rateAttempt===today()||state.settings.rateSource==='manual'||state.settings.rateChecked===today())))return;
 if(!window.M4selfAndroid?.startRates){if(force)toast('Автообновление курсов доступно в APK.');return}
 ratePending=true;rateAttempt=today();const prev=JSON.stringify(state.settings.rates),source=state.settings.rateSource;
 const label=$('#rate-label');if(label)label.textContent='Обновляем…';
 try{
  window.M4selfAndroid.startRates();
  let r;for(let i=0;i<100;i++){r=JSON.parse(window.M4selfAndroid.ratesStatus());if(!r.busy)break;await new Promise(resolve=>setTimeout(resolve,250))}
  if(!r||r.busy||r.error||!r.body)throw Error('Курс недоступен');
  const next=parseNbuRates(JSON.parse(r.body));if(locked||!editable||JSON.stringify(state.settings.rates)!==prev||state.settings.rateSource!==source)return;
  const old=state.settings;state.settings={...old,...next,rateChecked:today()};if(!persist()){state.settings=old;return}
  if(['settings','finance'].includes(page)&&!dlg.open&&!document.activeElement?.closest?.('#rates-form'))render();
  if(force)toast('Курсы обновлены');
 }catch{if(label)label.textContent='Не удалось обновить · сохранён предыдущий курс';if(force)toast('Не удалось получить курсы НБУ.')}
 finally{ratePending=false}
}
function bankDialog(){pendingBank=null;showModal('Импорт выписки','<form id="bank-form" class="form-grid"><p class="note">Загрузи CSV/XLSX или вставь таблицу из выписки Ощадбанка. Без пароля и номера карты.</p><label>Файл<input name="statement" type="file" accept=".csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><label>Или вставь таблицу<textarea name="table" rows="4" placeholder="Дата;Описание;Сумма;Валюта"></textarea></label>'+select('Валюта, если нет столбца','currency',curOpts('UAH'))+'<button type="submit" class="primary wide">Проверить</button></form>')}
async function previewBank(f){
 const d=new FormData(f),file=d.get('statement');let raw=String(d.get('table')||'').trim();
 if(file?.size){if(file.size>5e6)throw Error('Файл больше 5 МБ.');const bytes=await file.arrayBuffer();if(file.name.toLowerCase().endsWith('.xlsx'))raw=await xlsxStatementText(bytes);else{raw=new TextDecoder('utf-8').decode(bytes);if(raw.includes('�'))raw=new TextDecoder('windows-1251').decode(bytes)}}
 if(locked||!dlg.open)return;const parsed=parseStatement(raw,String(d.get('currency'))),fresh=newStatementRows(state.transactions,parsed);pendingBank=fresh;
 const t=totals(fresh);showModal('Проверь выписку','<p class="note">Новых: '+fresh.length+' · Повторов: '+(parsed.length-fresh.length)+'. Плюс — приход, минус — расход. Остаток банка не импортируется.</p>'+CURRENCY.filter(c=>fresh.some(x=>x.currency===c)).map(c=>'<div class="row between section-margin"><strong>'+c+'</strong><span>+'+esc(money(t[c].income,c))+' / −'+esc(money(t[c].expense,c))+'</span></div>').join('')+'<div class="line"></div>'+fresh.slice(0,8).map(x=>'<div class="row between section-margin"><div><small>'+esc(x.date)+'</small><div>'+esc(x.title)+'</div></div><strong>'+esc((x.type==='expense'?'−':'+')+money(x.amount,x.currency))+'</strong></div>').join('')+(fresh.length>8?'<small>Показаны первые 8 операций.</small>':'')+(fresh.length?btn('Импортировать · '+fresh.length,'bank-confirm','','primary wide section-margin'):'<p class="note">Нет новых операций.</p>')+btn('Назад','bank-import','','secondary wide section-margin'))
}
function cloudDialog(question='',finance=false){
 const c=readCloud();
 if(!c.ready){
  showModal('Подключение ИИ','<p class="note">TryFlama · бесплатный ключ. Ответы появятся в m4self, без локальной модели. Вопросы обрабатывает внешний сервис; не отправляй личные данные.</p><div class="stack section-margin"><a class="secondary wide exchange08" href="https://ai.tryflama.com/token" rel="noopener noreferrer">Получить ключ ↗</a>'+btn('Ввести ключ','cloud-key','','primary wide')+'<a class="link-btn" href="https://ai.tryflama.com/legal/terms-and-conditions-en.pdf">Условия и конфиденциальность ↗</a></div>');
  return;
 }
 if(!finance&&!question.trim()){
  showModal('Облачный ИИ','<p class="note">Подключён TryFlama. Текущий чат отправляется для контекста. Дневник, профиль и операции остаются на устройстве.</p>'+btn('Изменить или удалить ключ','cloud-key','','secondary wide section-margin'));return;
 }
 const prompt=question.trim()+(finance?'\n\n'+cloudFinanceSummary(state):'');
 showModal('Отправить в ИИ','<form id="cloud-form" class="form-grid"><p class="note">Текст будет отправлен в TryFlama. Проверь его; банковские реквизиты и дневник не включены.</p><label>Сообщение<textarea name="prompt" rows="7" maxlength="10000" required>'+esc(prompt)+'</textarea></label><button class="primary wide" type="submit">Отправить в чат</button></form>')
}
function lock(){window.M4selfAndroid?.cloudCancel?.();pendingBank=null;window.M4selfAndroid?.voiceCancel?.();locked=true;renderedPage=null;aiChat=[];aiPending=null;aiLastMarkup='';if(aiNative())window.M4selfAndroid.aiClear();syncWidget();dlg.close();main.innerHTML='';$('.layout').hidden=true;$('#mobile-nav').hidden=true;$('#lock-screen').hidden=false;$('#unlock-form').reset();$('#unlock-error').textContent='';$('#unlock-form input').focus()}
function unlock(){locked=false;$('.layout').hidden=false;$('#mobile-nav').hidden=false;$('#lock-screen').hidden=true;render();if(editable&&!state.settings.profile&&typeof dlg.showModal==='function')profileDialog(true)}
function pinDialog(remove=false){formModal(remove?'Отключить PIN':'Настроить PIN',(state.settings.pin?field('Текущий PIN','old','','password','required inputmode="numeric" pattern="[0-9]{4,8}"'):'')+(!remove?field('Новый PIN (4–8 цифр)','pin','','password','required inputmode="numeric" pattern="[0-9]{4,8}"')+field('Повторите PIN','repeat','','password','required inputmode="numeric" pattern="[0-9]{4,8}"'):'')+'<p class="note">PIN блокирует интерфейс. Не заменяет пароль телефона.</p>',remove?'pin-remove':'pin')}
async function editSubmit(form){
 const fd=new FormData(form),v=k=>String(fd.get(k)||'').trim(),n=k=>Number(fd.get(k)),kind=form.dataset.kind,id=form.dataset.id;
 if(kind==='pin'||kind==='pin-remove'){
  if(state.settings.pin&&!await verifyPin(v('old'),state.settings.pin)){toast('Неверный текущий PIN');return}
  if(kind==='pin'&&v('pin')!==v('repeat')){toast('PIN не совпадает');return}
  state.settings.pin=kind==='pin'?await makePin(v('pin')):null;pinFailures=0;pinWaitUntil=0;dlg.close();commit();if(state.settings.pin)lock();return;
 }
 if(kind==='price'){const w=byId('wishes',id);if(!w)return;const previous=state;state={...state,wishes:state.wishes.map(y=>y.id===id?{...y,history:[...y.history,{date:v('date'),price:n('price')}]}:y)};try{validate(state)}catch{state=previous;toast('Проверь цену и дату');return}if(!persist()){state=previous;return}dlg.close();render();toast('Сохранено');return}
 if(!labels[kind]||!v('title')){toast('Введите название');return}
 const old=id?byId(kind,id):null,x={id:id||uid(),title:v('title')};
 switch(kind){
 case 'tasks':Object.assign(x,{note:v('note'),area:v('area'),priority:v('priority'),due:v('due'),done:old?.done||false});break;
 case 'goals':{const remaining=[...(old?.steps||[])];const steps=v('steps').split('\n').map(s=>s.trim()).filter(Boolean).map(title=>{const i=remaining.findIndex(s=>s.title===title);return i>=0?remaining.splice(i,1)[0]:{id:uid(),title,done:false}});Object.assign(x,{note:v('note'),due:v('due'),steps});break;}
 case 'events':Object.assign(x,{date:v('date'),time:v('time'),duration:n('duration'),note:v('note')});break;
 case 'transactions':Object.assign(x,{...(old?.bankImport?{bankImport:true}:{}),type:v('type'),category:v('category'),amount:n('amount'),currency:v('currency'),date:v('date')});break;
 case 'budgets':Object.assign(x,{amount:n('amount'),currency:v('currency'),month:v('month')});break;
 case 'wishes':if(v('url')&&!safeUrl(v('url'))){toast('Используйте ссылку http или https');return}if(old?.history.length&&old.currency!==v('currency')){toast('Нельзя изменить валюту после записи цены');return}Object.assign(x,{url:v('url'),target:n('target'),saved:n('saved'),currency:v('currency'),priority:v('priority'),history:old?.history||[]});break;
 case 'diary':Object.assign(x,{date:v('date'),text:v('text'),mood:v('mood')});break;
 }
 if(id&&!old){toast('Запись больше недоступна');return}
 const previous=state;
 state={...state,[kind]:old?state[kind].map(y=>y.id===id?x:y):[...state[kind],x]};
 try{validate(state)}catch(e){state=previous;toast('Проверь введённые данные');return}
 if(!persist()){state=previous;return}
 if(draftMessage){delete draftMessage.proposal;draftMessage.text='Добавлено · '+x.title;draftMessage=null}
 if(kind==='events'){selected=x.date;calendarMonth=x.date.slice(0,7)}
 if(kind==='transactions')financeMonth=x.date.slice(0,7);
 if(kind==='budgets')financeMonth=x.month;
 dlg.close();render();toast('Сохранено');
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action]');if(!b||locked)return;
 e.preventDefault();const {action,kind,id,value,date,dir}=b.dataset;
 try{
 switch(action){
 case 'span':spanDays=Number(value);selectedDay=-1;render();break;
 case 'summary':{const f=$('#ai-form');if(!aiContext){toast('Включи использование данных m4self');break}if(aiPending)break;const field=f.querySelector('[name=question]'),old=field.value;localReply(f,value,{text:localSummary(state,value),local:true});$('#ai-form [name=question]').value=old;break}
 case 'save-batch':{const m=aiChat[Number(id)];if(m?.batch){aiChat[Number(id)]={role:'assistant',...insertBatch(m.batch)};render()}break}
 case 'undo-batch':{const m=aiChat[Number(id)];if(!m?.undo)break;
 if(m.undo.some(({kind,item})=>JSON.stringify(byId(kind,item.id))!==JSON.stringify(item))){toast('Записи уже изменены. Отмена недоступна.');break}
 const old=state,ids=new Set(m.undo.map(x=>x.item.id));state={...state,tasks:state.tasks.filter(t=>!ids.has(t.id)),events:state.events.filter(t=>!ids.has(t.id))};
 if(!persist()){state=old;break}delete m.undo;m.text='Добавление отменено.';render();break}

 case 'profile':profileDialog();break;
 case 'profile-skip':state.settings.profile={name:'',focus:'personal',goal:'',style:'brief'};if(persist()){dlg.close();nav('assistant')}break;
 case 'voice-start':if(voiceNative())window.M4selfAndroid.voiceStart();break;
 case 'voice-cancel':window.M4selfAndroid?.voiceCancel?.();break;
 case 'rates-refresh':await refreshRates(true);break;
 case 'bank-import':bankDialog();break;
 case 'bank-cloud':cloudDialog('Проанализируй мои доходы и расходы по месяцам. Предложи разумные способы планирования бюджета.',true);break;
 case 'cloud':cloudDialog();break;
 case 'cloud-key':if(cloudNative()&&!aiPending){dlg.close();window.M4selfAndroid.cloudSettings();}else toast('Открой Android APK');break;
 case 'bank-confirm':if(pendingBank&&pendingBank.length){const prior=state;const fresh=newStatementRows(state.transactions,pendingBank);state={...state,transactions:[...state.transactions,...fresh]};try{validate(state);if(!persist()){state=prior;break}}catch(e){state=prior;throw e}pendingBank=null;dlg.close();render();toast('Добавлено: '+fresh.length)}break;
 case 'ai-new':newAiChat();break;
 case 'ai-apply':{const m=aiChat[Number(id)],proposal=m?.proposal;if(proposal){openForm(proposal.kind,'',{draft:proposal.draft});draftMessage=m}break}
 case 'ai-download':if(aiNative()&&!readAi().busy&&confirm('Скачать '+(value==='large'?'1,28 ГБ':'397 МБ')+' через интернет? После этого ИИ работает офлайн.')){window.M4selfAndroid.aiDownload(value);refreshAi()}break;
 case 'ai-import':if(aiNative()&&!readAi().busy)window.M4selfAndroid.aiImport();break;
 case 'ai-stop':if(aiPending?.cloud){window.M4selfAndroid.cloudCancel();aiPending=null;aiChat.push({role:'assistant',text:'Остановлено.'});refreshAi()}else if(aiNative())window.M4selfAndroid.aiStop();break;
 case 'ai-remove':if(aiNative()&&!readAi().busy&&confirm('Удалить локальный ИИ? Данные планировщика сохранятся.')){window.M4selfAndroid.aiRemove();newAiChat()}break;
 case 'nav':nav(b.dataset.page);break;
 case 'theme-preset':if(validAccent(value)){state.settings.accent=value;commit()}break;
 case 'add':openForm(kind,'',b.dataset);break;
 case 'edit':openForm(kind,id);break;
 case 'delete':if(confirm('Удалить эту запись?')){state[kind]=state[kind].filter(x=>x.id!==id);dlg.close();commit()}break;
 case 'task-filter':taskFilter=value;render();break;
 case 'pick-date':selected=date;render();break;
 case 'today':selected=today();calendarMonth=selected.slice(0,7);render();break;
 case 'month':{const d=new Date(calendarMonth+'-01T12:00:00');d.setMonth(d.getMonth()+Number(dir));calendarMonth=dayKey(d).slice(0,7);selected=calendarMonth+'-01';render();break}
 case 'price':{const w=byId('wishes',id);if(w)formModal('Цена · '+w.currency,field('Цена','price','','number',amount)+field('Дата','date',today(),'date','required'),'price',id);break}
 case 'calendar-export':download('m4self-calendar.ics',calendarICS(state.events),'text/calendar;charset=utf-8');break;
 case 'backup-export':download('m4self-backup-'+today()+'.json',JSON.stringify(state,null,2),'application/json');break;
 case 'backup-import':$('#import-file').click();break;
 case 'backup-restore-previous':{const prior=recoveryState(storage);if(prior&&confirm('Вернуть данные до последнего импорта? Текущие записи будут заменены. '+backupSummary(prior))){state=restorePrevious(storage);editable=true;readError='';newAiChat();if(state.settings.pin)lock();else render();toast('Предыдущие данные восстановлены')}break}
 case 'backup-discard-previous':if(confirm('Удалить локальную копию до импорта? Текущие записи сохранятся.')){storage.removeItem('m4self-before-import-v1');render();toast('Копия удалена')}break;
 case 'report-export':showModal('Экспорт отчёта','<p class="note">Отчёт может содержать личные финансовые данные и названия задач. Отправляйте его только по своему желанию.</p><form id="report-form" class="form-grid section-margin"><label class="row"><input type="checkbox" name="withDiary"> Включить дневник (личные записи)</label><button class="primary">Скачать TXT</button></form>');break;
 case 'report-copy':try{await navigator.clipboard.writeText(report(state,false));toast('Отчёт скопирован без дневника')}catch{download('m4self-report.txt',report(state,false),'text/plain;charset=utf-8')}break;
 case 'pin':pinDialog();break;
 case 'pin-remove':pinDialog(true);break;
 case 'lock':lock();break;
 case 'install':if(installPrompt){await installPrompt.prompt();installPrompt=null}else showModal('Установка','<p class="note">Откройте m4self в Chrome → меню ⋮ → «Установить приложение» или «Добавить на главный экран». Если приложение уже установлено, откройте его с главного экрана.</p>');break;
 }
 }catch(err){console.error(err);toast('Не удалось выполнить действие')}
});
$('#close-modal').addEventListener('click',()=>dlg.close());
document.addEventListener('input',e=>{if(locked||e.target.id!=='accent-color'||!validAccent(e.target.value))return;applyTheme(e.target.value);const label=$('#accent-hex');if(label)label.textContent=e.target.value.toUpperCase()});
document.addEventListener('change',async e=>{
 if(locked)return;const el=e.target,{action,id,step}=el.dataset;
 if(el.id==='trend-day'){selectedDay=Number(el.value);render();return}
 if(action==='auto-plan'){const old=state.settings.autoPlan;state.settings.autoPlan=el.checked;if(!persist()){state.settings.autoPlan=old;el.checked=!!old}return}
 if(action==='toggle-task'){const t=byId('tasks',id);if(t){t.done=el.checked;commit()}}
 if(action==='toggle-step'){const s=byId('goals',id)?.steps.find(x=>x.id===step);if(s){s.done=el.checked;commit()}}
 if(action==='lesson'){state.lessons=state.lessons.filter(x=>x!==id);if(el.checked)state.lessons.push(id);persist()}
 if(el.id==='area-filter'){areaFilter=el.value;render()}
 if(el.id==='finance-month'&&el.value){financeMonth=el.value;render()}
 if(el.id==='accent-color'&&validAccent(el.value)){state.settings.accent=el.value;commit()}
 if(el.id==='currency-switch'&&CURRENCY.includes(el.value)){state.settings.currency=el.value;commit()}
 if(el.id==='ai-context')aiContext=el.checked;
 if(el.id==='ai-mode')aiMode=el.value;
 if(el.id==='widget-details'){state.settings.widgetDetails=el.checked;commit()}
 if(el.id==='notify-switch'){state.settings.notify=el.checked;commit();if(el.checked)remind()}
 if(el.id==='import-file'&&el.files[0]){
  try{const file=el.files[0];if(file.size>10000000)throw Error('Файл слишком большой');const next=validate(JSON.parse(await file.text()));if(confirm('Импортировать эту копию? '+backupSummary(next)+'. Текущие данные будут заменены; если они читаются, сохранится локальная копия для отката.')){state=importState(storage,next,editable?state:null);editable=true;readError='';newAiChat();if(state.settings.pin)lock();else{render();toast('Копия восстановлена')}}}catch(err){toast(err.message||'Не удалось импортировать файл')}finally{el.value=''}
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;e.preventDefault();
 if(locked&&f.id!=='unlock-form')return;
 try{
 if(f.id==='profile-form'){
  if(locked)return;const d=new FormData(f),focus=String(d.get('focus')||'personal'),style=String(d.get('style')||'brief'),currency=String(d.get('currency')||'UAH');
  const first=!state.settings.profile;
  const previous={...state.settings};
  state.settings.profile={name:String(d.get('name')||'').trim().slice(0,60),focus:Object.hasOwn(AREAS,focus)?focus:'personal',goal:String(d.get('goal')||'').trim().slice(0,300),style:style==='detailed'?'detailed':'brief'};
  if(CURRENCY.includes(currency))state.settings.currency=currency;state.settings.widgetDetails=d.has('widgetDetails');
  if(persist()){dlg.close();if(first)nav('assistant');else render();}else state.settings=previous;
  return;
 }
 if(f.id==='ai-form'){
  if(locked)return;
  const d=new FormData(f),question=String(d.get('question')||'').trim().slice(0,600);if(!question)return;
  aiContext=d.has('useContext');aiMode=String(d.get('mode')||'auto');
  const s=aiNative()?readAi():{ready:false,busy:false};
  if(s.busy||readCloud().busy||aiPending)return;
  const summary=aiContext&&['auto','chat'].includes(aiMode)?localSummary(state,question):null;
  if(summary){localReply(f,question,{text:summary,local:true});return}
  const batch=aiMode==='auto'?safeBatch(question):null;
  if(batch&&state.settings.autoPlan){localReply(f,question,insertBatch(batch));return}
  if(batch?.length>1){localReply(f,question,{batch,local:true,text:'Проверь дела перед добавлением\n'+batch.map(({draft:t})=>[ruDate(t.date||t.due),t.time,t.title].filter(Boolean).join(' · ')).join('\n')});return}
  if(aiMode==='auto'&&/[;\n]/.test(question)&&/^(добавь|запланируй|поставь) /i.test(question)){localReply(f,question,{local:true,text:'Не все строки понятны. Начни каждую с «добавь завтра» или «запланируй завтра в 15:00». До 8 строк.'});return}
  const command=batch?.[0];
  if(command){aiChat.push({role:'user',text:question},{role:'assistant',text:'Черновик готов.',proposal:command,local:true});aiChat=aiChat.slice(-16);f.querySelector('[name=question]').value='';if(aiNative())refreshAi();else render();return;}
  const guide= ['auto','chat'].includes(aiMode)?localAppGuide(question):null;
  if(guide){aiChat.push({role:'user',text:question},{role:'assistant',text:guide,guide:true});aiChat=aiChat.slice(-16);f.querySelector('[name=question]').value='';if(aiNative())refreshAi();else render();return;}
  if(readCloud().ready){if(startCloud(question)){f.querySelector('[name=question]').value='';refreshAi()}return;}
  if(!s.ready||!s.available){cloudDialog(question);return;}
  const actual=resolveAiMode(question,aiMode,aiChat);
  const prompt=buildAiPrompt(state,question,aiContext,aiChat,actual),request=Number(window.M4selfAndroid.aiAsk(prompt));
  if(request>0){aiChat.push({role:'user',text:question});aiChat=aiChat.slice(-15);aiPending={id:request,mode:actual,question};f.querySelector('[name=question]').value='';refreshAi()}else toast('Помощник занят. Попробуй чуть позже.');
  return;
 }
 if(f.id==='edit-form')await editSubmit(f);
 if(f.id==='rates-form'){const d=new FormData(f);state.settings.rates={UAH:1,USD:d.get('USD')?Number(d.get('USD')):null,EUR:d.get('EUR')?Number(d.get('EUR')):null};state.settings.rateDate=(state.settings.rates.USD||state.settings.rates.EUR)?today():'';state.settings.rateSource='manual';commit()}
 if(f.id==='bank-form'){await previewBank(f);return}
 if(f.id==='cloud-form'){const d=new FormData(f),prompt=String(d.get('prompt')||'').trim();if(!prompt)return;if(startCloud(prompt,true,'Анализ сводки')){dlg.close();nav('assistant');refreshAi()}return}
 if(f.id==='report-form'){download('m4self-report-'+today()+'.txt',report(state,new FormData(f).has('withDiary')),'text/plain;charset=utf-8');dlg.close()}
 if(f.id==='unlock-form'){
  if(pinBusy)return;
  if(Date.now()<pinWaitUntil){$('#unlock-error').textContent='Подождите '+Math.ceil((pinWaitUntil-Date.now())/1000)+' сек.';return;}
  pinBusy=true;
  try{
   const pin=f.querySelector('input').value,correct=await verifyPin(pin,state.settings.pin);
   if(correct){
    pinFailures=0;pinWaitUntil=0;
    if(/^[a-f0-9]{64}$/.test(state.settings.pin)){state.settings.pin=await makePin(pin);persist();}
    unlock();remind();
   }else{
    pinFailures++;if(pinFailures>=5){pinFailures=0;pinWaitUntil=Date.now()+30000;}
    $('#unlock-error').textContent=pinWaitUntil>Date.now()?'Слишком много попыток. Подождите 30 сек.':'Неверный PIN';f.querySelector('input').value='';
   }
  }finally{pinBusy=false}
 }
 }catch(err){console.error(err);toast(err.message||'Не удалось сохранить данные')}
});
let lastReminder='';
function remind(){if(locked||!state.settings.notify||lastReminder===today())return;const count=state.tasks.filter(x=>!x.done&&x.due&&x.due<=today()).length;if(count){lastReminder=today();toast('Открытых задач на сегодня и раньше: '+count)}}
window.addEventListener('hashchange',()=>{if(locked)return;const p=location.hash.slice(1);if(p!==page){page=VIEWS.some(x=>x[0]===p)||p==='more'?p:'home';render();window.scrollTo(0,0)}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
window.m4selfAutoLock=()=>{if(!locked&&state.settings.pin)lock()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenSince=Date.now();return;}if(!locked&&state.settings.pin&&hiddenSince&&Date.now()-hiddenSince>=60000)lock();hiddenSince=0;if(!locked)remind()});
page=VIEWS.some(x=>x[0]===location.hash.slice(1))||location.hash==='#more'?location.hash.slice(1):'home';
if(state.settings.pin)lock();else{render();remind();if(editable&&!state.settings.profile&&typeof dlg.showModal==='function')profileDialog(true)}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Офлайн-кэш недоступен',e));
