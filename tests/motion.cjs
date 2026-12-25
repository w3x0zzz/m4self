const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
  await p.goto(process.env.APP_URL||'http://127.0.0.1:8765/');
  await p.locator('.view-content').waitFor();
  await p.locator('#profile-form [name=name]').fill('Тест');
  await p.locator('#profile-form [name=focus]').selectOption('architecture');
  await p.locator('#profile-form [name=goal]').fill('Рисунок');
  await p.locator('#profile-form [name=widgetDetails]').check();
  await p.locator('#profile-form button[type=submit]').click();
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.equal(await p.locator('#main h1').innerText(),'ИИ');
  await p.locator('#ai-form [name=question]').fill('запланируй завтра в 15:00: Тестовое событие');
  await p.locator('#ai-send').click();
  await p.locator('[data-action="ai-apply"]').click();
  assert.equal(await p.locator('#edit-form [name=title]').inputValue(),'Тестовое событие');
  assert.equal(await p.locator('#edit-form [name=time]').inputValue(),'15:00');
  const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).events.length);
  assert.equal(before,0,'draft is not saved before confirmation');
  await p.locator('#edit-form button[type=submit]').click();
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).events.length),1);
  assert.equal(await p.locator('[data-action="ai-apply"]').count(),0);
  await p.locator('header [data-page="settings"]').click();
  await p.locator('[data-action="auto-plan"]').check();
  await p.locator('header [data-page="assistant"]').click();
  await p.locator('#ai-form [name=question]').fill('Добавь сегодня: Чтение\nЗапланируй завтра в 16:00: Тренировка');
  await p.locator('#ai-send').click();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).events.length),2);
  await p.locator('[data-action="undo-batch"]').click();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).events.length),1);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).tasks.length),0);
  await p.locator('header .wordmark').click();
  assert.equal(await p.locator('.view-content').evaluate(e=>getComputedStyle(e).animationName),'view-in');
  await p.locator('header [data-page="profile"]').click();
  assert.equal(await p.locator('#main h1').innerText(),'Профиль');
  // A local image is cropped and re-encoded (not stored as its original file).
  await p.locator('#avatar-file').setInputFiles('icons/icon-192.png');
  await p.locator('.avatar-large img').waitFor();
  assert.match(await p.evaluate(()=>JSON.parse(localStorage.getItem('m4self-v1')).settings.profile.avatar),/^data:image\/jpeg;base64,/);
  await p.locator('header .wordmark').click();
  await p.waitForTimeout(300);
  const cdp=await p.context().newCDPSession(p);
  // Check real touch moves, compositor-only transforms, stable navigation and cancellation.
  const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
  await p.evaluate(()=>{window.originalNav=document.querySelector('#mobile-nav [data-page="home"]');window.originalHeader=document.querySelector('.topline')});
  await touch('touchStart',320,245);
  for(const x of [300,275,250,225,200])await touch('touchMove',x,248);
  await p.waitForTimeout(40);
  assert.match(await p.locator('.view-content').evaluate(e=>e.style.transform),/translate3d/);
  assert.equal(await p.locator('#mobile-nav').evaluate(e=>getComputedStyle(e).backdropFilter),'none');
  await touch('touchEnd');
  await p.waitForTimeout(200);
  assert.equal(await p.locator('#main h1').innerText(),'Календарь');
  assert.equal(await p.evaluate(()=>window.originalNav===document.querySelector('#mobile-nav [data-page="home"]')&&window.originalHeader===document.querySelector('.topline')),true);
  // A short drag canceled before release must settle without moving to another section.
  await touch('touchStart',275,245);await touch('touchMove',251,246);await p.waitForTimeout(40);
  await touch('touchCancel');await p.waitForTimeout(200);
  assert.equal(await p.locator('#main h1').innerText(),'Календарь');
  assert.equal(await p.locator('.view-content').evaluate(e=>e.style.transform),'');
  // Reverse swipe then consecutive tab gestures.
  await touch('touchStart',80,245);await touch('touchMove',185,248);await touch('touchEnd');await p.waitForTimeout(200);
  assert.equal(await p.locator('#main h1').innerText(),'Сегодня');
  await touch('touchStart',320,245);await touch('touchMove',200,248);await touch('touchEnd');await p.waitForTimeout(170);
  await touch('touchStart',320,245);await touch('touchMove',200,248);await touch('touchEnd');await p.waitForTimeout(170);
  assert.equal(await p.locator('#main h1').innerText(),'Задачи');
  await p.locator('header .wordmark').click();
  await p.setViewportSize({width:320,height:780});
  for(const name of ['home','calendar','tasks','goals','finance','wishes','study','architecture','work','media','statistics','diary','assistant','profile','settings','more']){
   await p.evaluate(n=>location.hash=n,name);
   await p.waitForTimeout(140);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow: '+name);
   assert.equal(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return new Set(ids).size===ids.length}),true,'duplicate IDs: '+name);
  }
  await p.setViewportSize({width:393,height:873});
  await p.locator('header .wordmark').click();
  await p.locator('#mobile-nav [data-page="tasks"]').click();
  assert.equal(await p.locator('#main h1').innerText(),'Задачи');
  assert.equal(await p.locator('#mobile-nav').evaluate(e=>getComputedStyle(e).getPropertyValue('--nav-index').trim()),'2');
  assert.match(await p.locator('#mobile-nav').evaluate(e=>getComputedStyle(e,'::before').transitionProperty),/transform/);
  await p.locator('#mobile-nav [data-page="more"]').click();
  await p.locator('.menu-item[data-page="settings"]').click();
  assert.equal(await p.locator('#mobile-nav .active').getAttribute('data-page'),'more');
  await p.locator('[data-action="theme-preset"]').first().click();
  assert.equal(await p.locator('.view-content').evaluate(e=>getComputedStyle(e).animationName),'none');
  await p.locator('header .wordmark').click();
  assert.equal(await p.locator('#main h1').innerText(),'Сегодня');
  await p.locator('[data-action="add"][data-kind="tasks"]').click();
  assert.equal(await p.locator('dialog').evaluate(e=>getComputedStyle(e).animationName),'dialog-in');
  await p.locator('#close-modal').click();
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('#mobile-nav [data-page="calendar"]').click();
  assert.equal(await p.locator('.view-content').evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await p.locator('#mobile-nav').evaluate(e=>getComputedStyle(e,'::before').transitionProperty),'none');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await p.locator('header [data-page="settings"]').click();
  await p.locator('[data-action="pin"]').click();
  await p.locator('#edit-form [name="pin"]').fill('123456');
  await p.locator('#edit-form [name="repeat"]').fill('123456');
  await p.locator('#edit-form button[type="submit"]').click();
  await p.locator('#lock-screen').waitFor({state:'visible'});
  await p.locator('#unlock-form input').fill('654321');
  await p.locator('#unlock-form button').click();
  await p.getByText('Неверный PIN',{exact:true}).waitFor();
  await p.locator('#unlock-form input').fill('123456');
  await p.locator('#unlock-form button').click();
  await p.locator('#lock-screen').waitFor({state:'hidden'});
  // Simulate only the native local bridge. No cloud API or login exists.
  const aiPage=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
  await aiPage.addInitScript(()=>{
   let local={available:true,ready:false,busy:false};window.downloads=0;
   window.M4selfAndroid={
    aiStatus:()=>JSON.stringify(local),aiClear:()=>{},
    aiDownload:(model)=>{if(model!=='large')throw Error('wrong model');window.downloads++;local.busy=true;setTimeout(()=>{local={available:true,ready:true,label:'Qwen3 1.7B · Q4',busy:false,message:'ИИ готов к работе.'}},200)},
    aiAsk:(prompt)=>{window.localPrompt=prompt;local={...local,requestId:(local.requestId||0)+1,answer:'Начни с повторения формул и решения двух задач.',message:''};return local.requestId}
   };
  });
  await aiPage.goto(process.env.APP_URL||'http://127.0.0.1:8765/');
  await aiPage.locator('#profile-form [name=name]').fill('Private Test Name');
  await aiPage.locator('#profile-form button[type=submit]').click();
  await aiPage.locator('dialog').waitFor({state:'hidden'});
  await aiPage.locator('#ai-form [name=question]').fill('Как подготовиться к физике?');
  await aiPage.locator('#ai-send').click();
  await aiPage.getByRole('button',{name:'Установить ИИ · 1,28 ГБ'}).waitFor();
  aiPage.once('dialog',d=>d.accept());
  await aiPage.getByRole('button',{name:'Установить ИИ · 1,28 ГБ'}).click();
  await aiPage.getByText('Начни с повторения формул и решения двух задач.',{exact:true}).waitFor();
  assert.match(await aiPage.evaluate(()=>window.localPrompt),/Как подготовиться к физике/);
  assert.equal(await aiPage.evaluate(()=>window.downloads),1);
  assert.match(aiPage.url(),/#assistant$/);
  await aiPage.setViewportSize({width:320,height:780});
  assert.ok((await aiPage.locator('.chat-composer08').boundingBox()).y+(await aiPage.locator('.chat-composer08').boundingBox()).height <= (await aiPage.locator('#mobile-nav').boundingBox()).y+1);
  await aiPage.locator('#mobile-nav [data-page="finance"]').click();
  assert.ok(await aiPage.locator('.finance-actions08').evaluate(e=>e.getBoundingClientRect().top-e.previousElementSibling.getBoundingClientRect().bottom>=10));
  // Populate only synthetic browser test data, never real planner records.
  await aiPage.evaluate(()=>{
   const state=JSON.parse(localStorage.getItem('m4self-v1'));const now=new Date();
   const month=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
   const tx=(id,category,amount,type)=>({id,title:category,category,amount,currency:'UAH',type,date:month+'-01'});
   state.settings.currency='UAH';state.transactions=[tx('t1','Еда',300,'expense'),tx('t2','Транспорт',100,'expense'),tx('t3','Стипендия',750,'income')];
   localStorage.setItem('m4self-v1',JSON.stringify(state));
  });
  await aiPage.reload();await aiPage.locator('.analytics-card').waitFor();
  assert.match(await aiPage.locator('.ring-center strong').innerText(),/400/);
  assert.match(await aiPage.locator('.finance-ring').evaluate(e=>getComputedStyle(e).backgroundImage),/conic-gradient/);
  assert.equal(await aiPage.locator('.analytics-category').count(),2);
  await aiPage.locator('.analytics-category').filter({hasText:'Еда'}).click();
  assert.match(await aiPage.locator('.ring-center strong').innerText(),/300/);
  assert.match(await aiPage.locator('.ring-center').innerText(),/75%/);
  await aiPage.locator('[data-action="analytics-clear"]').click();
  assert.match(await aiPage.locator('.ring-center strong').innerText(),/400/);
  await aiPage.locator('[data-action="analytics-mode"][data-value="income"]').click();
  assert.match(await aiPage.locator('.ring-center strong').innerText(),/750/);
  assert.equal(await aiPage.locator('.analytics-category').count(),1);
  assert.equal(await aiPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await aiPage.close();
  console.log('PASS: Chrome mobile page motion, selection indicator, logo, saves, dialogs, reduced motion, PIN verification, local onboarding and confirmed event draft');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
