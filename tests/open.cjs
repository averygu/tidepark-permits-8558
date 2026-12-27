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
 const conflict=await p.evaluate(()=>{
  const map=document.querySelector('.map').getBoundingClientRect();
  const labels=[...document.querySelectorAll('.pin,.compass,.gate')].map(n=>[n.textContent,n.getBoundingClientRect()]);
  return labels.filter(([name,b],i)=>b.left<map.left-.5||b.top<map.top-.5||b.bottom>map.bottom+.5||b.right>map.right+.5||
   labels.some(([,r],j)=>j!==i&&r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom)).map(p=>p[0])
 });
 assert.deepEqual(conflict,[],tag+' map labels');

 const issues=await p.evaluate(()=>[...document.querySelectorAll('html,header,main,section,.paper,button,nav,.criteria,dialog,[class="field"],dd,.map-key,.map,.steps')].filter(t=>t.clientWidth&&t.scrollWidth>t.clientWidth+2).map(t=>[t.id||t.className||t.nodeName,t.scrollWidth,t.clientWidth]));
 if(issues.length)console.log(tag,issues);
 assert.equal(issues.length,0)
}
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,chromiumSandbox:true,args,env});
 try{
 for(const w of [1440,390,320,360,414,550,570,571,700,790,791,820,940,950,1024,1120,1280]){
  const ctx=await b.newContext({viewport:{width:w,height:900},hasTouch:w<900,isMobile:w<900,offline:true,acceptDownloads:true}),p=await ctx.newPage();await open(p);
  if([1440,390,320,820].includes(w))await shot(p,w+'-home');
  if(w===1440)console.log('desktop',await p.locator('#cache').innerText(),await p.locator('#available').innerText());
  await fit(p,'home'+w);
  await p.click('#zoom');await fit(p,'large'+w);
  await p.click('#list');await fit(p,'list'+w);await p.click('#dismiss');
  await p.click('#zoom');report.push(w);await ctx.close()
 }
 console.log(report);assert.deepEqual(errs,[]);assert.deepEqual(remote,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
