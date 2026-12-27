const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(path.resolve(__dirname,'../Tidepark.html')).href;
const exe=process.env.TIDE_SHELL;
assert(exe&&path.isAbsolute(exe)&&/^chrome-headless-shell(?:\.exe)?$/.test(path.basename(fs.realpathSync(exe))));
const out=path.resolve(process.argv[2]||'new-check');fs.mkdirSync(out);
const home=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tide-only-'));
const args=['--use-mock-keychain','--password-store=basic','--disable-sync','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'];
const env={PATH:process.env.PATH,TMPDIR:home,HOME:home,LANG:'en_US.UTF-8'};
const errs=[],remote=[],report=[];
const open=async(p,loc=url)=>{
 p.on('pageerror',e=>{errs.push(e.message);console.log(e.message)});p.on('request',r=>{if(!r.url().startsWith('file:'))remote.push(r.url().split(':')[0])});
 const c=await p.context().newCDPSession(p);
 await c.send('Network.enable');await c.send('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']});
 const offline=async()=>{for(const k of ['emulateNetworkConditions','overrideNetworkState'])await c.send('Network.'+k,{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})};
 await offline();await p.goto(loc);await offline();assert.equal(await p.evaluate(()=>navigator.onLine),false);
 p.setDefaultTimeout(4000);
 await p.locator('h1').first().waitFor();await p.evaluate(()=>document.fonts.ready)
};
const shot=async(p,n)=>{await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(out,n+'.png'),fullPage:true})};
async function fit(p,tag){
 const issues=await p.evaluate(()=>[...document.querySelectorAll('html,header,main,section,.paper,button,nav,.criteria,dialog,[class="field"],dd,.map-key,.map,.steps')].filter(t=>t.clientWidth&&t.scrollWidth>t.clientWidth+2).map(t=>[t.id||t.className||t.nodeName,t.scrollWidth,t.clientWidth]));
 if(issues.length)console.log(tag,issues);
 assert.equal(issues.length,0)
}
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,chromiumSandbox:true,args,env});
 const page=async(ctx)=>{let t=await ctx.newPage();await open(t);return t};
 const text=(t,s)=>t.locator(s).innerText();
 const has=async(t,s,rx)=>assert.match(await text(t,s),rx);
 const check=async p=>{await p.check('#agree');assert(await p.isEnabled('#send'))};
 const expect=async(t,s)=>t.waitForSelector(s);
 const save=async p=>{
  const dl=p.waitForEvent('download');await p.click('[data-act=download]');
  const f=await dl;return JSON.parse(fs.readFileSync(await f.path(),'utf8'))
 };
 const arrange=async(p,doc='P1')=>{
  await p.click('#start540');await p.click('#toDocs');
  await p.selectOption('#doc-form','F1');await p.selectOption('#doc-plan',doc);await p.click('#toVerify');await check(p)
 };
 const area=async p=>{
  const bad=await p.evaluate(()=>{const m=document.querySelector('.map').getBoundingClientRect();
   const a=[...document.querySelectorAll('.map button')].map(b=>b.getBoundingClientRect());
   return a.map((r,i)=>r.left<m.left||r.top<m.top||r.bottom>m.bottom||r.right>m.right||a.some((q,j)=>i!==j&&r.left<q.right&&q.left<r.right&&r.top<q.bottom&&q.top<r.bottom))});
  assert(!bad.some(Boolean),'no obscured or overlapping pins '+bad)
 };
 const summary={version:b.version(),pw:require('playwright/package.json').version,checks:[]};
 try{
 for(const w of [1440,390,320,820]){
  const mobile=w<=820;
  const ctx=await b.newContext({viewport:{width:w,height:900},hasTouch:mobile,isMobile:mobile,offline:true,acceptDownloads:true}),p=await page(ctx);
  const hit=s=>mobile?p.tap(s):p.click(s);
  const number=async x=>{await p.fill('#size',String(x));await p.locator('#size').press('Enter')};
  await has(p,'#cache',/仅存本机/);
  await has(p,'.selection',/09:00–10:30.+08:30–11:00/);
  if(w===1440){
   for(let i=0;i<8&&!await p.locator('[data-act=guide]').first().evaluate(el=>el===document.activeElement);i++)await p.keyboard.press('Tab');
   assert(await p.locator('[data-act=guide]').first().evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')));
   await p.keyboard.press('Enter');await has(p,'dialog',/17 日/);await p.keyboard.press('Escape');
   assert(await p.locator('[data-act=guide]').first().evaluate(el=>el===document.activeElement))
  }await fit(p,'initial');await area(p);
  await hit('#zoom');await area(p);await fit(p,'large');await hit('#zoom');
  await hit('[data-act=guide]');await has(p,'dialog',/17 日/);await p.keyboard.press('Escape');assert(!(await p.isVisible('dialog')));
  await number(0);assert.equal(await p.inputValue('#size'),'36');await has(p,'#alert',/1 到 200/);
  await p.fill('#size','67');await hit('#day2');assert.equal(await p.getAttribute('#day2','aria-pressed'),'true');
  await p.fill('#size','');await p.locator('#size').pressSequentially('201');await p.locator('#size').press('Enter');assert.equal(await p.inputValue('#size'),'67');
  await number(141);await has(p,'#none',/没有匹配/);assert(await p.isDisabled('#toDocs'));await fit(p,'oversize');
  await hit('#reset');await hit('#pinB');await has(p,'.bad',/台阶/);
  await hit('#access');assert.equal(await p.locator('.stamp').count(),8);
  await hit('#compare summary');assert.equal(await p.locator('#compare tbody tr').count(),8);
  const labels=await p.locator('.stamp').evaluateAll(a=>a.map(x=>x.getAttribute('aria-label')));
  for(let i=0;i<8;i++){
   let [event,occupancy]=await p.locator('#compare tbody tr').nth(i).locator('td').allTextContents();
   assert.equal(labels[i],'活动 '+event+'，含布撤场占用 '+occupancy)
  }
  await fit(p,'comparison');await hit('#compare summary');
  await hit('#pinD');await has(p,'.bad',/不足/);await hit('#list');await has(p,'dialog',/场地/);await hit('#listC');
  await p.selectOption('#kind','stage');await number(61);await hit('#amp');
  await has(p,'.bad',/需 4 个/);await has(p,'#nextFit',/18 日.+水阶剧场.+10:00/);
  await has(p,'#nextHold',/09:00–12:00/);await fit(p,'amp');if(w===390)await shot(p,'390-recommended');
  await hit('#suggest');assert.equal(await p.locator('.stamp').count(),1);await has(p,'.selection',/09:00–12:00/);
  await fit(p,'selection');if(w===1440)await shot(p,'1440-stage');
  await hit('#toDocs');assert.equal(await p.locator('[data-paper]').count(),5);
  for(const [k,v]of Object.entries({plan:'P1',form:'F1',order:'O1',set:'S1',sound:'M1'}))await p.selectOption('#doc-'+k,v);
  await fit(p,'five docs');await hit('#toVerify');await has(p,'.facts',/扩音使用说明/);assert(await p.isDisabled('#send'));
  if(w===390)await shot(p,'390-confirm');
  await hit('#revise');await hit('#return');await hit('#reset');await hit('#start540');await hit('#toDocs');assert.equal(await p.locator('[data-paper]').count(),2);
  await p.selectOption('#doc-form','F1');await p.selectOption('#doc-plan','P0');
  await hit('#toVerify');await has(p,'.bad',/预审/);await check(p);await hit('#send');
  await expect(p,'[data-act=modify]');await has(p,'.statushead h2',/^待补正$/);await fit(p,'correction');
  if(w===1440)await shot(p,'1440-correction');
  const fail=await save(p);assert.equal(fail.number,'TW-04-001');assert.equal(fail.records[0].occupancy,'08:30–11:00');
  await hit('[data-act=modify]');assert(await p.isDisabled('#toVerify'));await p.selectOption('#doc-plan','P1');await hit('#toVerify');
  await check(p);await hit('#send');await expect(p,'[data-act=withdraw]');await has(p,'.statushead h2',/^已受理$/);
  if(w===1440){await p.pdf({path:path.join(out,'receipt.pdf'),preferCSSPageSize:true,printBackground:true})}
  const good=await save(p);assert.equal(good.number,fail.number);assert.equal(good.revision,2);assert.equal(good.records[1].action,'补交材料');
  await hit('[data-act=modify]');await hit('#day2');await hit('#start750');await hit('#toDocs');await hit('#toVerify');await check(p);await hit('#send');
  await expect(p,'[data-act=withdraw]');const changed=await save(p);assert.equal(changed.records.length,3);assert.equal(changed.records.at(-1).occupancy,'12:00–14:30');
  await hit('[data-act=withdraw]');await hit('#keep');assert.equal((await save(p)).revision,3);
  await hit('[data-act=withdraw]');await hit('#remove');await p.waitForFunction(()=>document.querySelector('.statushead h2')?.textContent==='已撤回');
  await fit(p,'withdrawn');assert.equal(await p.locator('[data-act=modify]').count(),0);
  const final=await save(p);assert.equal(final.revision,4);assert.equal(final.records.at(-1).status,'已撤回');
  await hit('#new');await hit('#day2');assert(await p.isVisible('#start750'));
  await hit('#my');await fit(p,'records');
  await ctx.close();console.log('status sequence passed',w);
  summary.checks.push({width:w,versions:final.records.map(x=>x.status)})
 }
 const draftCtx=await b.newContext({offline:true}),start=await page(draftCtx),alternate=await page(draftCtx);
 await start.click('#start540');await start.click('#toDocs');await start.selectOption('#doc-form','F1');
 await alternate.click('#my');await alternate.click('#new');const reopened=await page(draftCtx);
 assert.equal(await reopened.inputValue('#doc-form'),'F1');await draftCtx.close();summary.crossTabDraft='untouched by idle tab';
 const doubled=await b.newContext({offline:true}),dbl=await page(doubled);await arrange(dbl);
 await dbl.evaluate(()=>{const v=document.querySelector('#send');v.click();v.click()});await expect(dbl,'.statushead');assert.equal((await save(dbl)).revision,1);await has(dbl,'#count',/^1$/);await doubled.close();summary.double='one only';
 const pair=await b.newContext({offline:true}),a=await page(pair),b2=await page(pair);
 await Promise.all([arrange(a),arrange(b2)]);
 await Promise.all([a.click('#send'),b2.click('#send')]);
 await Promise.all([a,b2].map(t=>t.waitForFunction(()=>!!document.querySelector('.statushead,#detail'))));
 const one=await a.isVisible('.statushead')?a:b2,other=one===a?b2:a;
 assert(await one.isVisible('.statushead'));assert(await other.isVisible('#suggest'));
 await has(other,'#alert',/档期|时段/);await has(other,'#count',/^1$/);
 await shot(other,'race');await other.click('#my');await other.click('[data-act=open]');
 await other.click('[data-act=modify]');await has(other,'#panel',/替换当前草稿/);await other.click('#overwrite');await other.click('#day2');await other.click('#start750');await other.click('#toDocs');await other.click('#toVerify');await check(other);
 await one.click('[data-act=withdraw]');await one.click('#remove');await one.waitForFunction(()=>document.querySelector('.statushead h2').textContent==='已撤回');
 await other.click('#send');await expect(other,'[data-act=open]');await has(other,'.receiptTag',/已撤回/);await has(other,'#alert',/撤回/);
 assert.equal((await save(one)).revision,2);
 summary.concurrent='one accepted, opposing request refused, stale revision refused after withdrawal';console.log(summary.concurrent);await pair.close();
 const mem=await b.newContext({offline:true});await mem.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get:()=>{throw Error('offline')}})});
 const mp=await page(mem);await has(mp,'#cache',/仅本页/);await arrange(mp);await mp.click('#send');await expect(mp,'.statushead');await mem.close();summary.noStorage='session only';
 const broken=await b.newContext({offline:true});const bb=await page(broken);await bb.evaluate(()=>localStorage.setItem('tw-park-demo-2027.04-a-journal','{'));await bb.reload();await has(bb,'#alert',/停止写入/);await bb.click('#start540');assert(await bb.isDisabled('#toDocs'));assert.equal(await bb.evaluate(()=>localStorage.getItem('tw-park-demo-2027.04-a-journal')),'{');await broken.close();summary.damaged='preserved';
 }finally{await b.close()}
 const again=()=>chromium.launchPersistentContext(path.join(home,'only-this-test'),{executablePath:exe,acceptDownloads:true,headless:true,chromiumSandbox:true,args,env,offline:true,viewport:{width:1280,height:800}});
 let c=await again();
 try{const p=await page(c);await arrange(p);await p.click('#send');await expect(p,'[data-act=withdraw]');await p.click('#new');await p.click('#day2');await p.click('#start750');await p.click('#toDocs');await p.selectOption('#doc-form','F1')}finally{await c.close()}
 c=await again();
 try{
  const p=await page(c);await expect(p,'#doc-form');assert.equal(await p.inputValue('#doc-form'),'F1');await has(p,'#count',/^1$/);await has(p,'.docs',/12:30/);
  await p.click('#my');await has(p,'.receiptTag',/已受理/);await p.click('[data-act=open]');assert.equal((await save(p)).number,'TW-04-001');summary.reopen='application and unfinished draft restored after closing engine';console.log(summary.reopen)
 }finally{await c.close()}
 assert.deepEqual(errs,[]);assert.deepEqual(remote,[]);summary.errors=errs;summary.remote=remote;
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(summary,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})

