const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
  await p.goto(process.env.APP_URL||'http://127.0.0.1:8765/');
  await p.locator('.view-content').waitFor();
  assert.equal(await p.locator('.view-content').evaluate(e=>getComputedStyle(e).animationName),'view-in');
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
  console.log('PASS: Chrome mobile page motion, selection indicator, logo, same-page saves, dialogs, reduced motion');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
